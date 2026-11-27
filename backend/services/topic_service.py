import re
import numpy as np
from typing import List, Dict, Any, Tuple
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.decomposition import LatentDirichletAllocation
import nltk

from backend.config import TOPIC_MAP, DEFAULT_NUM_TOPICS

# Ensure NLTK punkt download
try:
    nltk.data.find("tokenizers/punkt")
except LookupError:
    nltk.download("punkt", quiet=True)

class TopicService:
    _instance = None

    def __init__(self):
        pass

    @classmethod
    def get_instance(cls) -> 'TopicService':
        if cls._instance is None:
            cls._instance = TopicService()
        return cls._instance

    def preprocess_text(self, text: str) -> str:
        text = re.sub(r"\(CNN\)\s*--", " ", text)
        text = re.sub(r"http\S+", " ", text)
        text = re.sub(r"\s+", " ", text)
        return text.strip()

    def get_sentences(self, text: str) -> List[str]:
        cleaned = self.preprocess_text(text)
        raw_sentences = []
        try:
            from nltk.tokenize import sent_tokenize
            raw_sentences = sent_tokenize(cleaned)
        except Exception:
            # Regex sentence boundary split preserves terminal punctuation and avoids breaking decimals
            raw_sentences = re.split(r'(?<=[.!?])\s+(?=[A-Z"\'(])', cleaned)

        sentences = []
        for s in raw_sentences:
            s = s.strip()
            if len(s.split()) >= 6:
                if s[-1] not in ".!?\"'":
                    s += "."
                sentences.append(s)
        return sentences if sentences else [cleaned]

    def topic_label(self, keywords: List[str]) -> str:
        keyword_set = set(k.lower() for k in keywords)
        best_label = "General News"
        best_score = 0
        for label, vocab in TOPIC_MAP.items():
            score = len(keyword_set & vocab)
            if score > best_score:
                best_score = score
                best_label = label
        return best_label

    def run_lda(self, sentences: List[str], num_topics: int = DEFAULT_NUM_TOPICS) -> Dict[str, Any]:
        if len(sentences) < 3:
            sentences = sentences * 3  # Duplicate for minimal vectorizer fit

        vectorizer = CountVectorizer(stop_words="english", max_features=1000)
        X = vectorizer.fit_transform(sentences)
        feature_names = vectorizer.get_feature_names_out()

        n_comp = min(num_topics, max(2, len(sentences) // 2))
        lda = LatentDirichletAllocation(n_components=n_comp, random_state=42, max_iter=20)
        topic_distribution = lda.fit_transform(X)

        topics_data = []
        all_topic_keywords = []

        for topic_idx, topic in enumerate(lda.components_):
            top_features_ind = topic.argsort()[:-11:-1]
            keywords = [feature_names[i] for i in top_features_ind]
            all_topic_keywords.append(keywords)

            mapped_category = self.topic_label(keywords)
            mean_prob = float(np.mean(topic_distribution[:, topic_idx]))

            topics_data.append({
                "topic_number": topic_idx + 1,
                "category": mapped_category,
                "keywords": keywords,
                "mean_probability": round(mean_prob, 4)
            })

        # Determine dominant topic across all sentences
        dominant_topic_idx = int(np.argmax(np.sum(topic_distribution, axis=0)))
        dominant_keywords = all_topic_keywords[dominant_topic_idx]
        dominant_category = self.topic_label(dominant_keywords)

        # Filter sentences aligned with dominant topic
        sentence_topics = np.argmax(topic_distribution, axis=1)
        filtered_sentences = [
            sentences[i] for i, t in enumerate(sentence_topics) if t == dominant_topic_idx
        ]
        if len(filtered_sentences) < 5:
            filtered_sentences = sentences

        return {
            "dominant_topic": dominant_category,
            "dominant_topic_number": dominant_topic_idx + 1,
            "dominant_keywords": dominant_keywords,
            "topics": topics_data,
            "filtered_sentences": filtered_sentences,
            "topic_distribution": topic_distribution.tolist()
        }
