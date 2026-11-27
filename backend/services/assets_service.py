import os
import json
import pandas as pd
from typing import Dict, Any, List

from backend.config import (
    SUPPORTED_ALGORITHMS,
    KMEANS_CLUSTERS_DEFAULT,
    DBSCAN_EPS_DEFAULT,
    DBSCAN_MIN_SAMPLES_DEFAULT,
    DEFAULT_NUM_TOPICS,
    DEFAULT_TOP_K_ARTICLES,
    EMBEDDING_MODEL_NAME,
    BART_MODEL_NAME,
)

class AssetsService:
    _instance = None

    def __init__(self):
        self.base_static_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")

    @classmethod
    def get_instance(cls) -> 'AssetsService':
        if cls._instance is None:
            cls._instance = AssetsService()
        return cls._instance

    def get_tables_data(self) -> Dict[str, Any]:
        tables_path = os.path.join(self.base_static_dir, "visual_results", "tables.json")
        if os.path.exists(tables_path):
            with open(tables_path, "r") as f:
                return json.load(f)
        return {}

    def get_full_comparison_benchmark(self) -> Dict[str, Any]:
        tables = AssetsService.get_instance().get_tables_data()
        six_models_table = tables.get("6_models_comparisons", [])
        hybrid_models_table = tables.get("hybrid_models", [])
        normal_vs_hybrid_lda = tables.get("normal_vs_hybrid_lda", [])
        normal_vs_hybrid_kmeans = tables.get("normal_vs_hybrid_kmeans", [])
        normal_vs_hybrid_dbscan = tables.get("normal_vs_hybrid_dbscan", [])

        # Visual chart URLs from visual_results.zip
        visual_charts = {
            "six_models": [
                {"title": "ROUGE-1 Evaluation Across 6 Models", "image_url": "/static/visual_results/6_models_comparisons/image1.png"},
                {"title": "ROUGE-2 Evaluation Across 6 Models", "image_url": "/static/visual_results/6_models_comparisons/image2.png"},
                {"title": "ROUGE-L Evaluation Across 6 Models", "image_url": "/static/visual_results/6_models_comparisons/image3.png"},
                {"title": "Weighted ROUGE & Cosine Similarity Across 6 Models", "image_url": "/static/visual_results/6_models_comparisons/image4.png"},
                {"title": "RMS Error Comparison Across 6 Models", "image_url": "/static/visual_results/6_models_comparisons/image5.png"},
                {"title": "Overall Model Performance Overview Chart", "image_url": "/static/visual_results/6_models_comparisons/image6.png"},
            ],
            "hybrid_models": [
                {"title": "Hybrid Models ROUGE-1", "image_url": "/static/visual_results/hybrid_models/image1.png"},
                {"title": "Hybrid Models ROUGE-2", "image_url": "/static/visual_results/hybrid_models/image2.png"},
                {"title": "Hybrid Models ROUGE-L", "image_url": "/static/visual_results/hybrid_models/image3.png"},
                {"title": "Hybrid Models Cosine Similarity & Weighted ROUGE", "image_url": "/static/visual_results/hybrid_models/image4.png"},
                {"title": "Hybrid Models RMS Error", "image_url": "/static/visual_results/hybrid_models/image5.png"},
                {"title": "Hybrid Models Benchmark Radar Chart", "image_url": "/static/visual_results/hybrid_models/image6.png"},
            ],
            "normal_vs_hybrid_lda": [
                {"title": "Normal vs Hybrid LDA - ROUGE-1", "image_url": "/static/visual_results/normal_vs_hybrid_lda/image1.png"},
                {"title": "Normal vs Hybrid LDA - ROUGE-2", "image_url": "/static/visual_results/normal_vs_hybrid_lda/image2.png"},
                {"title": "Normal vs Hybrid LDA - ROUGE-L", "image_url": "/static/visual_results/normal_vs_hybrid_lda/image3.png"},
                {"title": "Normal vs Hybrid LDA - Weighted ROUGE", "image_url": "/static/visual_results/normal_vs_hybrid_lda/image4.png"},
                {"title": "Normal vs Hybrid LDA - Cosine Sim & RMS Error", "image_url": "/static/visual_results/normal_vs_hybrid_lda/image5.png"},
                {"title": "Normal vs Hybrid LDA - Complete Comparison", "image_url": "/static/visual_results/normal_vs_hybrid_lda/image6.png"},
            ],
            "normal_vs_hybrid_kmeans": [
                {"title": "Normal vs Hybrid K-Means - ROUGE-1", "image_url": "/static/visual_results/normal_vs_hybrid_kmeans/image1.png"},
                {"title": "Normal vs Hybrid K-Means - ROUGE-2", "image_url": "/static/visual_results/normal_vs_hybrid_kmeans/image2.png"},
                {"title": "Normal vs Hybrid K-Means - ROUGE-L", "image_url": "/static/visual_results/normal_vs_hybrid_kmeans/image3.png"},
                {"title": "Normal vs Hybrid K-Means - Cosine Similarity", "image_url": "/static/visual_results/normal_vs_hybrid_kmeans/image4.png"},
                {"title": "Normal vs Hybrid K-Means - RMS Error", "image_url": "/static/visual_results/normal_vs_hybrid_kmeans/image5.png"},
                {"title": "Normal vs Hybrid K-Means - Complete Overview", "image_url": "/static/visual_results/normal_vs_hybrid_kmeans/image6.png"},
            ],
            "normal_vs_hybrid_dbscan": [
                {"title": "Normal vs Hybrid DBSCAN - ROUGE-1", "image_url": "/static/visual_results/normal_vs_hybrid_dbscan/image1.png"},
                {"title": "Normal vs Hybrid DBSCAN - ROUGE-2", "image_url": "/static/visual_results/normal_vs_hybrid_dbscan/image2.png"},
                {"title": "Normal vs Hybrid DBSCAN - ROUGE-L", "image_url": "/static/visual_results/normal_vs_hybrid_dbscan/image3.png"},
                {"title": "Normal vs Hybrid DBSCAN - Weighted ROUGE", "image_url": "/static/visual_results/normal_vs_hybrid_dbscan/image4.png"},
                {"title": "Normal vs Hybrid DBSCAN - Cosine Sim & RMS Error", "image_url": "/static/visual_results/normal_vs_hybrid_dbscan/image5.png"},
                {"title": "Normal vs Hybrid DBSCAN - Complete Overview", "image_url": "/static/visual_results/normal_vs_hybrid_dbscan/image6.png"},
            ]
        }

        # Formatted 6 models list for React table
        models_list = []
        if len(six_models_table) > 1:
            headers = six_models_table[0]
            for row in six_models_table[1:]:
                if len(row) >= 13:
                    models_list.append({
                        "model": row[0],
                        "rouge1_precision": float(row[1]),
                        "rouge1_recall": float(row[2]),
                        "rouge1_f1": float(row[3]),
                        "rouge2_precision": float(row[4]),
                        "rouge2_recall": float(row[5]),
                        "rouge2_f1": float(row[6]),
                        "rougeL_precision": float(row[7]),
                        "rougeL_recall": float(row[8]),
                        "rougeL_f1": float(row[9]),
                        "weighted_rouge": float(row[10]),
                        "cosine_similarity": float(row[11]),
                        "rms_error": float(row[12])
                    })

        return {
            "six_models_table": six_models_table,
            "models_list": models_list,
            "hybrid_models_table": hybrid_models_table,
            "normal_vs_hybrid_lda": normal_vs_hybrid_lda,
            "normal_vs_hybrid_kmeans": normal_vs_hybrid_kmeans,
            "normal_vs_hybrid_dbscan": normal_vs_hybrid_dbscan,
            "visual_charts": visual_charts
        }

    def get_lda_normal_data(self) -> Dict[str, Any]:
        return {
            "title": "Normal LDA Summarization Pipeline (LDA.zip)",
            "description": "Standard Latent Dirichlet Allocation pipeline for topic discovery & summarization.",
            "metrics_image": "/static/lda/all_evaluation_metrics.png",
            "topic_prob_image": "/static/lda/topic_probability.png",
            "topic_wordcloud_image": "/static/lda/topic_wordcloud.png",
            "summary_wordcloud_image": "/static/lda/summary_wordcloud.png",
        }

    def get_summary_based_lda_data(self) -> Dict[str, Any]:
        return {
            "title": "Summary-Based LDA / Hybrid LDA Pipeline (Summary_based_LDA.zip)",
            "description": "Advanced Hybrid LDA pipeline using summary-guided topic selection & LLM fine-tuning.",
            "llama": {
                "metrics_image": "/static/summary_based_lda/llama/all_evaluation_metrics.png",
                "topic_prob_image": "/static/summary_based_lda/llama/topic_probability.png",
                "summary_wordcloud_image": "/static/summary_based_lda/llama/summary_wordcloud.png",
                "topic_wordcloud_image": "/static/summary_based_lda/llama/topic_wordcloud.png",
                "textrank_image": "/static/summary_based_lda/llama/textrank_scores.png",
                "rouge_scores_image": "/static/summary_based_lda/llama/rouge_scores.png",
            },
            "genai": {
                "rouge1_image": "/static/summary_based_lda/genai/rouge1_evaluation.png",
                "rouge2_image": "/static/summary_based_lda/genai/rouge2_evaluation.png",
                "additional_metrics_image": "/static/summary_based_lda/genai/additional_metrics.png",
                "summary_wordcloud_image": "/static/summary_based_lda/genai/summary_wordcloud.png",
                "topic_wordcloud_image": "/static/summary_based_lda/genai/topic_wordcloud.png",
                "textrank_image": "/static/summary_based_lda/genai/textrank_scores.png",
                "topic_prob_image": "/static/summary_based_lda/genai/topic_probability.png",
                "rouge_scores_image": "/static/summary_based_lda/genai/rouge_scores.png",
            }
        }

    def get_25_prompts_data(self) -> Dict[str, Any]:
        """Load the 25 evaluation prompts benchmark from CSV (matching 25_evaluation_prompts.docx)."""
        results_csv = os.path.join(
            self.base_static_dir, "summary_based_lda", "genai", "summary_based_lda_genai_25_prompt_results.csv"
        )
        avg_csv = os.path.join(
            self.base_static_dir, "summary_based_lda", "genai", "summary_based_lda_genai_25_prompt_average.csv"
        )

        prompts: List[Dict[str, Any]] = []
        if os.path.exists(results_csv):
            df = pd.read_csv(results_csv)
            for _, row in df.iterrows():
                prompts.append({
                    "prompt_id": int(row["Prompt ID"]),
                    "query": str(row["Query"]),
                    "reference_summary": str(row["Input Summary"]),
                    "lda_topics": str(row["LDA Discovered Topics"]),
                    "detected_topic": int(row["Detected Topic"]) if pd.notna(row["Detected Topic"]) else 1,
                    "generated_summary": str(row["Generated Summary"]),
                    "rouge1_precision": round(float(row["ROUGE-1 Precision"]), 4),
                    "rouge1_recall": round(float(row["ROUGE-1 Recall"]), 4),
                    "rouge1_f1": round(float(row["ROUGE-1 F1"]), 4),
                    "rouge2_precision": round(float(row["ROUGE-2 Precision"]), 4),
                    "rouge2_recall": round(float(row["ROUGE-2 Recall"]), 4),
                    "rouge2_f1": round(float(row["ROUGE-2 F1"]), 4),
                    "rougeL_precision": round(float(row["ROUGE-L Precision"]), 4),
                    "rougeL_recall": round(float(row["ROUGE-L Recall"]), 4),
                    "rougeL_f1": round(float(row["ROUGE-L F1"]), 4),
                    "weighted_rouge": round(float(row["Weighted Rouge Score"]), 4),
                    "cosine_similarity": round(float(row["Cosine Similarity"]), 4),
                    "rms_error": round(float(row["RMS Error"]), 4),
                })

        averages: Dict[str, float] = {}
        if os.path.exists(avg_csv):
            avg_df = pd.read_csv(avg_csv)
            for _, row in avg_df.iterrows():
                metric_name = str(row.iloc[0]).strip()
                averages[metric_name] = round(float(row.iloc[1]), 4)

        return {
            "source_doc": "25_evaluation_prompts.docx",
            "total_prompts": len(prompts),
            "averages": averages,
            "prompts": prompts,
        }

    def get_algorithms_catalog(self) -> Dict[str, Any]:
        """Return algorithm explanations, step-by-step data flows, hyperparameters, and strict protocols."""
        return {
            "algorithms": list(SUPPORTED_ALGORITHMS.values()),
            "hyperparameters": {
                "embedding_model": EMBEDDING_MODEL_NAME,
                "embedding_dimension": 384,
                "summarizer_local_model": BART_MODEL_NAME,
                "kmeans_clusters": KMEANS_CLUSTERS_DEFAULT,
                "dbscan_eps": DBSCAN_EPS_DEFAULT,
                "dbscan_min_samples": DBSCAN_MIN_SAMPLES_DEFAULT,
                "lda_topics": DEFAULT_NUM_TOPICS,
                "textrank_alpha": 0.85,
                "default_top_k": DEFAULT_TOP_K_ARTICLES,
            },
            "strict_protocols": [
                {
                    "title": "Deduplicated Ground-Truth Reference Construction",
                    "detail": "Retrieved candidate articles are deduplicated by dataset index and text fingerprint before joining their CNN/DailyMail highlights into the reference summary.",
                },
                {
                    "title": "Query-Driven Retrieval & Density Filtering",
                    "detail": "Queries are embedded into 384-D normalized vectors using all-MiniLM-L6-v2 and routed via K-Means centroids, DBSCAN density (filtering noise -1), Agglomerative linkage, or hybrid ensembles.",
                },
                {
                    "title": "Two-Stage Topic Filtering & TextRank PageRank",
                    "detail": "Sentences are filtered by 5-topic LDA (or 2-stage Summary-Based LDA) and ranked with NetworkX PageRank (alpha=0.85) over cosine similarity graphs.",
                },
                {
                    "title": "Factual Abstractive Summarization & Multi-Metric Evaluation",
                    "detail": "Summaries are evaluated with stemmed ROUGE-1, ROUGE-2, ROUGE-L (Precision, Recall, F1), Weighted ROUGE, 384-D Cosine Similarity, and embedding RMS Error.",
                },
            ],
        }
