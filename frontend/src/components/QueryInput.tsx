import React, { useState } from 'react';
import {
  Search,
  Play,
  GitCompare,
  Loader2,
  SlidersHorizontal,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import type { AlgorithmId, Prompt25Item } from '../types/api';

interface QueryInputProps {
  onAnalyze: (query: string, algorithm: AlgorithmId, topK: number, model: string) => void;
  onCompareAll: (query: string, topK: number, model: string) => void;
  isLoading: boolean;
  isComparingAll: boolean;
  progressStep: string;
  prompts25: Prompt25Item[];
  currentQuery: string;
  currentAlgorithm: AlgorithmId;
}

const ALGORITHM_OPTIONS: Array<{
  id: AlgorithmId;
  name: string;
  badge: string;
  desc: string;
}> = [
  {
    id: 'summary_based_lda',
    name: 'Hybrid (Summary-Based) LDA',
    badge: '2-Stage LDA',
    desc: 'Stage 1 Normal LDA draft + Stage 2 summary-guided LDA topic refinement + TextRank.',
  },
  {
    id: 'kmeans',
    name: 'Normal K-Means',
    badge: 'Centroid',
    desc: 'K-Means centroid routing (k=20) followed by TextRank sentence extraction.',
  },
  {
    id: 'kmeans_lda',
    name: 'Hybrid K-Means + LDA',
    badge: 'Cluster + Topic',
    desc: 'K-Means centroid retrieval filtered by 5-topic LDA dominant-topic alignment.',
  },
  {
    id: 'dbscan',
    name: 'Normal DBSCAN',
    badge: 'Density',
    desc: 'Density-based clustering (eps=0.45) isolating dense clusters and filtering noise (-1).',
  },
  {
    id: 'dbscan_lda',
    name: 'Hybrid DBSCAN + LDA',
    badge: 'Density + Topic',
    desc: 'DBSCAN non-noise retrieval followed by 5-topic LDA filtering and TextRank.',
  },
  {
    id: 'normal_lda',
    name: 'Normal LDA',
    badge: 'Topic Model',
    desc: 'Direct semantic retrieval filtered via 5-topic LDA + TextRank PageRank.',
  },
  {
    id: 'hybrid',
    name: 'K-Means + DBSCAN Ensemble',
    badge: 'Ensemble',
    desc: 'Global K-Means centroid routing combined with DBSCAN local density scoring.',
  },
  {
    id: 'agglomerative',
    name: 'Agglomerative Hierarchical',
    badge: 'Hierarchical',
    desc: 'Bottom-up hierarchical cosine-linkage clustering with LDA + TextRank.',
  },
];

const OUTSIDE_SAMPLE_QUERIES = [
  'Donald Trump legal cases and political campaigns',
  'Artificial intelligence breakthroughs in healthcare diagnostics',
  'Electric vehicles battery technology and clean energy transition',
  'Global cybersecurity threats and cloud data breaches',
];

export const QueryInput: React.FC<QueryInputProps> = ({
  onAnalyze,
  onCompareAll,
  isLoading,
  isComparingAll,
  progressStep,
  prompts25,
  currentQuery,
  currentAlgorithm,
}) => {
  const [query, setQuery] = useState(currentQuery || 'climate change and renewable energy');
  const [algorithm, setAlgorithm] = useState<AlgorithmId>(currentAlgorithm || 'summary_based_lda');
  const [topK, setTopK] = useState<number>(5);
  const [model, setModel] = useState<string>('Auto');

  const busy = isLoading || isComparingAll;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && !busy) {
      onAnalyze(query.trim(), algorithm, topK, model);
    }
  };

  const handleSelectPrompt = (promptQuery: string) => {
    setQuery(promptQuery);
    if (!busy) {
      onAnalyze(promptQuery, algorithm, topK, model);
    }
  };

  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Top Controls Row: Outside Query Input + Action Buttons */}
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={busy}
              placeholder="Enter any outside query or pick one of the 25 evaluation prompts below..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy || !query.trim()}
              className="inline-flex items-center px-4 py-2.5 text-xs font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 mr-1.5" />
                  Run Selected Pipeline
                </>
              )}
            </button>

            <button
              type="button"
              disabled={busy || !query.trim()}
              onClick={() => query.trim() && onCompareAll(query.trim(), topK, model)}
              className="inline-flex items-center px-4 py-2.5 text-xs font-semibold rounded-xl text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isComparingAll ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Comparing 8 Models...
                </>
              ) : (
                <>
                  <GitCompare className="w-3.5 h-3.5 mr-1.5" />
                  Compare All 8 Combinations
                </>
              )}
            </button>
          </div>
        </div>

        {/* Prompt Picker + Parameters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1 items-center">
          {/* 25 Prompts Selector */}
          <div className="lg:col-span-6 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
            <label htmlFor="prompt25Select" className="text-xs font-semibold text-slate-700 shrink-0">
              25 Prompts Doc:
            </label>
            <select
              id="prompt25Select"
              value={prompts25.some((p) => p.query === query) ? query : ''}
              onChange={(e) => e.target.value && handleSelectPrompt(e.target.value)}
              disabled={busy}
              className="flex-1 text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="">-- Select from 25 Evaluation Prompts (25_evaluation_prompts.docx) --</option>
              {prompts25.map((p) => (
                <option key={p.prompt_id} value={p.query}>
                  #{p.prompt_id}: {p.query}
                </option>
              ))}
            </select>
          </div>

          {/* Top-K & Model */}
          <div className="lg:col-span-6 flex flex-wrap items-center lg:justify-end gap-3 text-xs">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span className="font-medium text-slate-600">Top-K:</span>
              {[3, 5, 10].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTopK(k)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    topK === k
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="font-medium text-slate-600">Summarizer:</span>
              {['Auto', 'LLaMA', 'GenAI'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    model === m
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* All 8 Pipeline Combinations Selector */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Pipeline Combination ({ALGORITHM_OPTIONS.length} Available)
            </span>
            <span className="text-[11px] text-slate-500">
              {ALGORITHM_OPTIONS.find((a) => a.id === algorithm)?.desc}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ALGORITHM_OPTIONS.map((opt) => {
              const selected = algorithm === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAlgorithm(opt.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-indigo-50/80 border-indigo-500 ring-1 ring-indigo-500'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-semibold truncate ${
                        selected ? 'text-indigo-900' : 'text-slate-800'
                      }`}
                    >
                      {opt.name}
                    </span>
                  </div>
                  <span
                    className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      selected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {opt.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Outside Query Quick Examples */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-500">Outside Queries:</span>
          {OUTSIDE_SAMPLE_QUERIES.map((sample, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSelectPrompt(sample)}
              disabled={busy}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 transition-colors cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {/* Progress Indicator */}
        {busy && (
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs text-indigo-800">
            <span className="flex items-center font-medium">
              <Loader2 className="w-4 h-4 mr-2 animate-spin text-indigo-600" />
              {isComparingAll
                ? 'Running all 8 pipeline combinations and computing ROUGE / Cosine / RMS metrics...'
                : progressStep || 'Executing ML pipeline...'}
            </span>
          </div>
        )}
      </form>
    </section>
  );
};
