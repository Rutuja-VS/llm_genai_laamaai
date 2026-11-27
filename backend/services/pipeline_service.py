import time
from collections import Counter
import numpy as np
from typing import Dict, Any, List, Optional

from backend.config import SUPPORTED_ALGORITHMS
from backend.services.dataset_service import DatasetService
from backend.services.clustering_service import ClusteringService
from backend.services.topic_service import TopicService
from backend.services.summarization_service import SummarizationService
from backend.services.evaluation_service import EvaluationService


class PipelineService:
    _instance = None

    def __init__(self):
        pass

    @classmethod
    def get_instance(cls) -> 'PipelineService':
        if cls._instance is None:
            cls._instance = PipelineService()
        return cls._instance

    def _retrieve_for_algorithm(
        self, clustering_svc: ClusteringService, query_embedding: np.ndarray, alg: str, top_k: int
    ):
        if alg in ("dbscan", "dbscan_lda"):
            return clustering_svc.retrieve_by_dbscan(query_embedding, top_k_articles=top_k)
        if alg == "hybrid":
            return clustering_svc.retrieve_by_hybrid(query_embedding, top_k_clusters=3, top_k_articles=top_k)
        if alg == "agglomerative":
            return clustering_svc.retrieve_by_agglomerative(query_embedding, top_k_articles=top_k)
        if alg in ("normal_lda", "summary_based_lda"):
            return clustering_svc.retrieve_by_semantic(query_embedding, top_k_articles=top_k)
        return clustering_svc.retrieve_by_kmeans(query_embedding, top_k_clusters=3, top_k_articles=top_k)

    def process_query(
        self,
        query: str,
        algorithm: str = "kmeans",
        top_k: int = 5,
        model: str = "Auto",
    ) -> Dict[str, Any]:
        start_time = time.time()

        dataset_svc = DatasetService.get_instance()
        if not dataset_svc.is_loaded:
            dataset_svc.initialize()

        clustering_svc = ClusteringService.get_instance()
        if not clustering_svc.is_initialized:
            clustering_svc.initialize()

        topic_svc = TopicService.get_instance()
        summarization_svc = SummarizationService.get_instance()
        eval_svc = EvaluationService.get_instance()

        alg = algorithm.lower().strip()
        if alg not in SUPPORTED_ALGORITHMS:
            alg = "kmeans"

        # 1. Query Embedding
        query_embedding = dataset_svc.encode_query(query)

        # 2. Retrieval
        retrieved_articles, top_cluster_ids, cluster_info = self._retrieve_for_algorithm(
            clustering_svc, query_embedding, alg, top_k
        )
        avg_similarity = (
            round(float(np.mean([a["similarity"] for a in retrieved_articles])), 4)
            if retrieved_articles
            else 0.0
        )

        # 3. Text & Deduplicated Reference Summary (Strict Protocol)
        combined_text = "\n\n".join([a["article"] for a in retrieved_articles])
        seen_refs = set()
        unique_references = []
        reference_highlights = []
        for a in retrieved_articles:
            ref = (a.get("reference") or "").strip()
            if ref and ref not in seen_refs:
                seen_refs.add(ref)
                unique_references.append(ref)
                reference_highlights.append({
                    "dataset_index": a["dataset_index"],
                    "cluster_id": a["cluster_id"],
                    "similarity": a["similarity"],
                    "reference": ref,
                })
        reference_summary = " ".join(unique_references)
        sentences = topic_svc.get_sentences(combined_text)

        # 4. Topic Modelling (LDA)
        lda_result = topic_svc.run_lda(sentences)
        detected_topic = lda_result["dominant_topic"]
        dominant_keywords = lda_result["dominant_keywords"]
        topic_topics = lda_result["topics"]
        filtered_sentences = lda_result["filtered_sentences"]

        for art in retrieved_articles:
            art_sentences = topic_svc.get_sentences(art["article"])
            if art_sentences:
                art["detected_topic"] = topic_svc.run_lda(art_sentences)["dominant_topic"]
            else:
                art["detected_topic"] = detected_topic

        # 5. Sentence Selection & Summarization Strategy per Pipeline Combination
        if alg in ("kmeans", "dbscan"):
            # Normal clustering pipelines: rank retrieved sentences directly via TextRank (no LDA filter)
            candidate_sentences = sentences
            selected_sentences, textrank_scores = summarization_svc.run_textrank(candidate_sentences)
            generated_summary, summarizer_model = summarization_svc.generate_summary(
                selected_sentences, [a["article"] for a in retrieved_articles], target_model=model, query=query
            )
        elif alg == "summary_based_lda":
            # Two-stage Summary-Based (Hybrid) LDA:
            # Stage 1: Normal LDA draft from filtered sentences
            stage1_sents, _ = summarization_svc.run_textrank(filtered_sentences, top_k=15)
            stage1_draft = " ".join(stage1_sents[:8])
            # Stage 2: Re-run LDA seeded with Stage 1 draft + filtered sentences for refined topic focus
            stage2_pool = topic_svc.get_sentences(stage1_draft) + filtered_sentences
            stage2_lda = topic_svc.run_lda(stage2_pool)
            detected_topic = stage2_lda["dominant_topic"]
            dominant_keywords = stage2_lda["dominant_keywords"]
            topic_topics = stage2_lda["topics"]
            selected_sentences, textrank_scores = summarization_svc.run_textrank(stage2_lda["filtered_sentences"])
            generated_summary, summarizer_model = summarization_svc.generate_summary(
                selected_sentences, [a["article"] for a in retrieved_articles], target_model=model, query=query
            )
        else:
            # Hybrid / LDA-filtered pipelines: normal_lda, kmeans_lda, dbscan_lda, hybrid, agglomerative
            selected_sentences, textrank_scores = summarization_svc.run_textrank(filtered_sentences)
            generated_summary, summarizer_model = summarization_svc.generate_summary(
                selected_sentences, [a["article"] for a in retrieved_articles], target_model=model, query=query
            )

        # 6. Strict Evaluation Metrics
        metrics = eval_svc.evaluate(reference_summary, generated_summary)

        # 7. Visualization Data Payload
        topic_distribution_chart = [
            {
                "topic": t["category"],
                "probability": t["mean_probability"],
                "topic_number": t["topic_number"],
                "keywords": ", ".join(t["keywords"][:4]),
            }
            for t in topic_topics
        ]

        cluster_similarity_chart = [
            {
                "cluster_id": f"Cluster {c['cluster_id']}",
                "similarity": c["similarity"],
                "article_count": c["article_count"],
            }
            for c in cluster_info
        ]

        article_similarity_chart = [
            {
                "article_label": f"Art #{a['dataset_index']}",
                "similarity": a["similarity"],
                "cluster_id": f"Cluster {a['cluster_id']}",
            }
            for a in retrieved_articles
        ]

        execution_time_ms = round((time.time() - start_time) * 1000, 2)
        alg_meta = SUPPORTED_ALGORITHMS.get(alg, SUPPORTED_ALGORITHMS["kmeans"])

        analysis_text = (
            f"Query '{query}' executed via {alg_meta['name']} ({alg_meta['type']}) in {execution_time_ms} ms. "
            f"Retrieved {len(retrieved_articles)} unique articles (mean cosine similarity {avg_similarity}); "
            f"top cluster Cluster {top_cluster_ids[0] if top_cluster_ids else 0} scored {cluster_info[0]['similarity'] if cluster_info else 0.0}. "
            f"LDA mapped dominant domain topic '{detected_topic}' ({', '.join(dominant_keywords[:5])}). "
            f"Summarizer '{summarizer_model}' achieved ROUGE-1 F1 {metrics['rouge1']['f1']}, "
            f"ROUGE-L F1 {metrics['rougeL']['f1']}, Cosine Similarity {metrics['cosine_similarity']}, "
            f"and RMS Error {metrics['rms_error']} against deduplicated reference highlights."
        )

        return {
            "query": query,
            "algorithm": alg,
            "algorithm_name": alg_meta["name"],
            "algorithm_type": alg_meta["type"],
            "algorithm_flow": alg_meta.get("flow", []),
            "detected_topic": detected_topic,
            "dominant_keywords": dominant_keywords,
            "top_cluster_id": top_cluster_ids[0] if top_cluster_ids else 0,
            "top_cluster_similarity": cluster_info[0]["similarity"] if cluster_info else 0.0,
            "retrieved_articles_count": len(retrieved_articles),
            "average_similarity": avg_similarity,
            "execution_time_ms": execution_time_ms,
            "top_clusters": cluster_info,
            "retrieved_articles": retrieved_articles,
            "generated_summary": generated_summary,
            "reference_summary": reference_summary,
            "reference_highlights": reference_highlights,
            "summarizer_model": summarizer_model,
            "metrics": metrics,
            "visualization_data": {
                "topic_distribution": topic_distribution_chart,
                "cluster_similarity": cluster_similarity_chart,
                "article_similarity": article_similarity_chart,
                "textrank_scores": textrank_scores[:15],
                "topic_keywords": dominant_keywords,
            },
            "detailed_analysis": analysis_text,
        }

    def process_all_pipelines(self, query: str, selected_model: str = "Auto", top_k: int = 5) -> Dict[str, Any]:
        start_time = time.time()
        all_keys = list(SUPPORTED_ALGORITHMS.keys())
        results = {}
        for key in all_keys:
            results[key] = self.process_query(query, algorithm=key, top_k=top_k, model=selected_model)

        base_res = results.get("summary_based_lda") or results["kmeans"]
        combined_summaries = " ".join(r["generated_summary"] for r in results.values())
        words = [w.lower() for w in combined_summaries.split() if len(w) > 3 and w.isalpha()]
        word_freqs = dict(Counter(words).most_common(20))

        return {
            "query": query,
            "selected_model": selected_model,
            "execution_time_ms": round((time.time() - start_time) * 1000, 2),
            "pipelines": results,
            "summaries": {k: v["generated_summary"] for k, v in results.items()},
            "evaluations": {k: v["metrics"] for k, v in results.items()},
            "details": {
                "user_query": query,
                "retrieved_articles": [
                    {
                        "title": f"Article #{art['dataset_index']} (Sim: {art['similarity']})",
                        "snippet": art["article"][:250] + "...",
                        "similarity": art["similarity"],
                        "cluster_id": art["cluster_id"],
                    }
                    for art in base_res["retrieved_articles"]
                ],
                "lda_topics": [
                    f"Topic {t['topic_number']} ({t['topic']}): {t['keywords']}"
                    for t in base_res["visualization_data"]["topic_distribution"]
                ],
                "dominant_topic": base_res["detected_topic"],
                "dominant_keywords": base_res["dominant_keywords"],
                "textrank_sentences": [item["sentence"] for item in base_res["visualization_data"]["textrank_scores"][:6]],
                "reference_summary": base_res["reference_summary"],
            },
            "visualization": {
                "wordcloud_freqs": word_freqs,
                "dominant_keywords": base_res["dominant_keywords"][:10],
                "topic_distribution": [
                    {"topic": t["topic"], "probability": t["probability"]}
                    for t in base_res["visualization_data"]["topic_distribution"]
                ],
                "textrank_scores": base_res["visualization_data"]["textrank_scores"][:10],
                "rouge_comparison": {k: v["metrics"]["rouge1"]["f1"] for k, v in results.items()},
            },
        }

    def compare_algorithms(self, query: str, top_k: int = 5, model: str = "Auto") -> Dict[str, Any]:
        clustering_svc = ClusteringService.get_instance()
        if not clustering_svc.is_initialized:
            clustering_svc.initialize()

        kmeans_stats = clustering_svc.get_cluster_stats("kmeans")
        dbscan_stats = clustering_svc.get_cluster_stats("dbscan")
        hybrid_stats = clustering_svc.get_cluster_stats("hybrid")
        agg_stats = clustering_svc.get_cluster_stats("agglomerative")

        stat_map = {
            "kmeans": kmeans_stats,
            "kmeans_lda": kmeans_stats,
            "dbscan": dbscan_stats,
            "dbscan_lda": dbscan_stats,
            "hybrid": hybrid_stats,
            "agglomerative": agg_stats,
            "normal_lda": kmeans_stats,
            "summary_based_lda": kmeans_stats,
        }

        results_by_alg: Dict[str, Dict[str, Any]] = {}
        comparison_table: List[Dict[str, Any]] = []

        for alg_key, meta in SUPPORTED_ALGORITHMS.items():
            res = self.process_query(query, algorithm=alg_key, top_k=top_k, model=model)
            results_by_alg[alg_key] = res
            st = stat_map.get(alg_key, kmeans_stats)
            comparison_table.append({
                "id": alg_key,
                "algorithm": meta["name"],
                "type": meta["type"],
                "clusters": st["total_clusters"],
                "noise_points": st["noise_points"],
                "retrieved_articles": res["retrieved_articles_count"],
                "average_similarity": res["average_similarity"],
                "execution_time_ms": res["execution_time_ms"],
                "rouge1": res["metrics"]["rouge1"]["f1"],
                "rouge2": res["metrics"]["rouge2"]["f1"],
                "rougeL": res["metrics"]["rougeL"]["f1"],
                "weighted_rouge": res["metrics"]["weighted_rouge"],
                "cosine_similarity": res["metrics"]["cosine_similarity"],
                "rms_error": res["metrics"]["rms_error"],
                "precision": res["metrics"]["precision"],
                "recall": res["metrics"]["recall"],
                "f1": res["metrics"]["f1"],
                "generated_summary": res["generated_summary"],
                "reference_summary": res["reference_summary"],
                "summarizer_model": res["summarizer_model"],
                "detected_topic": res["detected_topic"],
            })

        best_sim_alg = max(comparison_table, key=lambda x: x["average_similarity"])
        best_rouge_alg = max(comparison_table, key=lambda x: x["rouge1"])
        best_cos_alg = max(comparison_table, key=lambda x: x["cosine_similarity"])

        insight_text = (
            f"Across all {len(comparison_table)} pipeline combinations for '{query}': "
            f"{best_sim_alg['algorithm']} achieved the top retrieval similarity ({best_sim_alg['average_similarity']}), "
            f"{best_rouge_alg['algorithm']} achieved the highest ROUGE-1 F1 ({best_rouge_alg['rouge1']}), and "
            f"{best_cos_alg['algorithm']} led semantic alignment with Cosine Similarity {best_cos_alg['cosine_similarity']}."
        )

        return {
            "query": query,
            "comparison": comparison_table,
            "insights": insight_text,
            "results": results_by_alg,
            "kmeans_result": results_by_alg["kmeans"],
            "dbscan_result": results_by_alg["dbscan"],
            "hybrid_result": results_by_alg["hybrid"],
        }
