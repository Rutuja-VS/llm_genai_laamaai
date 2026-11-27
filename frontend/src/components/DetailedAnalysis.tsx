import React from 'react';
import { Sparkles } from 'lucide-react';
import type { QueryResponse } from '../types/api';

interface DetailedAnalysisProps {
  data: QueryResponse;
}

export const DetailedAnalysis: React.FC<DetailedAnalysisProps> = ({ data }) => {
  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center space-x-2 pb-3 border-b border-slate-200">
        <Sparkles className="w-5 h-5 text-indigo-600" />
        <h2 className="text-base font-bold text-slate-900">Pipeline Execution Report</h2>
      </div>

      <div className="studio-panel rounded-xl p-4 text-xs text-slate-700 leading-relaxed space-y-3">
        <p className="text-slate-800">{data.detailed_analysis}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 text-[11px] text-slate-600">
          <div>
            <strong className="text-slate-900 block mb-1">Retrieval & Clustering Parameters:</strong>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Pipeline: <strong className="text-indigo-700">{data.algorithm_name}</strong></li>
              <li>Top Cluster ID: Cluster {data.top_cluster_id}</li>
              <li>Top Cluster Cosine Sim: {data.top_cluster_similarity.toFixed(4)}</li>
              <li>Retrieved Unique Articles: {data.retrieved_articles_count}</li>
            </ul>
          </div>
          <div>
            <strong className="text-slate-900 block mb-1">Evaluation & Summarization Performance:</strong>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Summarizer Engine: {data.summarizer_model}</li>
              <li>ROUGE-1 F1: {data.metrics.rouge1.f1.toFixed(4)}</li>
              <li>ROUGE-L F1: {data.metrics.rougeL.f1.toFixed(4)}</li>
              <li>Cosine Sim / RMS Error: {data.metrics.cosine_similarity.toFixed(4)} / {data.metrics.rms_error.toFixed(4)}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
