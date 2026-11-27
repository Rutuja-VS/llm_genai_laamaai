import os
import pickle
import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from collections import Counter
from sklearn.cluster import MiniBatchKMeans, KMeans, DBSCAN, AgglomerativeClustering
from sklearn.decomposition import PCA
from sklearn.metrics.pairwise import cosine_similarity

from backend.config import MODELS_DIR, KMEANS_CLUSTERS_DEFAULT, DBSCAN_EPS_DEFAULT, DBSCAN_MIN_SAMPLES_DEFAULT
from backend.services.dataset_service import DatasetService

class ClusteringService:
    _instance = None

    def __init__(self):
        self.kmeans_model = None
        self.kmeans_labels = None
        self.dbscan_model = None
        self.dbscan_labels = None
        self.agglomerative_labels = None
        self.pca_coords_kmeans = None
        self.pca_coords_dbscan = None
        self.pca_coords_hybrid = None
        self.is_initialized = False

    @classmethod
    def get_instance(cls) -> 'ClusteringService':
        if cls._instance is None:
            cls._instance = ClusteringService()
        return cls._instance

    def initialize(self):
        if self.is_initialized:
            return

        ds = DatasetService.get_instance()
        if not ds.is_loaded:
            ds.initialize()

        embeddings = ds.embeddings
        n_samples = len(embeddings)
        print(f"Initializing ClusteringService for {n_samples:,} article embeddings...")

        kmeans_path = MODELS_DIR / "kmeans_model.pkl"
        kmeans_labels_path = MODELS_DIR / "kmeans_labels.pkl"
        dbscan_labels_path = MODELS_DIR / "dbscan_labels.pkl"
        agglomerative_path = MODELS_DIR / "agglomerative_labels.pkl"
        pca_path = MODELS_DIR / "pca_visualization.pkl"

        # 1. K-Means initialization
        if kmeans_path.exists() and kmeans_labels_path.exists():
            with open(kmeans_path, "rb") as f:
                self.kmeans_model = pickle.load(f)
            with open(kmeans_labels_path, "rb") as f:
                self.kmeans_labels = pickle.load(f)
        else:
            n_clusters = min(KMEANS_CLUSTERS_DEFAULT, max(2, n_samples // 50))
            self.kmeans_model = MiniBatchKMeans(n_clusters=n_clusters, random_state=42, batch_size=256)
            self.kmeans_labels = self.kmeans_model.fit_predict(embeddings)

            with open(kmeans_path, "wb") as f:
                pickle.dump(self.kmeans_model, f)
            with open(kmeans_labels_path, "wb") as f:
                pickle.dump(self.kmeans_labels, f)

        # 2. DBSCAN initialization
        if dbscan_labels_path.exists():
            with open(dbscan_labels_path, "rb") as f:
                self.dbscan_labels = pickle.load(f)
        else:
            dbscan = DBSCAN(eps=DBSCAN_EPS_DEFAULT, min_samples=DBSCAN_MIN_SAMPLES_DEFAULT, metric="cosine")
            self.dbscan_labels = dbscan.fit_predict(embeddings)
            with open(dbscan_labels_path, "wb") as f:
                pickle.dump(self.dbscan_labels, f)

        # 3. Agglomerative Hierarchical Clustering
        if agglomerative_path.exists():
            with open(agglomerative_path, "rb") as f:
                self.agglomerative_labels = pickle.load(f)
        else:
            n_clusters = min(KMEANS_CLUSTERS_DEFAULT, max(2, n_samples // 50))
            agg = AgglomerativeClustering(n_clusters=n_clusters, metric="cosine", linkage="average")
            self.agglomerative_labels = agg.fit_predict(embeddings)
            with open(agglomerative_path, "wb") as f:
                pickle.dump(self.agglomerative_labels, f)

        # 4. PCA for 2D Visualization
        if pca_path.exists():
            with open(pca_path, "rb") as f:
                pca_data = pickle.load(f)
                self.pca_coords_kmeans = pca_data.get("kmeans")
                self.pca_coords_dbscan = pca_data.get("dbscan")
                self.pca_coords_hybrid = pca_data.get("hybrid", self.pca_coords_kmeans)
        else:
            pca = PCA(n_components=2, random_state=42)
            sampled_indices = np.random.choice(n_samples, min(1000, n_samples), replace=False)
            pca_2d = pca.fit_transform(embeddings[sampled_indices])

            self.pca_coords_kmeans = [
                {
                    "x": round(float(pca_2d[i, 0]), 4),
                    "y": round(float(pca_2d[i, 1]), 4),
                    "cluster_id": int(self.kmeans_labels[sampled_indices[i]]),
                    "index": int(sampled_indices[i])
                }
                for i in range(len(sampled_indices))
            ]

            self.pca_coords_dbscan = [
                {
                    "x": round(float(pca_2d[i, 0]), 4),
                    "y": round(float(pca_2d[i, 1]), 4),
                    "cluster_id": int(self.dbscan_labels[sampled_indices[i]]),
                    "is_noise": bool(self.dbscan_labels[sampled_indices[i]] == -1),
                    "index": int(sampled_indices[i])
                }
                for i in range(len(sampled_indices))
            ]

            self.pca_coords_hybrid = [
                {
                    "x": round(float(pca_2d[i, 0]), 4),
                    "y": round(float(pca_2d[i, 1]), 4),
                    "cluster_id": int(self.kmeans_labels[sampled_indices[i]]),
                    "is_noise": bool(self.dbscan_labels[sampled_indices[i]] == -1),
                    "index": int(sampled_indices[i])
                }
                for i in range(len(sampled_indices))
            ]

            with open(pca_path, "wb") as f:
                pickle.dump({"kmeans": self.pca_coords_kmeans, "dbscan": self.pca_coords_dbscan, "hybrid": self.pca_coords_hybrid}, f)

        self.is_initialized = True

    def retrieve_by_kmeans(self, query_embedding: np.ndarray, top_k_clusters: int = 3, top_k_articles: int = 5) -> Tuple[List[Dict[str, Any]], List[int], List[Dict[str, Any]]]:
        ds = DatasetService.get_instance()
        centroids = self.kmeans_model.cluster_centers_

        cluster_similarities = cosine_similarity([query_embedding], centroids)[0]
        top_cluster_ids = [int(idx) for idx in np.argsort(cluster_similarities)[-top_k_clusters:][::-1]]

        candidate_indices = [idx for idx, label in enumerate(self.kmeans_labels) if label in top_cluster_ids]
        if not candidate_indices:
            candidate_indices = list(range(len(ds.articles)))

        candidate_embeddings = ds.embeddings[candidate_indices]
        article_sims = cosine_similarity([query_embedding], candidate_embeddings)[0]

        top_positions = np.argsort(article_sims)[::-1]

        retrieved_data = []
        seen_indices = set()
        seen_texts = set()
        for pos in top_positions:
            dataset_idx = int(candidate_indices[pos])
            text_key = ds.articles[dataset_idx][:200]
            if dataset_idx in seen_indices or text_key in seen_texts:
                continue
            seen_indices.add(dataset_idx)
            seen_texts.add(text_key)
            sim = float(article_sims[pos])
            cluster_id = int(self.kmeans_labels[dataset_idx])
            retrieved_data.append({
                "dataset_index": dataset_idx,
                "cluster_id": cluster_id,
                "similarity": round(sim, 4),
                "article": ds.articles[dataset_idx],
                "reference": ds.reference_summaries[dataset_idx]
            })
            if len(retrieved_data) >= top_k_articles:
                break

        cluster_info = [
            {
                "cluster_id": cid,
                "similarity": round(float(cluster_similarities[cid]), 4),
                "article_count": int(np.sum(self.kmeans_labels == cid))
            }
            for cid in top_cluster_ids
        ]

        return retrieved_data, top_cluster_ids, cluster_info

    def retrieve_by_dbscan(self, query_embedding: np.ndarray, top_k_articles: int = 5) -> Tuple[List[Dict[str, Any]], List[int], List[Dict[str, Any]]]:
        ds = DatasetService.get_instance()
        all_sims = cosine_similarity([query_embedding], ds.embeddings)[0]
        sorted_indices = [int(i) for i in np.argsort(all_sims)[::-1]]

        # Prefer dense non-noise articles (-1 filtered) first, falling back if needed
        dense_indices = [i for i in sorted_indices if int(self.dbscan_labels[i]) != -1]
        ordered_indices = dense_indices if len(dense_indices) >= top_k_articles else sorted_indices

        retrieved_data = []
        seen_indices = set()
        seen_texts = set()
        top_indices = []
        for idx in ordered_indices:
            text_key = ds.articles[idx][:200]
            if idx in seen_indices or text_key in seen_texts:
                continue
            seen_indices.add(idx)
            seen_texts.add(text_key)
            top_indices.append(idx)
            sim = float(all_sims[idx])
            c_id = int(self.dbscan_labels[idx])
            retrieved_data.append({
                "dataset_index": idx,
                "cluster_id": c_id,
                "similarity": round(sim, 4),
                "article": ds.articles[idx],
                "reference": ds.reference_summaries[idx],
                "is_noise": bool(c_id == -1)
            })
            if len(retrieved_data) >= top_k_articles:
                break

        retrieved_clusters = [r["cluster_id"] for r in retrieved_data]

        top_cluster_ids = sorted(list(set(retrieved_clusters)))
        cluster_info = [
            {
                "cluster_id": cid,
                "similarity": round(float(np.mean([all_sims[i] for i in top_indices if self.dbscan_labels[i] == cid])), 4) if any(self.dbscan_labels[i] == cid for i in top_indices) else 0.0,
                "article_count": int(np.sum(self.dbscan_labels == cid)),
                "is_noise": bool(cid == -1)
            }
            for cid in top_cluster_ids
        ]

        return retrieved_data, top_cluster_ids, cluster_info

    def retrieve_by_hybrid(self, query_embedding: np.ndarray, top_k_clusters: int = 3, top_k_articles: int = 5) -> Tuple[List[Dict[str, Any]], List[int], List[Dict[str, Any]]]:
        """
        Two-stage Hybrid Ensemble Retrieval:
        Stage 1: Global routing via K-Means centroid similarity to isolate top candidate regions.
        Stage 2: Local density filtering via DBSCAN to prioritize dense non-noise subclusters.
        """
        ds = DatasetService.get_instance()
        centroids = self.kmeans_model.cluster_centers_

        # Stage 1: Centroid routing
        cluster_similarities = cosine_similarity([query_embedding], centroids)[0]
        top_kmeans_clusters = [int(idx) for idx in np.argsort(cluster_similarities)[-top_k_clusters:][::-1]]

        candidate_indices = [idx for idx, label in enumerate(self.kmeans_labels) if label in top_kmeans_clusters]
        if not candidate_indices:
            candidate_indices = list(range(len(ds.articles)))

        # Stage 2: Density noise filtering & hybrid scoring
        candidate_embeddings = ds.embeddings[candidate_indices]
        article_sims = cosine_similarity([query_embedding], candidate_embeddings)[0]

        # Prioritize non-noise points (DBSCAN != -1) while incorporating similarity score
        scored_candidates = []
        for pos, idx in enumerate(candidate_indices):
            raw_sim = float(article_sims[pos])
            db_label = int(self.dbscan_labels[idx])
            is_noise = (db_label == -1)
            # Boost dense points over noise points slightly in ranking
            hybrid_score = raw_sim * 1.1 if not is_noise else raw_sim * 0.9

            scored_candidates.append({
                "pos": pos,
                "idx": idx,
                "raw_sim": raw_sim,
                "hybrid_score": hybrid_score,
                "kmeans_cluster": int(self.kmeans_labels[idx]),
                "dbscan_cluster": db_label,
                "is_noise": is_noise
            })

        scored_candidates.sort(key=lambda x: x["hybrid_score"], reverse=True)

        retrieved_data = []
        seen_indices = set()
        seen_texts = set()
        for c in scored_candidates:
            dataset_idx = c["idx"]
            text_key = ds.articles[dataset_idx][:200]
            if dataset_idx in seen_indices or text_key in seen_texts:
                continue
            seen_indices.add(dataset_idx)
            seen_texts.add(text_key)
            retrieved_data.append({
                "dataset_index": dataset_idx,
                "cluster_id": c["kmeans_cluster"],
                "dbscan_cluster": c["dbscan_cluster"],
                "similarity": round(c["raw_sim"], 4),
                "article": ds.articles[dataset_idx],
                "reference": ds.reference_summaries[dataset_idx],
                "is_noise": c["is_noise"]
            })
            if len(retrieved_data) >= top_k_articles:
                break

        cluster_info = [
            {
                "cluster_id": cid,
                "similarity": round(float(cluster_similarities[cid]), 4),
                "article_count": int(np.sum(self.kmeans_labels == cid)),
                "is_hybrid": True
            }
            for cid in top_kmeans_clusters
        ]

        return retrieved_data, top_kmeans_clusters, cluster_info

    def retrieve_by_agglomerative(self, query_embedding: np.ndarray, top_k_articles: int = 5) -> Tuple[List[Dict[str, Any]], List[int], List[Dict[str, Any]]]:
        ds = DatasetService.get_instance()
        all_sims = cosine_similarity([query_embedding], ds.embeddings)[0]
        sorted_indices = [int(i) for i in np.argsort(all_sims)[::-1]]

        retrieved_data = []
        seen_indices = set()
        seen_texts = set()
        top_indices = []
        for idx in sorted_indices:
            text_key = ds.articles[idx][:200]
            if idx in seen_indices or text_key in seen_texts:
                continue
            seen_indices.add(idx)
            seen_texts.add(text_key)
            top_indices.append(idx)
            sim = float(all_sims[idx])
            c_id = int(self.agglomerative_labels[idx])
            retrieved_data.append({
                "dataset_index": idx,
                "cluster_id": c_id,
                "similarity": round(sim, 4),
                "article": ds.articles[idx],
                "reference": ds.reference_summaries[idx]
            })
            if len(retrieved_data) >= top_k_articles:
                break

        retrieved_clusters = [r["cluster_id"] for r in retrieved_data]
        top_cluster_ids = sorted(list(set(retrieved_clusters)))
        cluster_info = [
            {
                "cluster_id": cid,
                "similarity": round(float(np.mean([all_sims[i] for i in top_indices if self.agglomerative_labels[i] == cid])), 4) if any(self.agglomerative_labels[i] == cid for i in top_indices) else 0.0,
                "article_count": int(np.sum(self.agglomerative_labels == cid))
            }
            for cid in top_cluster_ids
        ]

        return retrieved_data, top_cluster_ids, cluster_info

    def retrieve_by_semantic(self, query_embedding: np.ndarray, top_k_articles: int = 5) -> Tuple[List[Dict[str, Any]], List[int], List[Dict[str, Any]]]:
        """Direct semantic cosine similarity retrieval (used for Normal LDA and Summary-Based LDA)."""
        ds = DatasetService.get_instance()
        all_sims = cosine_similarity([query_embedding], ds.embeddings)[0]
        sorted_indices = [int(i) for i in np.argsort(all_sims)[::-1]]

        retrieved_data = []
        seen_indices = set()
        seen_texts = set()
        for idx in sorted_indices:
            text_key = ds.articles[idx][:200]
            if idx in seen_indices or text_key in seen_texts:
                continue
            seen_indices.add(idx)
            seen_texts.add(text_key)
            sim = float(all_sims[idx])
            c_id = int(self.kmeans_labels[idx]) if self.kmeans_labels is not None else 0
            retrieved_data.append({
                "dataset_index": idx,
                "cluster_id": c_id,
                "similarity": round(sim, 4),
                "article": ds.articles[idx],
                "reference": ds.reference_summaries[idx]
            })
            if len(retrieved_data) >= top_k_articles:
                break

        top_cluster_ids = sorted(list(set(r["cluster_id"] for r in retrieved_data)))
        cluster_info = [
            {
                "cluster_id": cid,
                "similarity": round(float(np.mean([r["similarity"] for r in retrieved_data if r["cluster_id"] == cid])), 4),
                "article_count": int(np.sum(self.kmeans_labels == cid)) if self.kmeans_labels is not None else len(retrieved_data)
            }
            for cid in top_cluster_ids
        ]
        return retrieved_data, top_cluster_ids, cluster_info

    def get_cluster_stats(self, algorithm: str = "kmeans") -> Dict[str, Any]:
        alg = algorithm.lower()
        if alg == "dbscan":
            labels = self.dbscan_labels
            counts = Counter(labels)
            clusters_list = [
                {"cluster_id": int(cid), "size": int(size), "is_noise": bool(cid == -1)}
                for cid, size in sorted(counts.items())
            ]
            return {
                "algorithm": "dbscan",
                "total_clusters": len([c for c in counts if c != -1]),
                "noise_points": int(counts.get(-1, 0)),
                "total_articles": len(labels),
                "clusters": clusters_list[:50],
                "pca_scatter": self.pca_coords_dbscan[:300]
            }
        elif alg == "hybrid":
            labels = self.kmeans_labels
            counts = Counter(labels)
            db_counts = Counter(self.dbscan_labels)
            clusters_list = [
                {"cluster_id": int(cid), "size": int(size)}
                for cid, size in sorted(counts.items())
            ]
            return {
                "algorithm": "hybrid",
                "total_clusters": len(counts),
                "noise_points": int(db_counts.get(-1, 0)),
                "total_articles": len(labels),
                "clusters": clusters_list[:50],
                "pca_scatter": self.pca_coords_hybrid[:300]
            }
        elif alg == "agglomerative":
            labels = self.agglomerative_labels
            counts = Counter(labels)
            clusters_list = [
                {"cluster_id": int(cid), "size": int(size)}
                for cid, size in sorted(counts.items())
            ]
            return {
                "algorithm": "agglomerative",
                "total_clusters": len(counts),
                "noise_points": 0,
                "total_articles": len(labels),
                "clusters": clusters_list[:50],
                "pca_scatter": self.pca_coords_kmeans[:300]
            }
        else:
            labels = self.kmeans_labels
            counts = Counter(labels)
            clusters_list = [
                {"cluster_id": int(cid), "size": int(size)}
                for cid, size in sorted(counts.items())
            ]
            return {
                "algorithm": "kmeans",
                "total_clusters": len(counts),
                "noise_points": 0,
                "total_articles": len(labels),
                "clusters": clusters_list[:50],
                "pca_scatter": self.pca_coords_kmeans[:300]
            }
