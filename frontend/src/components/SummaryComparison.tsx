import React, { useState } from 'react';
import { FileText, Copy, Check, Cpu, FileCheck, ChevronDown, ChevronUp } from 'lucide-react';
import type { QueryResponse } from '../types/api';

interface SummaryComparisonProps {
  data: QueryResponse;
}

export const SummaryComparison: React.FC<SummaryComparisonProps> = ({ data }) => {
  const [copied, setCopied] = useState(false);
  const [showHighlights, setShowHighlights] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(data.generated_summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getWordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

  const genWordCount = getWordCount(data.generated_summary);
  const refWordCount = getWordCount(data.reference_summary);

  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Generated Summary vs. Reference Summary
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium border border-slate-200">
            Pipeline: <strong>{data.algorithm_name}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-medium border border-indigo-200">
            Engine: <strong>{data.summarizer_model}</strong>
          </span>
        </div>
      </div>

      {/* Side-by-Side Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Generated Summary */}
        <div className="studio-panel rounded-xl p-4 flex flex-col justify-between border-l-4 border-l-indigo-600">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Generated Summary</h3>
              </div>
              <button
                onClick={handleCopy}
                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 mr-1" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {data.generated_summary}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Words: <strong className="text-slate-800">{genWordCount}</strong>
            </span>
            <span>
              Characters: <strong className="text-slate-800">{data.generated_summary.length}</strong>
            </span>
          </div>
        </div>

        {/* Reference Summary */}
        <div className="studio-panel rounded-xl p-4 flex flex-col justify-between border-l-4 border-l-emerald-600">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Reference Summary</h3>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                Deduplicated CNN/DM Highlights
              </span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {data.reference_summary}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Words: <strong className="text-slate-800">{refWordCount}</strong>
            </span>
            <span>
              Characters: <strong className="text-slate-800">{data.reference_summary.length}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Per-article Reference Highlights Breakdown */}
      {data.reference_highlights && data.reference_highlights.length > 0 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowHighlights(!showHighlights)}
            className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            {showHighlights ? (
              <>
                <ChevronUp className="w-4 h-4 mr-1" />
                Hide Per-Article Ground-Truth Highlights ({data.reference_highlights.length})
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 mr-1" />
                Inspect Per-Article Ground-Truth Highlights ({data.reference_highlights.length})
              </>
            )}
          </button>

          {showHighlights && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.reference_highlights.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span>
                      Article #{item.dataset_index} • Cluster {item.cluster_id}
                    </span>
                    <span className="font-mono text-emerald-700">
                      Sim: {item.similarity.toFixed(4)}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{item.reference}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
