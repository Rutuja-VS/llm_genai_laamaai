import React, { useState, useEffect, useCallback } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Header } from './components/Header';
import { QueryInput } from './components/QueryInput';
import { QueryAnalysis } from './components/QueryAnalysis';
import { ClusterAnalysis } from './components/ClusterAnalysis';
import { RetrievedArticles } from './components/RetrievedArticles';
import { TopicAnalysis } from './components/TopicAnalysis';
import { SummaryComparison } from './components/SummaryComparison';
import { EvaluationCards } from './components/EvaluationCards';
import { VisualAnalysis } from './components/VisualAnalysis';
import { AlgorithmComparison } from './components/AlgorithmComparison';
import { AllCombinationsView } from './components/AllCombinationsView';
import { Prompts25Benchmark } from './components/Prompts25Benchmark';
import { AlgorithmFlows } from './components/AlgorithmFlows';
import { DetailedAnalysis } from './components/DetailedAnalysis';

import {
  submitQuery,
  runComparison,
  getHealth,
  getClusterStats,
  get25EvaluationPrompts,
  getAlgorithmsCatalog,
} from './services/api';
import type {
  AlgorithmId,
  QueryResponse,
  ComparisonResponse,
  PCAScatterPoint,
  Prompts25Response,
  AlgorithmCatalogResponse,
} from './types/api';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('studio');
  const [pipelineReady, setPipelineReady] = useState<boolean>(false);
  const [datasetArticles, setDatasetArticles] = useState<number>(1500);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isComparingAll, setIsComparingAll] = useState<boolean>(false);
  const [progressStep, setProgressStep] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const [queryData, setQueryData] = useState<QueryResponse | null>(null);
  const [comparisonData, setComparisonData] = useState<ComparisonResponse | null>(null);
  const [pcaScatter, setPcaScatter] = useState<PCAScatterPoint[]>([]);
  const [prompts25, setPrompts25] = useState<Prompts25Response | null>(null);
  const [catalog, setCatalog] = useState<AlgorithmCatalogResponse | null>(null);

  const handleAnalyze = useCallback(
    async (
      queryStr: string,
      algorithm: AlgorithmId,
      topK: number,
      model: string = 'Auto'
    ) => {
      setIsLoading(true);
      setError(null);
      setProgressStep('Embedding query into 384-D vector space...');

      const timers = [
        setTimeout(() => setProgressStep('Routing & deduplicating candidate articles...'), 350),
        setTimeout(() => setProgressStep('Running LDA topic discovery & TextRank...'), 750),
        setTimeout(() => setProgressStep('Generating summary & computing ROUGE / Cosine / RMS...'), 1200),
      ];

      try {
        const data = await submitQuery(queryStr, algorithm, topK, model);
        setQueryData(data);
        setPipelineReady(true);
      } catch (err: any) {
        console.error('Error submitting query:', err);
        setError(err.response?.data?.detail || err.message || 'Failed to process query pipeline.');
      } finally {
        timers.forEach(clearTimeout);
        setIsLoading(false);
        setProgressStep('');
      }
    },
    []
  );

  const handleCompareAll = useCallback(
    async (queryStr: string, topK: number = 5, model: string = 'Auto') => {
      setIsComparingAll(true);
      setError(null);
      setActiveTab('combinations');
      try {
        const res = await runComparison(queryStr, topK, model);
        setComparisonData(res);
        if (res.results?.summary_based_lda) {
          setQueryData(res.results.summary_based_lda);
        }
      } catch (err: any) {
        console.error('Error running 8-combination comparison:', err);
        setError(err.response?.data?.detail || err.message || 'Failed to compare combinations.');
      } finally {
        setIsComparingAll(false);
      }
    },
    []
  );

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [health, p25, cat] = await Promise.all([
          getHealth(),
          get25EvaluationPrompts(),
          getAlgorithmsCatalog(),
        ]);
        setPipelineReady(health.pipeline_ready);
        setDatasetArticles(health.dataset_articles || 1500);
        setPrompts25(p25);
        setCatalog(cat);
      } catch (e) {
        console.warn('Bootstrap note:', e);
      }
    };
    bootstrap();

    const timer = setTimeout(() => {
      handleAnalyze('climate change and renewable energy', 'summary_based_lda', 5, 'Auto');
    }, 0);
    return () => clearTimeout(timer);
  }, [handleAnalyze]);

  const currentAlgorithm = queryData?.algorithm;

  useEffect(() => {
    if (currentAlgorithm) {
      const clusterAlg =
        currentAlgorithm === 'dbscan' || currentAlgorithm === 'dbscan_lda'
          ? 'dbscan'
          : currentAlgorithm === 'hybrid'
            ? 'hybrid'
            : currentAlgorithm === 'agglomerative'
              ? 'agglomerative'
              : 'kmeans';
      getClusterStats(clusterAlg)
        .then((stats) => {
          if (stats?.pca_scatter) {
            setPcaScatter(stats.pca_scatter);
          }
        })
        .catch((err) => console.warn('PCA fetch note:', err));
    }
  }, [currentAlgorithm, activeTab]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pipelineReady={pipelineReady}
        datasetArticles={datasetArticles}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <QueryInput
          onAnalyze={handleAnalyze}
          onCompareAll={handleCompareAll}
          isLoading={isLoading}
          isComparingAll={isComparingAll}
          progressStep={progressStep}
          prompts25={prompts25?.prompts || []}
          currentQuery={queryData?.query || 'climate change and renewable energy'}
          currentAlgorithm={queryData?.algorithm || 'summary_based_lda'}
        />

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => handleAnalyze('climate change and renewable energy', 'summary_based_lda', 5, 'Auto')}
              className="px-3 py-1 rounded-lg bg-red-100 text-red-800 hover:bg-red-200 font-semibold flex items-center cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              Retry
            </button>
          </div>
        )}

        {/* STUDIO TAB: Generated & Reference Summary + Evaluation + Curves + Articles */}
        {activeTab === 'studio' && queryData && (
          <div className="space-y-6">
            <QueryAnalysis data={queryData} />
            <SummaryComparison data={queryData} />
            <EvaluationCards data={queryData} />
            <VisualAnalysis data={queryData} />
            <RetrievedArticles articles={queryData.retrieved_articles} />
            <DetailedAnalysis data={queryData} />
          </div>
        )}

        {/* ALL 8 COMBINATIONS LIVE COMPARISON TAB */}
        {activeTab === 'combinations' && (
          <AllCombinationsView
            comparisonData={comparisonData}
            currentQuery={queryData?.query || 'climate change and renewable energy'}
            isLoading={isComparingAll}
            onRunComparison={(q) => handleCompareAll(q, 5, 'Auto')}
          />
        )}

        {/* 25 PROMPTS BENCHMARK TAB */}
        {activeTab === 'prompts25' && (
          <Prompts25Benchmark
            data={prompts25}
            onRunInStudio={(q) => {
              setActiveTab('studio');
              handleAnalyze(q, queryData?.algorithm || 'summary_based_lda', 5, 'Auto');
            }}
            onCompareAll={(q) => handleCompareAll(q, 5, 'Auto')}
          />
        )}

        {/* 6-MODEL & STATIC VISUAL BENCHMARKS TAB */}
        {activeTab === 'benchmarks' && <AlgorithmComparison />}

        {/* CLUSTERS & TOPICS TAB */}
        {activeTab === 'clusters' && queryData && (
          <div className="space-y-6">
            <ClusterAnalysis data={queryData} pcaScatter={pcaScatter} />
            <TopicAnalysis data={queryData} />
          </div>
        )}

        {/* ALGORITHMS & PIPELINE FLOWS TAB */}
        {activeTab === 'flows' && <AlgorithmFlows catalog={catalog} />}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          News Summarization ML Studio • SentenceTransformers (all-MiniLM-L6-v2), Scikit-Learn Clustering, LDA, NetworkX TextRank & Multi-Metric Evaluation
        </div>
      </footer>
    </div>
  );
};

export default App;
