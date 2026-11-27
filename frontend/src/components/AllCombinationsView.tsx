import React, { useState } from 'react';
import { GitCompare, Loader2, Play, Info, CheckCircle2, FileText } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { ComparisonResponse, ComparisonRow } from '../types/api';

interface AllCombinationsViewProps {
  comparisonData: ComparisonResponse | null;
  currentQuery: string;
  isLoading: boolean;
  onRunComparison: (query: string) => void;
}

export const AllCombinationsView: React.FC<AllCombinationsViewProps> = ({
  comparisonData,
  currentQuery,
  isLoading,
  onRunComparison,
}) => {
  const [selectedAlg, setSelectedAlg] = useState<string>('summary_based_lda');

  const rows: ComparisonRow[] = comparisonData?.comparison || [];

  const curveData = rows.map((r) => ({
    name: r.algorithm.replace('Hybrid ', 'H-').replace('Normal ', 'N-'),
    'ROUGE-1 F1': r.rouge1,
    'ROUGE-2 F1': r.rouge2,
    'ROUGE-L F1': r.rougeL,
    'Weighted ROUGE': r.weighted_rouge ?? Number(((r.rouge1 + r.rouge2 + r.rougeL) / 3).toFixed(4)),
    'Cosine Sim': r.cosine_similarity,
    'RMS Error (x10)': Number((r.rms_error * 10).toFixed(4)),
    Latency: r.execution_time_ms,
  }));

  const selectedRow =
    rows.find((r) => (r.id || r.algorithm) === selectedAlg) || rows[0] || null;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="studio-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              All 8 Pipeline Combinations — Live Comparison Matrix
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Active Query: <strong className="text-slate-800">"{comparisonData?.query || currentQuery}"</strong> — Runs every Normal & Hybrid combination side-by-side under strict evaluation protocols.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRunComparison(currentQuery)}
          disabled={isLoading}
          className="inline-flex items-center px-4 py-2.5 text-xs font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 cursor-pointer shadow-sm shrink-0"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              Running All 8 Pipelines...
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 mr-1.5" />
              Run All 8 Combinations on Current Query
            </>
          )}
        </button>
      </section>

      {!comparisonData ? (
        <div className="studio-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            Click <strong>"Run All 8 Combinations on Current Query"</strong> to execute and compare Normal K-Means, Normal DBSCAN, Normal LDA, K-Means + LDA, DBSCAN + LDA, Hybrid (Summary-Based) LDA, K-Means + DBSCAN Ensemble, and Agglomerative Hierarchical live.
          </p>
        </div>
      ) : (
        <>
          {comparisonData.insights && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-xs text-indigo-900 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block mb-0.5">Automated Studio Insight</span>
                <p>{comparisonData.insights}</p>
              </div>
            </div>
          )}

          {/* Comparative Curves */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="studio-card rounded-2xl p-5">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                ROUGE-1 / ROUGE-2 / ROUGE-L & Weighted ROUGE Curves Across All 8 Pipelines
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={curveData} margin={{ top: 10, right: 16, left: 0, bottom: 36 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#475569" fontSize={10} angle={-18} textAnchor="end" interval={0} />
                    <YAxis stroke="#475569" fontSize={11} domain={[0, 1]} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Line type="monotone" dataKey="ROUGE-1 F1" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="ROUGE-2 F1" stroke="#0284c7" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="ROUGE-L F1" stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Weighted ROUGE" stroke="#059669" strokeWidth={2.5} strokeDasharray="4 2" dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="studio-card rounded-2xl p-5">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Semantic Cosine Similarity vs. Scaled RMS Error (x10)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={curveData} margin={{ top: 10, right: 16, left: 0, bottom: 36 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#475569" fontSize={10} angle={-18} textAnchor="end" interval={0} />
                    <YAxis stroke="#475569" fontSize={11} domain={[0, 1]} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Bar dataKey="Cosine Sim" fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="RMS Error (x10)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* All 8 Combinations Matrix Table */}
          <div className="studio-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Complete Comparison Table (Click any row to inspect Generated vs. Reference Summary)
              </h3>
              <span className="text-[11px] text-slate-500">{rows.length} Combinations</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Combination</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Topic</th>
                    <th className="py-3 px-3">Avg Sim</th>
                    <th className="py-3 px-3">ROUGE-1</th>
                    <th className="py-3 px-3">ROUGE-2</th>
                    <th className="py-3 px-3">ROUGE-L</th>
                    <th className="py-3 px-3">Cosine Sim</th>
                    <th className="py-3 px-3">RMS Error</th>
                    <th className="py-3 px-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => {
                    const key = row.id || row.algorithm;
                    const active = (selectedRow?.id || selectedRow?.algorithm) === key;
                    return (
                      <tr
                        key={key}
                        onClick={() => setSelectedAlg(key)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-1.5">
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                          {row.algorithm}
                        </td>
                        <td className="py-3 px-3 text-slate-600">{row.type}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                            {row.detected_topic || 'News'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700">{row.average_similarity.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono font-bold text-indigo-700">{row.rouge1.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono text-sky-700">{row.rouge2.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono text-violet-700">{row.rougeL.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-700">{row.cosine_similarity.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono text-amber-700">{row.rms_error.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono text-slate-500">{row.execution_time_ms} ms</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Combination Summary Inspector */}
          {selectedRow && (
            <div className="studio-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Summary Comparison: {selectedRow.algorithm}
                  </h3>
                </div>
                <span className="text-xs text-slate-500">
                  Summarizer: <strong className="text-slate-800">{selectedRow.summarizer_model || 'Auto'}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="studio-panel rounded-xl p-4 border-l-4 border-l-indigo-600">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 block mb-2">
                    Generated Summary
                  </span>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {selectedRow.generated_summary || 'Run comparison to view summary.'}
                  </p>
                </div>
                <div className="studio-panel rounded-xl p-4 border-l-4 border-l-emerald-600">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block mb-2">
                    Reference Summary (Ground-Truth Highlights)
                  </span>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {selectedRow.reference_summary || 'Run comparison to view reference summary.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
