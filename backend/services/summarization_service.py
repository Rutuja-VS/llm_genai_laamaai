import os
import networkx as nx
import numpy as np
from typing import List, Dict, Any, Tuple
from sklearn.metrics.pairwise import cosine_similarity
from groq import Groq, APIConnectionError, AuthenticationError

try:
    from google import genai
    HAS_GENAI = True
except ImportError:
    HAS_GENAI = False

try:
    import torch
    from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
    HAS_TRANSFORMERS = True
except ImportError:
    HAS_TRANSFORMERS = False

from backend.config import (
    BART_MODEL_NAME,
    GROQ_API_KEY, LLAMA_MODEL_NAME, LLAMA_FALLBACK_MODEL, LLAMA_SECONDARY_FALLBACK,
    GEMINI_API_KEY, GEMINI_MODEL_NAME, GEMINI_FALLBACK_MODEL
)
from backend.services.dataset_service import DatasetService


class SummarizationService:
    _instance = None

    def __init__(self):
        self.groq_client = None
        self.groq_auth_failed = False
        self.gemini_client = None
        self.bart_tokenizer = None
        self.bart_model = None
        self.bart_attempted = False

        if GROQ_API_KEY:
            try:
                self.groq_client = Groq(api_key=GROQ_API_KEY, timeout=15.0, max_retries=1)
                print("Groq API client initialized.")
            except Exception as e:
                print(f"Groq API initialization note: {e}")

        if HAS_GENAI and GEMINI_API_KEY:
            try:
                self.gemini_client = genai.Client(api_key=GEMINI_API_KEY)
                print("Google GenAI client initialized.")
            except Exception as e:
                print(f"Google GenAI initialization note: {e}")

    @classmethod
    def get_instance(cls) -> 'SummarizationService':
        if cls._instance is None:
            cls._instance = SummarizationService()
        return cls._instance

    def _ensure_bart_loaded(self) -> bool:
        if self.bart_model is not None and self.bart_tokenizer is not None:
            return True
        if self.bart_attempted or not HAS_TRANSFORMERS:
            return False
        self.bart_attempted = True
        try:
            print(f"Loading local abstractive model '{BART_MODEL_NAME}'...")
            self.bart_tokenizer = AutoTokenizer.from_pretrained(BART_MODEL_NAME, local_files_only=True)
            self.bart_model = AutoModelForSeq2SeqLM.from_pretrained(BART_MODEL_NAME, local_files_only=True)
            self.bart_model.eval()
            print(f"Local BART model '{BART_MODEL_NAME}' ready.")
            return True
        except Exception as e:
            print(f"Local BART load note: {e}")
            self.bart_tokenizer = None
            self.bart_model = None
            return False

    def _summarize_with_bart(self, context: str, min_length: int = 120, max_length: int = 230) -> str:
        if not self._ensure_bart_loaded():
            return ""
        try:
            inputs = self.bart_tokenizer(
                context[:3800],
                max_length=1024,
                truncation=True,
                return_tensors="pt"
            )
            with torch.no_grad():
                summary_ids = self.bart_model.generate(
                    inputs["input_ids"],
                    attention_mask=inputs.get("attention_mask"),
                    num_beams=4,
                    min_length=min_length,
                    max_length=max_length,
                    length_penalty=1.5,
                    no_repeat_ngram_size=3,
                    early_stopping=True
                )
            return self.bart_tokenizer.decode(summary_ids[0], skip_special_tokens=True).strip()
        except Exception as e:
            print(f"BART summarization note: {e}")
            return ""

    def run_textrank(self, sentences: List[str], top_k: int = 25) -> Tuple[List[str], List[Dict[str, Any]]]:
        if not sentences:
            return [], []

        # Deduplicate while preserving order so PageRank doesn't oscillate on identical clones
        deduped = []
        seen_s = set()
        for s in sentences:
            key = s.strip()
            if key and key not in seen_s:
                seen_s.add(key)
                deduped.append(key)
        sentences = deduped
        if len(sentences) == 1:
            return sentences, [{"sentence_index": 0, "sentence": sentences[0][:120], "score": 1.0}]

        ds = DatasetService.get_instance()
        top_k = min(top_k, len(sentences))

        if ds.model is not None:
            sentence_embeddings = ds.model.encode(
                sentences, convert_to_numpy=True, normalize_embeddings=True
            )
        else:
            from sklearn.feature_extraction.text import TfidfVectorizer
            sentence_embeddings = TfidfVectorizer(
                max_features=min(384, len(sentences) * 20)
            ).fit_transform(sentences).toarray()

        sim_matrix = np.clip(cosine_similarity(sentence_embeddings), 0.0, None)
        np.fill_diagonal(sim_matrix, 0.0)

        graph = nx.from_numpy_array(sim_matrix)
        try:
            scores = nx.pagerank(graph, alpha=0.85, max_iter=500, tol=1e-4)
        except Exception:
            row_means = sim_matrix.mean(axis=1)
            total = float(row_means.sum()) or 1.0
            scores = {i: float(row_means[i] / total) for i in range(len(sentences))}

        ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        top_indices = sorted([i for i, _ in ranked[:top_k]])

        selected_sentences = [sentences[i] for i in top_indices]
        # Return ranked details sorted by score descending for clear visualization
        textrank_details = [
            {
                "sentence_index": int(i),
                "sentence": sentences[i][:120] + "..." if len(sentences[i]) > 120 else sentences[i],
                "score": round(float(score), 6)
            }
            for i, score in ranked[:top_k]
        ]

        return selected_sentences, textrank_details

    def _extractive_fallback(
        self,
        selected_sentences: List[str],
        context: str,
        query: str = "",
        target_words: int = 210
    ) -> str:
        if not selected_sentences:
            return context[:900].strip()

        # Deduplicate while preserving order
        unique_sents: List[str] = []
        seen = set()
        for sent in selected_sentences:
            s = sent.strip()
            if not s:
                continue
            if s[-1] not in ".!?\"'":
                s += "."
            norm = s.lower()
            if norm not in seen:
                seen.add(norm)
                unique_sents.append(s)

        if not unique_sents:
            return context[:900].strip()

        # Rank by query similarity + TextRank order with MMR diversity so summary stays focused & non-repetitive
        ds = DatasetService.get_instance()
        n = len(unique_sents)
        if query and ds.model is not None and n > 1:
            try:
                q_vec = ds.encode_query(query)
                s_vecs = ds.model.encode(unique_sents, convert_to_numpy=True, normalize_embeddings=True)
                q_sims = cosine_similarity([q_vec], s_vecs)[0]
                s_sims = cosine_similarity(s_vecs)

                selected_idx: List[int] = []
                remaining = list(range(n))
                word_total = 0

                while remaining and word_total < target_words:
                    best_i = None
                    best_mmr = -1e9
                    for idx in remaining:
                        # Blend query relevance with sentence centrality/order
                        relevance = float(q_sims[idx])
                        redundancy = max((float(s_sims[idx][j]) for j in selected_idx), default=0.0)
                        mmr = 0.72 * relevance - 0.28 * redundancy
                        if mmr > best_mmr:
                            best_mmr = mmr
                            best_i = idx
                    if best_i is None:
                        break
                    sent_words = len(unique_sents[best_i].split())
                    if word_total + sent_words > target_words + 25 and selected_idx:
                        break
                    selected_idx.append(best_i)
                    remaining.remove(best_i)
                    word_total += sent_words

                # Preserve original narrative order among selected sentences
                selected_idx.sort()
                return " ".join(unique_sents[i] for i in selected_idx).strip()
            except Exception as e:
                print(f"Query-guided MMR fallback note: {e}")

        chosen = []
        word_total = 0
        for s in unique_sents:
            words = len(s.split())
            if word_total + words > target_words and chosen:
                break
            chosen.append(s)
            word_total += words
        return " ".join(chosen).strip()

    def generate_summary(
        self,
        selected_sentences: List[str],
        fallback_articles: List[str] = None,
        target_model: str = "Auto",
        query: str = ""
    ) -> Tuple[str, str]:
        context = " ".join(selected_sentences)
        if not context and fallback_articles:
            context = " ".join(fallback_articles[:2])

        if not context.strip():
            return "No content available to generate a summary.", "None"

        mode = (target_model or "Auto").lower()
        is_genai = "genai" in mode or "gemini" in mode
        prefer_bart = "bart" in mode

        # ---------------------------------------------------------
        # 1. GenAI / Gemini Branch (when requested)
        # ---------------------------------------------------------
        if is_genai and not prefer_bart:
            genai_prompt = f"""You are an expert news summarization system.

Create a detailed, factual summary of the article.

Requirements:
- Preserve important facts, names, dates, numbers, events, and outcomes.
- Prefer information that is explicitly stated in the article.
- Do not invent or infer information.
- Avoid unnecessary repetition.
- Use wording close to the original article when appropriate.
- Cover multiple important events rather than focusing on only one.
- Produce approximately 180-250 words.
- The summary should be coherent and informative.
{f'Focus Query: {query}' if query else ''}

News Articles:
{context[:3500]}

Summary:
"""
            if self.gemini_client:
                gemini_models = list(dict.fromkeys([
                    GEMINI_FALLBACK_MODEL, "gemini-2.0-flash", "gemini-1.5-flash", GEMINI_MODEL_NAME
                ]))
                for model_name in gemini_models:
                    try:
                        response = self.gemini_client.models.generate_content(
                            model=model_name,
                            contents=genai_prompt
                        )
                        summary_text = response.text.strip()
                        if summary_text:
                            return summary_text, f"GenAI ({model_name})"
                    except Exception as e:
                        print(f"Gemini model {model_name} attempt note: {e}")

            if self.groq_client and not self.groq_auth_failed:
                groq_fallback_models = list(dict.fromkeys([
                    LLAMA_MODEL_NAME, "llama-3.1-8b-instant", LLAMA_FALLBACK_MODEL, LLAMA_SECONDARY_FALLBACK
                ]))
                for model_name in groq_fallback_models:
                    try:
                        response = self.groq_client.chat.completions.create(
                            model=model_name,
                            messages=[
                                {"role": "system", "content": "You are Google GenAI Summarizer."},
                                {"role": "user", "content": genai_prompt}
                            ],
                            temperature=0.2,
                            max_tokens=350
                        )
                        summary_text = response.choices[0].message.content.strip()
                        if summary_text:
                            return summary_text, f"GenAI (Prompt / {model_name})"
                    except AuthenticationError as e:
                        self.groq_auth_failed = True
                        print(f"Groq auth note: {e}")
                        break
                    except APIConnectionError as e:
                        print(f"Groq GenAI connection note: {e}")
                        break
                    except Exception as e:
                        print(f"Groq GenAI fallback note: {e}")

        # ---------------------------------------------------------
        # 2. LLaMA / Groq Branch (when requested and authenticated)
        # ---------------------------------------------------------
        elif not prefer_bart:
            llama_prompt = f"""You are an expert news summarizer.

Generate one fluent abstractive summary.

Requirements:
- Preserve factual accuracy.
- Merge duplicate information.
- Avoid repetition.
- Maintain chronological flow.
- Cover all important entities.
- Produce a coherent paragraph.
- Do not copy sentences verbatim.
- Length: 200-300 words.
{f'Focus Query: {query}' if query else ''}

Text:
{context[:3500]}
"""
            if self.groq_client and not self.groq_auth_failed:
                llama_models = list(dict.fromkeys([
                    LLAMA_MODEL_NAME, "llama-3.1-8b-instant", LLAMA_FALLBACK_MODEL, LLAMA_SECONDARY_FALLBACK
                ]))
                for model_name in llama_models:
                    try:
                        response = self.groq_client.chat.completions.create(
                            model=model_name,
                            messages=[
                                {"role": "system", "content": "You are LLaMA news summarization assistant."},
                                {"role": "user", "content": llama_prompt}
                            ],
                            temperature=0.3,
                            max_tokens=350
                        )
                        summary_text = response.choices[0].message.content.strip()
                        if summary_text:
                            return summary_text, f"LLaMA ({model_name})"
                    except AuthenticationError as e:
                        self.groq_auth_failed = True
                        print(f"Groq auth note: {e}")
                        break
                    except APIConnectionError as e:
                        print(f"Groq LLaMA connection note: {e}")
                        break
                    except Exception as e:
                        print(f"Groq LLaMA model {model_name} attempt note: {e}")

        # ---------------------------------------------------------
        # 3. Local Abstractive BART-Large-CNN (CNN/DailyMail trained)
        # ---------------------------------------------------------
        bart_summary = self._summarize_with_bart(context)
        if bart_summary:
            return bart_summary, "BART-Large-CNN (Local Abstractive)"

        # ---------------------------------------------------------
        # 4. Query-Guided TextRank + MMR Extractive Summarizer
        # ---------------------------------------------------------
        fallback_summary = self._extractive_fallback(selected_sentences, context, query=query)
        return fallback_summary, "Query-Guided TextRank + MMR"
