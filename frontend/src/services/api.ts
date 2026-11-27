import axios from 'axios';
import type {
  AlgorithmId,
  QueryResponse,
  ComparisonResponse,
  ClusterStatsResponse,
  HealthResponse,
  FullComparisonResponse,
  LdaNormalResponse,
  SummaryBasedLdaResponse,
  Prompts25Response,
  AlgorithmCatalogResponse,
} from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getHealth = async (): Promise<HealthResponse> => {
  const res = await api.get<HealthResponse>('/api/health');
  return res.data;
};

export const submitQuery = async (
  query: string,
  algorithm: AlgorithmId = 'summary_based_lda',
  top_k: number = 5,
  model: string = 'Auto'
): Promise<QueryResponse> => {
  const res = await api.post<QueryResponse>('/api/query', { query, algorithm, top_k, model });
  return res.data;
};

export const generateAllSummaries = async (
  query: string,
  model: string = 'Auto',
  top_k: number = 5
): Promise<any> => {
  const res = await api.post('/api/generate', { query, model, top_k });
  return res.data;
};

export const getClusterStats = async (algorithm: string): Promise<ClusterStatsResponse> => {
  const res = await api.get<ClusterStatsResponse>(`/api/clusters/${algorithm}`);
  return res.data;
};

export const runComparison = async (
  query: string,
  top_k: number = 5,
  model: string = 'Auto'
): Promise<ComparisonResponse> => {
  const res = await api.post<ComparisonResponse>('/api/comparison/run', { query, top_k, model });
  return res.data;
};

export const getFullComparison = async (): Promise<FullComparisonResponse> => {
  const res = await api.get<FullComparisonResponse>('/api/comparison/full');
  return res.data;
};

export const getLdaNormalData = async (): Promise<LdaNormalResponse> => {
  const res = await api.get<LdaNormalResponse>('/api/lda/normal');
  return res.data;
};

export const getSummaryBasedLdaData = async (): Promise<SummaryBasedLdaResponse> => {
  const res = await api.get<SummaryBasedLdaResponse>('/api/lda/summary_based');
  return res.data;
};

export const get25EvaluationPrompts = async (): Promise<Prompts25Response> => {
  const res = await api.get<Prompts25Response>('/api/prompts/25');
  return res.data;
};

export const getAlgorithmsCatalog = async (): Promise<AlgorithmCatalogResponse> => {
  const res = await api.get<AlgorithmCatalogResponse>('/api/algorithms/catalog');
  return res.data;
};
