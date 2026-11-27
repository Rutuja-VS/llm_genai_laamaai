import React from 'react';
import { Hash, Sparkles, Tag, PieChart } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { QueryResponse } from '../types/api';

interface TopicAnalysisProps {
  data: QueryResponse;
}

export const TopicAnalysis: React.FC<TopicAnalysisProps> = ({ data }) => {
  const topicChartData = data.visualization_data.topic_distribution.map((t) => ({
    name: `T${t.topic_number}: ${t.topic}`,
    probability: t.probability,
    keywords: t.keywords,
  }));

  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <Hash className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">LDA Topic Discovery & Modelling</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Latent Dirichlet Allocation (5 topics) mapped to news domain taxonomy
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
          <Tag className="w-4 h-4 text-indigo-600" />
          <div>
            <span className="text-[10px] text-slate-500 block font-semibold uppercase">Dominant Topic</span>
            <span className="text-xs font-bold text-indigo-900">{data.detected_topic}</span>
          </div>
        </div>
      </div>

      <div>
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center">
          <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
          Dominant Topic Keywords
        </span>
        <div className="flex flex-wrap gap-2">
          {data.dominant_keywords.map((kw, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-indigo-700 border border-slate-200"
            >
              #{kw}
            </span>
          ))}
        </div>
      </div>

      <div className="studio-panel p-4 rounded-xl">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center">
          <PieChart className="w-4 h-4 mr-1.5 text-violet-600" />
          LDA Topic Probability Distribution
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topicChartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#475569" fontSize={11} />
              <YAxis stroke="#475569" fontSize={11} domain={[0, 1]} />
              <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
              <Bar dataKey="probability" fill="#7c3aed" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.visualization_data.topic_distribution.map((t, idx) => (
          <div key={idx} className="studio-panel p-3.5 rounded-xl">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-900">
                Topic {t.topic_number}: {t.topic}
              </span>
              <span className="text-xs font-mono font-bold text-violet-700">
                {(t.probability * 100).toFixed(1)}%
              </span>
            </div>
            <p className="text-[11px] text-slate-600">Keywords: {t.keywords}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
