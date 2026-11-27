import React, { useState } from 'react';
import { FileText, ChevronDown, ChevronUp, Layers, Tag } from 'lucide-react';
import type { RetrievedArticle } from '../types/api';

interface RetrievedArticlesProps {
  articles: RetrievedArticle[];
}

export const RetrievedArticles: React.FC<RetrievedArticlesProps> = ({ articles }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const sortedArticles = [...articles].sort((a, b) => b.similarity - a.similarity);

  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-sky-600" />
          <h2 className="text-base font-bold text-slate-900">
            Retrieved Candidate Articles (Deduplicated)
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          {sortedArticles.length} unique articles ranked by cosine similarity
        </span>
      </div>

      <div className="space-y-3">
        {sortedArticles.map((article, idx) => {
          const isExpanded = expandedIndex === idx;
          return (
            <div
              key={article.dataset_index}
              className="studio-panel rounded-xl p-4 hover:border-slate-300 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center space-x-2.5">
                  <span className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200">
                    #{idx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    Article ID {article.dataset_index}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-medium">
                    <Layers className="w-3 h-3 mr-1" />
                    Cluster {article.cluster_id}
                  </span>
                  {article.detected_topic && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-medium">
                      <Tag className="w-3 h-3 mr-1" />
                      {article.detected_topic}
                    </span>
                  )}
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold border border-emerald-200 text-[11px]">
                    Sim: {article.similarity.toFixed(4)}
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                <p>
                  {isExpanded ? article.article : `${article.article.slice(0, 300)}...`}
                </p>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                  className="inline-flex items-center text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-4 h-4 mr-1" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-1" />
                      View Full Article
                    </>
                  )}
                </button>
                <span className="text-[11px] text-slate-400">{article.article.length} chars</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
