import re
import numpy as np
from typing import Dict, Any
from rouge_score import rouge_scorer
from sklearn.metrics.pairwise import cosine_similarity

from backend.services.dataset_service import DatasetService

class EvaluationService:
    _instance = None

    def __init__(self):
        self.scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=True)

    @classmethod
    def get_instance(cls) -> 'EvaluationService':
        if cls._instance is None:
            cls._instance = EvaluationService()
        return cls._instance

    def evaluate(self, reference_summary: str, generated_summary: str) -> Dict[str, Any]:
        if not reference_summary or not generated_summary:
            return {
                "rouge1": {"precision": 0.0, "recall": 0.0, "f1": 0.0},
                "rouge2": {"precision": 0.0, "recall": 0.0, "f1": 0.0},
                "rougeL": {"precision": 0.0, "recall": 0.0, "f1": 0.0},
                "weighted_rouge": 0.0,
                "cosine_similarity": 0.0,
                "rms_error": 0.0,
                "precision": 0.0,
                "recall": 0.0,
                "f1": 0.0
            }

        # 1. ROUGE scores
        scores = self.scorer.score(reference_summary, generated_summary)
        r1_p = round(float(scores["rouge1"].precision), 4)
        r1_r = round(float(scores["rouge1"].recall), 4)
        r1_f1 = round(float(scores["rouge1"].fmeasure), 4)

        r2_p = round(float(scores["rouge2"].precision), 4)
        r2_r = round(float(scores["rouge2"].recall), 4)
        r2_f1 = round(float(scores["rouge2"].fmeasure), 4)

        rl_p = round(float(scores["rougeL"].precision), 4)
        rl_r = round(float(scores["rougeL"].recall), 4)
        rl_f1 = round(float(scores["rougeL"].fmeasure), 4)

        weighted_rouge = round((r1_f1 + r2_f1 + rl_f1) / 3.0, 4)

        # 2. Embedding Cosine Similarity & RMS Error
        ds = DatasetService.get_instance()
        if ds.model is not None:
            ref_emb = ds.model.encode([reference_summary], convert_to_numpy=True, normalize_embeddings=True)
            gen_emb = ds.model.encode([generated_summary], convert_to_numpy=True, normalize_embeddings=True)
        else:
            from sklearn.feature_extraction.text import TfidfVectorizer
            tfidf = TfidfVectorizer().fit_transform([reference_summary, generated_summary]).toarray()
            ref_emb = tfidf[0:1]
            gen_emb = tfidf[1:2]

        cos_sim = round(float(cosine_similarity(ref_emb, gen_emb)[0][0]), 4)
        rms_err = round(float(np.sqrt(np.mean((ref_emb.flatten() - gen_emb.flatten()) ** 2))), 6)

        # 3. Token-based Precision, Recall, and F1 Score (matching Notebooks)
        ref_tokens = set(re.findall(r"\b\w+\b", reference_summary.lower()))
        gen_tokens = set(re.findall(r"\b\w+\b", generated_summary.lower()))
        common_tokens = ref_tokens & gen_tokens

        tp = len(common_tokens)
        fp = len(gen_tokens - ref_tokens)
        fn = len(ref_tokens - gen_tokens)

        precision = round(float(tp / (tp + fp)), 4) if (tp + fp) > 0 else 0.0
        recall = round(float(tp / (tp + fn)), 4) if (tp + fn) > 0 else 0.0
        f1_score = round(float(2 * precision * recall / (precision + recall)), 4) if (precision + recall) > 0 else 0.0

        return {
            "rouge1": {
                "precision": r1_p,
                "recall": r1_r,
                "f1": r1_f1
            },
            "rouge2": {
                "precision": r2_p,
                "recall": r2_r,
                "f1": r2_f1
            },
            "rougeL": {
                "precision": rl_p,
                "recall": rl_r,
                "f1": rl_f1
            },
            "weighted_rouge": weighted_rouge,
            "cosine_similarity": cos_sim,
            "rms_error": rms_err,
            "precision": precision,
            "recall": recall,
            "f1": f1_score
        }

