import React, { useState, useEffect } from 'react';
import { BarChart3, Layers, FileImage, Image as ImageIcon, Zap, Info, X } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type {
  FullComparisonResponse,
  LdaNormalResponse,
  SummaryBasedLdaResponse,
} from '../types/api';
import {
  getFullComparison,
  getLdaNormalData,
  getSummaryBasedLdaData,
} from '../services/api';

export const AlgorithmComparison: React.FC = () => {
  const [fullComparison, setFullComparison] = useState<FullComparisonResponse | null>(null);
  const [ldaNormal, setLdaNormal] = useState<LdaNormalResponse | null>(null);
  const [summaryLda, setSummaryLda] = useState<SummaryBasedLdaResponse | null>(null);
  const [activeTab, setActiveTab] = useState<
    'six_models' | 'lda_vs_summary_lda' | 'normal_vs_hybrid' | 'visual_gallery'
  >('six_models');
  const [pairTab, setPairTab] = useState<'lda' | 'kmeans' | 'dbscan'>('lda');
  const [zoomImage, setZoomImage] = useState<{ title: string; url: string } | null>(null);

  useEffect(() => {
    const loadBenchmarks = async () => {
      try {
        const [fullRes, ldaRes, sumLdaRes] = await Promise.all([
          getFullComparison(),
          getLdaNormalData(),
          getSummaryBasedLdaData(),
        ]);
        setFullComparison(fullRes);
        setLdaNormal(ldaRes);
        setSummaryLda(sumLdaRes);
      } catch (err) {
        console.warn('Benchmark load note:', err);
      }
    };
    loadBenchmarks();
  }, []);

  const chartData = fullComparison?.models_list
    ? fullComparison.models_list.map((m) => ({
        algorithm: m.model,
        'ROUGE-1 F1': m.rouge1_f1,
        'ROUGE-2 F1': m.rouge2_f1,
        'ROUGE-L F1': m.rougeL_f1,
        'Weighted ROUGE': m.weighted_rouge,
        'Cosine Sim': m.cosine_similarity,
        'RMS Error': m.rms_error,
      }))
    : [];

  return (
    <div className="studio-card rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Empirical 6-Model Benchmarks & Visual Evaluation Results
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Normal vs. Hybrid comparative metrics across LDA, K-Means, and DBSCAN plus all 30 evaluation plots
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {[
            { id: 'six_models', label: '6-Model Matrix', icon: BarChart3 },
            { id: 'lda_vs_summary_lda', label: 'Normal vs Summary LDA', icon: Zap },
            { id: 'normal_vs_hybrid', label: 'Pairwise Breakdowns', icon: Layers },
            { id: 'visual_gallery', label: '30 Visual Plots', icon: ImageIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 mr-1.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: 6-Model Benchmark Matrix */}
      {activeTab === 'six_models' && (
        <div className="space-y-6">
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p>
              Empirical benchmark comparing <strong>Normal LDA (N-LDA)</strong>,{' '}
              <strong>Hybrid LDA (H-LDA)</strong>, <strong>Normal K-Means</strong>,{' '}
              <strong>Hybrid K-Means</strong>, <strong>Normal DBSCAN</strong>, and{' '}
              <strong>Hybrid DBSCAN</strong>. Hybrid Summary-Based LDA achieves peak ROUGE-1 F1 (0.7493), Cosine Similarity (0.9195), and lowest RMS Error (0.0200).
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-3">R1 Prec</th>
                  <th className="py-3 px-3">R1 Rec</th>
                  <th className="py-3 px-3">ROUGE-1 F1</th>
                  <th className="py-3 px-3">ROUGE-2 F1</th>
                  <th className="py-3 px-3">ROUGE-L F1</th>
                  <th className="py-3 px-3">Weighted</th>
                  <th className="py-3 px-3">Cosine Sim</th>
                  <th className="py-3 px-3">RMS Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fullComparison?.models_list ? (
                  fullComparison.models_list.map((row, idx) => (
                    <tr
                      key={idx}
                      className={row.model === 'H-LDA' ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900">{row.model}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{row.rouge1_precision.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{row.rouge1_recall.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono font-bold text-indigo-700">{row.rouge1_f1.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono text-sky-700">{row.rouge2_f1.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono text-violet-700">{row.rougeL_f1.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono font-semibold text-slate-800">{row.weighted_rouge.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-700">{row.cosine_similarity.toFixed(4)}</td>
                      <td className="py-3 px-3 font-mono text-amber-700">{row.rms_error.toFixed(4)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-slate-400">
                      Loading benchmark table...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="studio-panel rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                6-Model ROUGE & Cosine Similarity Comparison
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="algorithm" stroke="#475569" fontSize={11} />
                    <YAxis stroke="#475569" fontSize={11} domain={[0, 1]} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="ROUGE-1 F1" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ROUGE-L F1" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Weighted ROUGE" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Cosine Sim" fill="#059669" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="studio-panel rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                RMS Error Trend Across 6 Models (Lower is Better)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="algorithm" stroke="#475569" fontSize={11} />
                    <YAxis stroke="#475569" fontSize={11} domain={[0, 0.05]} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="RMS Error" stroke="#d97706" strokeWidth={2.5} dot={{ r: 5, fill: '#d97706' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Normal LDA vs Summary-Based LDA */}
      {activeTab === 'lda_vs_summary_lda' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="studio-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileImage className="w-4 h-4 text-violet-600" />
                Normal LDA Pipeline
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-violet-50 text-violet-700 border border-violet-200">
                Standard LDA
              </span>
            </div>
            {ldaNormal && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Evaluation Metrics', src: ldaNormal.metrics_image },
                  { label: 'Topic Probability', src: ldaNormal.topic_prob_image },
                  { label: 'Topic WordCloud', src: ldaNormal.topic_wordcloud_image },
                  { label: 'Summary WordCloud', src: ldaNormal.summary_wordcloud_image },
                ].map((img, i) => (
                  <div
                    key={i}
                    onClick={() => setZoomImage({ title: img.label, url: img.src })}
                    className="bg-white p-2 rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-400"
                  >
                    <span className="text-[11px] font-semibold text-slate-700 block mb-1">{img.label}</span>
                    <img src={img.src} alt={img.label} className="rounded w-full h-32 object-contain bg-white" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="studio-panel rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-600" />
                Summary-Based Hybrid LDA Pipeline
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Enhanced Hybrid
              </span>
            </div>
            {summaryLda && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'LLaMA Metrics', src: summaryLda.llama.metrics_image },
                  { label: 'LLaMA WordCloud', src: summaryLda.llama.summary_wordcloud_image },
                  { label: 'GenAI ROUGE-1', src: summaryLda.genai.rouge1_image },
                  { label: 'GenAI ROUGE-2', src: summaryLda.genai.rouge2_image },
                ].map((img, i) => (
                  <div
                    key={i}
                    onClick={() => setZoomImage({ title: img.label, url: img.src })}
                    className="bg-white p-2 rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-400"
                  >
                    <span className="text-[11px] font-semibold text-slate-700 block mb-1">{img.label}</span>
                    <img src={img.src} alt={img.label} className="rounded w-full h-32 object-contain bg-white" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Normal vs Hybrid Pairwise Breakdowns */}
      {activeTab === 'normal_vs_hybrid' && (
        <div className="space-y-5">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
            {[
              { id: 'lda', label: 'LDA: Normal vs Hybrid' },
              { id: 'kmeans', label: 'K-Means: Normal vs Hybrid' },
              { id: 'dbscan', label: 'DBSCAN: Normal vs Hybrid' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setPairTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  pairTab === t.id
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {fullComparison && (
            <div className="space-y-5">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                    <tr>
                      {((pairTab === 'lda'
                        ? fullComparison.normal_vs_hybrid_lda
                        : pairTab === 'kmeans'
                        ? fullComparison.normal_vs_hybrid_kmeans
                        : fullComparison.normal_vs_hybrid_dbscan)[0] || []).map((h, i) => (
                        <th key={i} className="py-3 px-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {((pairTab === 'lda'
                      ? fullComparison.normal_vs_hybrid_lda
                      : pairTab === 'kmeans'
                      ? fullComparison.normal_vs_hybrid_kmeans
                      : fullComparison.normal_vs_hybrid_dbscan).slice(1) || []).map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{row[0]}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-700">{Number(row[1]).toFixed(4)}</td>
                        <td className="py-2.5 px-4 font-mono font-bold text-emerald-700">{Number(row[2]).toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(pairTab === 'lda'
                  ? fullComparison.visual_charts.normal_vs_hybrid_lda
                  : pairTab === 'kmeans'
                  ? fullComparison.visual_charts.normal_vs_hybrid_kmeans
                  : fullComparison.visual_charts.normal_vs_hybrid_dbscan
                ).map((chart, i) => (
                  <div
                    key={i}
                    onClick={() => setZoomImage({ title: chart.title, url: chart.image_url })}
                    className="studio-panel p-3 rounded-xl space-y-2 cursor-pointer hover:border-indigo-400"
                  >
                    <span className="text-xs font-semibold text-slate-800 block truncate">{chart.title}</span>
                    <img src={chart.image_url} alt={chart.title} className="rounded-lg border border-slate-200 w-full h-44 object-contain bg-white" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: All 30 Visual Plots */}
      {activeTab === 'visual_gallery' && fullComparison && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: '6-Model Plot', items: fullComparison.visual_charts.six_models },
            { label: 'Hybrid Models', items: fullComparison.visual_charts.hybrid_models },
            { label: 'LDA Pairwise', items: fullComparison.visual_charts.normal_vs_hybrid_lda },
            { label: 'K-Means Pairwise', items: fullComparison.visual_charts.normal_vs_hybrid_kmeans },
            { label: 'DBSCAN Pairwise', items: fullComparison.visual_charts.normal_vs_hybrid_dbscan },
          ].flatMap((group) =>
            group.items.map((chart, i) => (
              <div
                key={`${group.label}-${i}`}
                onClick={() => setZoomImage({ title: chart.title, url: chart.image_url })}
                className="studio-panel p-3 rounded-xl space-y-2 cursor-pointer hover:border-indigo-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 truncate">{chart.title}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 shrink-0">
                    {group.label}
                  </span>
                </div>
                <img src={chart.image_url} alt={chart.title} className="rounded-lg border border-slate-200 w-full h-44 object-contain bg-white" />
              </div>
            ))
          )}
        </div>
      )}

      {/* Image Lightbox Modal */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-sm font-bold text-slate-900">{zoomImage.title}</h4>
              <button
                onClick={() => setZoomImage(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={zoomImage.url} alt={zoomImage.title} className="w-full max-h-[75vh] object-contain rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AlgorithmComparison;
