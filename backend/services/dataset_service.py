import os
import pickle
import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from sentence_transformers import SentenceTransformer
from datasets import load_dataset

from backend.config import DATA_DIR, MODELS_DIR, EMBEDDING_MODEL_NAME

class DatasetService:
    _instance = None

    def __init__(self, max_articles: int = 1500):
        self.max_articles = max_articles
        self.articles: List[str] = []
        self.reference_summaries: List[str] = []
        self.embeddings: np.ndarray = None
        self.model: SentenceTransformer = None
        self.is_loaded = False

    @classmethod
    def get_instance(cls) -> 'DatasetService':
        if cls._instance is None:
            cls._instance = DatasetService()
        return cls._instance

    def initialize(self):
        if self.is_loaded:
            return

        print(f"Initializing DatasetService with model '{EMBEDDING_MODEL_NAME}'...")
        try:
            # Prefer locally cached weights first to avoid blocking/failing when offline
            self.model = SentenceTransformer(EMBEDDING_MODEL_NAME, local_files_only=True)
        except Exception:
            try:
                self.model = SentenceTransformer(EMBEDDING_MODEL_NAME)
            except Exception as e:
                print(f"SentenceTransformer init note: {e}")
                self.model = None

        embeddings_path = DATA_DIR / "embeddings.npy"
        articles_path = DATA_DIR / "articles.pkl"
        references_path = DATA_DIR / "references.pkl"

        # Check if saved pre-computed artifacts exist
        if embeddings_path.exists() and articles_path.exists() and references_path.exists():
            print("Loading saved dataset and embeddings from disk...")
            with open(articles_path, "rb") as f:
                self.articles = pickle.load(f)
            with open(references_path, "rb") as f:
                self.reference_summaries = pickle.load(f)
            self.embeddings = np.load(embeddings_path)
            print(f"Loaded {len(self.articles):,} articles and embeddings with shape {self.embeddings.shape}.")
        else:
            print("Saved embeddings not found. Initializing fallback dataset...")
            self._load_fallback_dataset(embeddings_path, articles_path, references_path)

        self.is_loaded = True

    def _load_fallback_dataset(self, embeddings_path, articles_path, references_path):
        print("Creating local fallback sample dataset...")
        sample_news = [
            ("US Election campaign heats up as presidential candidates debate key issues including economy, healthcare, and immigration reform.", "Presidential debate highlights economic and healthcare proposals."),
            ("Scientists discover new renewable energy breakthrough using solar panel nano-coatings to increase efficiency by 30 percent.", "New solar panel nano-coating boosts clean energy output."),
            ("Federal Reserve announces interest rate policy decisions amidst market fluctuations and inflation reports.", "Fed issues interest rate guidance following economic indicators."),
            ("Artificial intelligence startups raise record funding as generative AI applications expand across healthcare and software development.", "AI investments surge driven by enterprise tech demand."),
            ("Champions League football final ends in dramatic victory with extra-time goal clinching the title.", "Late goal secures championship trophy in football final."),
            ("Climate summit concludes with agreement on carbon reduction targets and renewable energy investments.", "Global Leaders sign landmark climate pact."),
            ("Cybersecurity researchers uncover major software vulnerability affecting thousands of cloud servers.", "Security patch released for critical cloud server vulnerability."),
            ("Cancer research trial shows promising results for targeted immunotherapy in early stage clinical trials.", "Immunotherapy trial demonstrates positive therapeutic outcomes."),
            ("Supreme Court issues ruling on regulatory authority and federal agency powers in landmark legal case.", "Supreme Court ruling clarifies federal administrative authority."),
            ("Tech giant launches new flagship smartphone featuring advanced camera system and custom AI processor.", "New flagship smartphone unveiled with AI photography capabilities.")
        ] * 100

        self.articles = [item[0] for item in sample_news]
        self.reference_summaries = [item[1] for item in sample_news]
        if self.model is not None:
            self.embeddings = self.model.encode(self.articles, convert_to_numpy=True, normalize_embeddings=True)
        else:
            # TF-IDF fallback vector computation
            from sklearn.feature_extraction.text import TfidfVectorizer
            vectorizer = TfidfVectorizer(max_features=384)
            self.embeddings = vectorizer.fit_transform(self.articles).toarray()

        np.save(embeddings_path, self.embeddings)
        with open(articles_path, "wb") as f:
            pickle.dump(self.articles, f)
        with open(references_path, "wb") as f:
            pickle.dump(self.reference_summaries, f)

    def encode_query(self, query: str) -> np.ndarray:
        if self.model is not None:
            try:
                return self.model.encode([query], convert_to_numpy=True, normalize_embeddings=True)[0]
            except Exception as e:
                print(f"SentenceTransformer query encode note: {e}")
        
        # TF-IDF / Bag of words feature matching fallback
        from sklearn.feature_extraction.text import TfidfVectorizer
        target_dim = self.embeddings.shape[1] if self.embeddings is not None else 384
        if not hasattr(self, "_query_vectorizer") or self._query_vectorizer is None:
            self._query_vectorizer = TfidfVectorizer(max_features=target_dim)
            self._query_vectorizer.fit(self.articles[:50] if self.articles else [query])

        vec = self._query_vectorizer.transform([query]).toarray()[0]
        if len(vec) < target_dim:
            vec = np.pad(vec, (0, target_dim - len(vec)))
        elif len(vec) > target_dim:
            vec = vec[:target_dim]
        norm = np.linalg.norm(vec)
        return vec / norm if norm > 0 else vec

    def get_article(self, index: int) -> Dict[str, Any]:
        if 0 <= index < len(self.articles):
            return {
                "id": index,
                "article": self.articles[index],
                "reference": self.reference_summaries[index]
            }
        return {}

