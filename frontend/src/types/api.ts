export type AlgorithmId =
  | 'kmeans'
  | 'dbscan'
  | 'normal_lda'
  | 'kmeans_lda'
  | 'dbscan_lda'
  | 'summary_based_lda'
  | 'hybrid'
  | 'agglomerative';

export interface RougeMetric {
  precision: number;
  recall: number;
  f1: number;
}

export interface EvaluationMetrics {
  rouge1: RougeMetric;
  rouge2: RougeMetric;
  rougeL: RougeMetric;
  weighted_rouge: number;
  cosine_similarity: number;
  rms_error: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface RetrievedArticle {
  dataset_index: number;
  cluster_id: number;
  dbscan_cluster?: number;
  similarity: number;
  article: string;
  reference: string;
  detected_topic?: string;
  is_noise?: boolean;
}

export interface ReferenceHighlight {
  dataset_index: number;
  cluster_id: number;
  similarity: number;
  reference: string;
}

export interface ClusterInfo {
  cluster_id: number;
  similarity: number;
  article_count: number;
  is_noise?: boolean;
  is_hybrid?: boolean;
}

export interface TopicDistributionItem {
  topic: string;
  probability: number;
  topic_number: number;
  keywords: string;
}

export interface ClusterSimilarityItem {
  cluster_id: string;
  similarity: number;
  article_count: number;
}

export interface ArticleSimilarityItem {
  article_label: string;
  similarity: number;
  cluster_id: string;
}

export interface TextRankScoreItem {
  sentence_index: number;
  sentence: string;
  score: number;
}

export interface VisualizationData {
  topic_distribution: TopicDistributionItem[];
  cluster_similarity: ClusterSimilarityItem[];
  article_similarity: ArticleSimilarityItem[];
  textrank_scores: TextRankScoreItem[];
  topic_keywords: string[];
}

export interface QueryResponse {
  query: string;
  algorithm: AlgorithmId;
  algorithm_name: string;
  algorithm_type: string;
  algorithm_flow?: string[];
  detected_topic: string;
  dominant_keywords: string[];
  top_cluster_id: number;
  top_cluster_similarity: number;
  retrieved_articles_count: number;
  average_similarity: number;
  execution_time_ms: number;
  top_clusters: ClusterInfo[];
  retrieved_articles: RetrievedArticle[];
  generated_summary: string;
  reference_summary: string;
  reference_highlights?: ReferenceHighlight[];
  summarizer_model: string;
  metrics: EvaluationMetrics;
  visualization_data: VisualizationData;
  detailed_analysis: string;
}

export interface ComparisonRow {
  id?: AlgorithmId;
  algorithm: string;
  type: string;
  clusters: number;
  noise_points: number;
  retrieved_articles: number;
  average_similarity: number;
  execution_time_ms: number;
  rouge1: number;
  rouge2: number;
  rougeL: number;
  weighted_rouge?: number;
  cosine_similarity: number;
  rms_error: number;
  precision: number;
  recall: number;
  f1: number;
  generated_summary?: string;
  reference_summary?: string;
  summarizer_model?: string;
  detected_topic?: string;
}

export interface ComparisonResponse {
  query: string;
  comparison: ComparisonRow[];
  insights: string;
  results?: Record<string, QueryResponse>;
  kmeans_result: QueryResponse;
  dbscan_result: QueryResponse;
  hybrid_result: QueryResponse;
}

export interface PCAScatterPoint {
  x: number;
  y: number;
  cluster_id: number;
  is_noise?: boolean;
  index: number;
}

export interface ClusterStatsResponse {
  algorithm: string;
  total_clusters: number;
  noise_points: number;
  total_articles: number;
  clusters: Array<{ cluster_id: number; size: number; is_noise?: boolean }>;
  pca_scatter: PCAScatterPoint[];
}

export interface HealthResponse {
  status: string;
  pipeline_ready: boolean;
  dataset_articles: number;
  embedding_model: string;
}

export interface ModelBenchmarkItem {
  model: string;
  rouge1_precision: number;
  rouge1_recall: number;
  rouge1_f1: number;
  rouge2_precision: number;
  rouge2_recall: number;
  rouge2_f1: number;
  rougeL_precision: number;
  rougeL_recall: number;
  rougeL_f1: number;
  weighted_rouge: number;
  cosine_similarity: number;
  rms_error: number;
}

export interface VisualChartItem {
  title: string;
  image_url: string;
}

export interface VisualChartsGroup {
  six_models: VisualChartItem[];
  hybrid_models: VisualChartItem[];
  normal_vs_hybrid_lda: VisualChartItem[];
  normal_vs_hybrid_kmeans: VisualChartItem[];
  normal_vs_hybrid_dbscan: VisualChartItem[];
}

export interface FullComparisonResponse {
  six_models_table: string[][];
  models_list: ModelBenchmarkItem[];
  hybrid_models_table: string[][];
  normal_vs_hybrid_lda: string[][];
  normal_vs_hybrid_kmeans: string[][];
  normal_vs_hybrid_dbscan: string[][];
  visual_charts: VisualChartsGroup;
}

export interface LdaNormalResponse {
  title: string;
  description: string;
  metrics_image: string;
  topic_prob_image: string;
  topic_wordcloud_image: string;
  summary_wordcloud_image: string;
}

export interface SummaryBasedLdaResponse {
  title: string;
  description: string;
  llama: {
    metrics_image: string;
    topic_prob_image: string;
    summary_wordcloud_image: string;
    topic_wordcloud_image: string;
    textrank_image: string;
    rouge_scores_image: string;
  };
  genai: {
    rouge1_image: string;
    rouge2_image: string;
    additional_metrics_image: string;
    summary_wordcloud_image: string;
    topic_wordcloud_image: string;
    textrank_image: string;
    topic_prob_image: string;
    rouge_scores_image: string;
  };
}

export interface Prompt25Item {
  prompt_id: number;
  query: string;
  reference_summary: string;
  lda_topics: string;
  detected_topic: number;
  generated_summary: string;
  rouge1_precision: number;
  rouge1_recall: number;
  rouge1_f1: number;
  rouge2_precision: number;
  rouge2_recall: number;
  rouge2_f1: number;
  rougeL_precision: number;
  rougeL_recall: number;
  rougeL_f1: number;
  weighted_rouge: number;
  cosine_similarity: number;
  rms_error: number;
}

export interface Prompts25Response {
  source_doc: string;
  total_prompts: number;
  averages: Record<string, number>;
  prompts: Prompt25Item[];
}

export interface AlgorithmCatalogItem {
  id: AlgorithmId;
  name: string;
  description: string;
  type: string;
  flow: string[];
}

export interface AlgorithmCatalogResponse {
  algorithms: AlgorithmCatalogItem[];
  hyperparameters: Record<string, string | number>;
  strict_protocols: Array<{ title: string; detail: string }>;
}
