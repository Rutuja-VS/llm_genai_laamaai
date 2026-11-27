import React, { useState } from 'react';
import { ListChecks, Play, GitCompare, FileText, BookOpen, CheckCircle2 } from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';
import type { Prompts25Response, Prompt25Item } from '../types/api';

interface Prompts25BenchmarkProps {
  data: Prompts25Response | null;
  onRunInStudio: (query: string) => void;
  onCompareAll: (query: string) => void;
}

export const Prompts25Benchmark: React.FC<Prompts25BenchmarkProps> = ({
  data,
  onRunInStudio,
  onCompareAll,
}) => {
  const [selectedPromptId, setSelectedPromptId] = useState<number>(1);

  if (!data || !data.prompts.length) {
    return (
      <div className="studio-card rounded-2xl p-8 text-center text-sm text-slate-500">
        Loading 25 evaluation prompts from 25_evaluation_prompts.docx...
      </div>
    );
  }

  const selected: Prompt25Item =
    data.prompts.find((p) => p.prompt_id === selectedPromptId) || data.prompts[0];

  const chartData = data.prompts.map((p) => ({
    id: `P${p.prompt_id}`,
    query: p.query,
    'ROUGE-1 F1': p.rouge1_f1,
    'ROUGE-2 F1': p.rouge2_f1,
    'ROUGE-L F1': p.rougeL_f1,
    'Weighted ROUGE': p.weighted_rouge,
    'Cosine Sim': p.cosine_similarity,
    'RMS Error': p.rms_error,
  }));

  const avgR1 = data.averages['ROUGE-1 F1'] ?? 0.7374;
  const avgR2 = data.averages['ROUGE-2 F1'] ?? 0.4799;
  const avgRL = data.averages['ROUGE-L F1'] ?? 0.5208;
  const avgWeighted = data.averages['Weighted Rouge Score'] ?? 0.5794;
  const avgCos = data.averages['Cosine Similarity'] ?? 0.9169;
  const avgRms = data.averages['RMS Error'] ?? 0.0204;

  return (
    <div className="space-y-6">
      {/* Header & Aggregate KPIs */}
      <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                25 Evaluation Prompts Benchmark ({data.source_doc})
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete benchmark results across all 25 prompts from the Word specification, with Reference/Input Summaries, Generated Summaries, and per-prompt curves.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
            {data.total_prompts} Prompts Evaluated
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="studio-panel rounded-xl p-3">
            <span className="text-[11px] text-slate-500 font-medium">Avg ROUGE-1 F1</span>
            <div className="text-lg font-bold text-indigo-700 font-mono">{avgR1.toFixed(4)}</div>
          </div>
          <div className="studio-panel rounded-xl p-3">
            <span className="text-[11px] text-slate-500 font-medium">Avg ROUGE-2 F1</span>
            <div className="text-lg font-bold text-sky-700 font-mono">{avgR2.toFixed(4)}</div>
          </div>
          <div className="studio-panel rounded-xl p-3">
            <span className="text-[11px] text-slate-500 font-medium">Avg ROUGE-L F1</span>
            <div className="text-lg font-bold text-violet-700 font-mono">{avgRL.toFixed(4)}</div>
          </div>
          <div className="studio-panel rounded-xl p-3">
            <span className="text-[11px] text-slate-500 font-medium">Avg Weighted ROUGE</span>
            <div className="text-lg font-bold text-slate-900 font-mono">{avgWeighted.toFixed(4)}</div>
          </div>
          <div className="studio-panel rounded-xl p-3">
            <span className="text-[11px] text-slate-500 font-medium">Avg Cosine Sim</span>
            <div className="text-lg font-bold text-emerald-700 font-mono">{avgCos.toFixed(4)}</div>
          </div>
          <div className="studio-panel rounded-xl p-3">
            <span className="text-[11px] text-slate-500 font-medium">Avg RMS Error</span>
            <div className="text-lg font-bold text-amber-700 font-mono">{avgRms.toFixed(4)}</div>
          </div>
        </div>
      </section>

      {/* Across-25-Prompts Curves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="studio-card rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            ROUGE-1 / ROUGE-2 / ROUGE-L Curves Across Prompts 1–25
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="id" stroke="#475569" fontSize={10} />
                <YAxis stroke="#475569" fontSize={11} domain={[0, 1]} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine y={avgR1} stroke="#4f46e5" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="ROUGE-1 F1" stroke="#4f46e5" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="ROUGE-2 F1" stroke="#0284c7" strokeWidth={2} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="ROUGE-L F1" stroke="#7c3aed" strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            Semantic Cosine Similarity & RMS Error Across Prompts 1–25
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <defs>
                  <linearGradient id="cos25Grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="id" stroke="#475569" fontSize={10} />
                <YAxis yAxisId="left" stroke="#059669" fontSize={11} domain={[0.7, 1]} />
                <YAxis yAxisId="right" orientation="right" stroke="#d97706" fontSize={11} domain={[0, 0.05]} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine yAxisId="left" y={avgCos} stroke="#059669" strokeDasharray="3 3" />
                <Area yAxisId="left" type="monotone" dataKey="Cosine Sim" stroke="#059669" strokeWidth={2.2} fill="url(#cos25Grad)" />
                <Line yAxisId="right" type="monotone" dataKey="RMS Error" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Selected Prompt Inspector */}
      <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Prompt #{selected.prompt_id}: "{selected.query}"
              </h3>
              <p className="text-xs text-slate-500">
                Detected Topic #{selected.detected_topic} • ROUGE-1 F1: {selected.rouge1_f1.toFixed(4)} • Cosine Sim: {selected.cosine_similarity.toFixed(4)} • RMS Error: {selected.rms_error.toFixed(4)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRunInStudio(selected.query)}
              className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 mr-1.5" />
              Run Live in Studio
            </button>
            <button
              type="button"
              onClick={() => onCompareAll(selected.query)}
              className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5 mr-1.5" />
              Compare All 8 Combinations
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="studio-panel rounded-xl p-4 border-l-4 border-l-indigo-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5 mb-2">
              <FileText className="w-3.5 h-3.5" />
              Hybrid Summary-Based LDA Generated Summary
            </span>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {selected.generated_summary}
            </p>
          </div>
          <div className="studio-panel rounded-xl p-4 border-l-4 border-l-emerald-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5 mb-2">
              <FileText className="w-3.5 h-3.5" />
              Input / Reference Summary (Normal LDA Input)
            </span>
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
              {selected.reference_summary}
            </p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs text-slate-700">
          <strong className="text-slate-900 block mb-1">LDA Discovered Topics:</strong>
          <pre className="whitespace-pre-wrap font-sans text-xs text-slate-600">{selected.lda_topics}</pre>
        </div>
      </section>

      {/* All 25 Prompts Table */}
      <section className="studio-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            All 25 Prompts Matrix (Click any prompt to inspect its summaries)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-4">Evaluation Prompt</th>
                <th className="py-2.5 px-3">ROUGE-1 F1</th>
                <th className="py-2.5 px-3">ROUGE-2 F1</th>
                <th className="py-2.5 px-3">ROUGE-L F1</th>
                <th className="py-2.5 px-3">Weighted</th>
                <th className="py-2.5 px-3">Cosine Sim</th>
                <th className="py-2.5 px-3">RMS Error</th>
                <th className="py-2.5 px-3">Live Run</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.prompts.map((p) => {
                const isSelected = p.prompt_id === selected.prompt_id;
                return (
                  <tr
                    key={p.prompt_id}
                    onClick={() => setSelectedPromptId(p.prompt_id)}
                    className={`cursor-pointer ${
                      isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-600">#{p.prompt_id}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-1.5">
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                        {p.query}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{p.rouge1_f1.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono text-sky-700">{p.rouge2_f1.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono text-violet-700">{p.rougeL_f1.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-800">{p.weighted_rouge.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">{p.cosine_similarity.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono text-amber-700">{p.rms_error.toFixed(4)}</td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRunInStudio(p.query);
                        }}
                        className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold text-[11px] cursor-pointer"
                      >
                        Run
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
