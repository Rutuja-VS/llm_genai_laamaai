import React from 'react';
import { BarChart3, Info } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { QueryResponse } from '../types/api';

interface EvaluationCardsProps {
  data: QueryResponse;
}

export const EvaluationCards: React.FC<EvaluationCardsProps> = ({ data }) => {
  const m = data.metrics;

  const rougeData = [
    {
      metric: 'ROUGE-1',
      Precision: m.rouge1.precision,
      Recall: m.rouge1.recall,
      F1: m.rouge1.f1,
    },
    {
      metric: 'ROUGE-2',
      Precision: m.rouge2.precision,
      Recall: m.rouge2.recall,
      F1: m.rouge2.f1,
    },
    {
      metric: 'ROUGE-L',
      Precision: m.rougeL.precision,
      Recall: m.rougeL.recall,
      F1: m.rougeL.f1,
    },
  ];

  const overallMetricData = [
    { name: 'Weighted ROUGE', score: m.weighted_rouge },
    { name: 'Cosine Sim', score: m.cosine_similarity },
    { name: 'Token Prec', score: m.precision },
    { name: 'Token Rec', score: m.recall },
    { name: 'Token F1', score: m.f1 },
  ];

  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Strict Evaluation Metrics (ROUGE, Cosine Similarity & RMS Error)
          </h2>
        </div>
        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
          Weighted ROUGE: {m.weighted_rouge.toFixed(4)}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">ROUGE-1 F1</span>
          <div className="text-lg font-bold text-indigo-700 font-mono mt-0.5">
            {m.rouge1.f1.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">ROUGE-2 F1</span>
          <div className="text-lg font-bold text-violet-700 font-mono mt-0.5">
            {m.rouge2.f1.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">ROUGE-L F1</span>
          <div className="text-lg font-bold text-sky-700 font-mono mt-0.5">
            {m.rougeL.f1.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">Cosine Sim</span>
          <div className="text-lg font-bold text-emerald-700 font-mono mt-0.5">
            {m.cosine_similarity.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">RMS Error</span>
          <div className="text-lg font-bold text-amber-700 font-mono mt-0.5">
            {m.rms_error.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">Precision</span>
          <div className="text-lg font-bold text-slate-800 font-mono mt-0.5">
            {m.precision.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">Recall</span>
          <div className="text-lg font-bold text-slate-800 font-mono mt-0.5">
            {m.recall.toFixed(4)}
          </div>
        </div>
        <div className="studio-panel rounded-xl p-3">
          <span className="text-[11px] text-slate-500 font-medium block">Token F1</span>
          <div className="text-lg font-bold text-slate-800 font-mono mt-0.5">
            {m.f1.toFixed(4)}
          </div>
        </div>
      </div>

      {/* Clear Light Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="studio-panel rounded-xl p-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            ROUGE Precision / Recall / F1 Breakdown
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rougeData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="metric" stroke="#475569" fontSize={11} />
                <YAxis
                  stroke="#475569"
                  fontSize={11}
                  domain={[0, 1]}
                  label={{ value: 'Score', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#0f172a',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Precision" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recall" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-panel rounded-xl p-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            Semantic Alignment & Token Overlap Metrics
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overallMetricData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#475569" fontSize={11} />
                <YAxis
                  stroke="#475569"
                  fontSize={11}
                  domain={[0, 1]}
                  label={{ value: 'Score', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#0f172a',
                  }}
                />
                <Bar dataKey="score" name="Score" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <p>
          <strong>Evaluation Protocol:</strong> ROUGE-1/2/L use stemmed n-gram & LCS overlap against deduplicated CNN/DailyMail highlights. Cosine Similarity & RMS Error are computed over normalized 384-D `all-MiniLM-L6-v2` embeddings (higher Cosine Sim and lower RMS Error indicate stronger semantic fidelity).
        </p>
      </div>
    </section>
  );
};
