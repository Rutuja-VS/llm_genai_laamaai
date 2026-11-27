import React from 'react';
import { Tag, Layers, FileText, Target, Activity, Clock, ArrowRight } from 'lucide-react';
import type { QueryResponse } from '../types/api';

interface QueryAnalysisProps {
  data: QueryResponse;
}

export const QueryAnalysis: React.FC<QueryAnalysisProps> = ({ data }) => {
  return (
    <div className="space-y-4">
      {/* Studio Run Summary Bar */}
      <div className="studio-card rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {data.algorithm_name}
            </span>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700">
              {data.algorithm_type}
            </span>
            <span className="text-xs text-slate-500 flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
              {data.execution_time_ms} ms
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900">Query: "{data.query}"</h2>
          {data.algorithm_flow && data.algorithm_flow.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {data.algorithm_flow.map((step, i) => (
                <React.Fragment key={i}>
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
                    {step}
                  </span>
                  {i < data.algorithm_flow!.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="studio-card rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Detected Topic</span>
            <Tag className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-lg font-bold text-slate-900">{data.detected_topic}</div>
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
            {data.dominant_keywords?.slice(0, 4).join(', ')}
          </p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Top Cluster</span>
            <Layers className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-lg font-bold text-slate-900">Cluster {data.top_cluster_id}</div>
          <p className="text-[11px] text-slate-500 mt-0.5">{data.algorithm_type}</p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Cluster Sim</span>
            <Target className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg font-bold text-emerald-700 font-mono">
            {data.top_cluster_similarity.toFixed(4)}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Cosine to centroid</p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Articles Found</span>
            <FileText className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-lg font-bold text-slate-900">
            {data.retrieved_articles_count} Unique
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Deduplicated CNN/DM</p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Article Sim</span>
            <Activity className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-lg font-bold text-amber-700 font-mono">
            {data.average_similarity.toFixed(4)}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Mean cosine score</p>
        </div>
      </div>
    </div>
  );
};
