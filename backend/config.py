import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# Directories
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"
OUTPUTS_DIR = BASE_DIR / "outputs"

for d in [DATA_DIR, MODELS_DIR, OUTPUTS_DIR]:
    os.makedirs(d, exist_ok=True)

# API Keys
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# ML Models Configuration
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
BART_MODEL_NAME = "facebook/bart-large-cnn"
LLAMA_MODEL_NAME = "llama-3.3-70b-versatile"
LLAMA_FALLBACK_MODEL = "llama3-70b-8192"
LLAMA_SECONDARY_FALLBACK = "llama3-8b-8192"
GEMINI_MODEL_NAME = "gemini-3.6-flash"
GEMINI_FALLBACK_MODEL = "gemini-2.5-flash"



# Pipeline Parameters
DEFAULT_TOP_K_ARTICLES = 5
DEFAULT_NUM_TOPICS = 5
DEFAULT_TEXTRANK_SENTENCES = 30
MAX_ARTICLE_CHARS = 4000
KMEANS_CLUSTERS_DEFAULT = 20
DBSCAN_EPS_DEFAULT = 0.45
DBSCAN_MIN_SAMPLES_DEFAULT = 2

# Registered Algorithms & Pipeline Combinations Registry
SUPPORTED_ALGORITHMS = {
    "kmeans": {
        "id": "kmeans",
        "name": "Normal K-Means",
        "description": "Centroid-based retrieval in 384-D embedding space followed by TextRank sentence ranking and abstractive summarization.",
        "type": "Centroid-Based",
        "flow": ["User Query", "MiniLM 384-D Vector", "K-Means Centroids (k=20)", "Top-K Articles", "TextRank PageRank", "Summarizer"]
    },
    "dbscan": {
        "id": "dbscan",
        "name": "Normal DBSCAN",
        "description": "Density-based spatial clustering (eps=0.45) that isolates dense article regions and filters outlier noise (-1).",
        "type": "Density-Based",
        "flow": ["User Query", "MiniLM 384-D Vector", "DBSCAN Density Filter", "Non-Noise Articles", "TextRank PageRank", "Summarizer"]
    },
    "normal_lda": {
        "id": "normal_lda",
        "name": "Normal LDA",
        "description": "Semantic retrieval followed by 5-topic Latent Dirichlet Allocation (LDA) filtering to retain dominant-topic sentences.",
        "type": "Topic-Model",
        "flow": ["User Query", "Semantic Top-K Retrieval", "5-Topic LDA", "Dominant Topic Filter", "TextRank PageRank", "Summarizer"]
    },
    "kmeans_lda": {
        "id": "kmeans_lda",
        "name": "Hybrid K-Means + LDA",
        "description": "Two-stage hybrid: K-Means centroid routing isolates candidate articles, then 5-topic LDA filters off-topic sentences.",
        "type": "Hybrid (Cluster + Topic)",
        "flow": ["User Query", "K-Means Centroids", "Top-K Articles", "5-Topic LDA Filter", "TextRank PageRank", "Summarizer"]
    },
    "dbscan_lda": {
        "id": "dbscan_lda",
        "name": "Hybrid DBSCAN + LDA",
        "description": "Two-stage hybrid: DBSCAN density clustering filters outliers, then 5-topic LDA isolates dominant-topic sentences.",
        "type": "Hybrid (Density + Topic)",
        "flow": ["User Query", "DBSCAN Density", "Top-K Articles", "5-Topic LDA Filter", "TextRank PageRank", "Summarizer"]
    },
    "summary_based_lda": {
        "id": "summary_based_lda",
        "name": "Hybrid (Summary-Based) LDA",
        "description": "Two-stage summary-guided LDA: extracts Normal LDA draft summary, re-runs LDA topic alignment, then refines via TextRank + LLM.",
        "type": "Summary-Guided Hybrid",
        "flow": ["User Query", "Semantic Retrieval", "Stage 1: Normal LDA Draft", "Stage 2: Summary-Guided LDA", "TextRank PageRank", "Refined Summary"]
    },
    "hybrid": {
        "id": "hybrid",
        "name": "K-Means + DBSCAN Ensemble",
        "description": "Two-stage clustering ensemble combining global K-Means centroid routing with local DBSCAN density noise penalties.",
        "type": "Hybrid Ensemble",
        "flow": ["User Query", "K-Means Centroid Routing", "DBSCAN Density Scoring", "LDA Topic Filter", "TextRank PageRank", "Summarizer"]
    },
    "agglomerative": {
        "id": "agglomerative",
        "name": "Agglomerative Hierarchical",
        "description": "Bottom-up hierarchical cluster merging using average cosine linkage across news embeddings.",
        "type": "Hierarchical",
        "flow": ["User Query", "Agglomerative Clusters", "Top-K Articles", "5-Topic LDA Filter", "TextRank PageRank", "Summarizer"]
    }
}

# Topic Mapping from Notebook source of truth
TOPIC_MAP = {
    "Politics": {"government", "minister", "president", "election", "parliament", "policy", "vote", "senate", "court", "law", "judge", "political", "campaign", "trump", "biden", "white", "house", "congress", "democrat", "republican"},
    "Sports": {"team", "match", "player", "coach", "league", "goal", "tournament", "championship", "cup", "game", "stadium", "victory", "season", "score", "club", "final", "win"},
    "Technology": {"technology", "software", "internet", "computer", "ai", "artificial", "digital", "device", "data", "app", "tech", "mobile", "network", "system", "online", "cyber"},
    "Business": {"company", "market", "stock", "bank", "investment", "finance", "economic", "industry", "trade", "ceo", "shares", "business", "dollar", "revenue", "profit", "economy"},
    "Health": {"health", "hospital", "doctor", "medical", "patient", "disease", "virus", "treatment", "cancer", "drug", "care", "vaccine", "medicine", "study", "surgery", "cases"},
    "Science": {"research", "scientist", "study", "space", "climate", "energy", "experiment", "nasa", "earth", "planet", "discovery", "species", "physics", "solar", "moon"},
    "Environment": {"climate", "warming", "carbon", "emissions", "greenhouse", "renewable", "energy", "pollution", "environment", "sustainability", "waste", "recycle", "solar", "wind", "ecological"},
    "Crime": {"police", "court", "crime", "arrest", "murder", "investigation", "law", "suspect", "prison", "trial", "officer", "guilty", "detective", "jail", "victim", "charge", "prosecutor"},
    "Education": {"school", "college", "student", "teacher", "education", "university", "academic", "class", "exam", "grade", "degree", "campus", "tuition"},
    "Entertainment": {"film", "movie", "music", "actor", "show", "television", "celebrity", "star", "album", "song", "hollywood", "series", "award", "band", "festival", "media"}
}
