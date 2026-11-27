import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { Layers, Hash, FileText, Activity, Sparkles } from 'lucide-react';
import type { QueryResponse } from '../types/api';

interface VisualAnalysisProps {
  data: QueryResponse;
}

export const VisualAnalysis: React.FC<VisualAnalysisProps> = ({ data }) => {
  const [activeSubTab, setActiveSubTab] = useState<'clusters' | 'topics' | 'articles' | 'textrank'>('clusters');

  const textrankData = data.visualization_data.textrank_scores.map((t, idx) => ({
    name: `S${idx + 1}`,
    score: t.score,
    sentence: t.sentence,
  }));

  const articleSimData = data.visualization_data.article_similarity.map((a) => ({
    name: a.article_label,
    similarity: a.similarity,
    cluster: a.cluster_id,
  }));

  return (
    <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Pipeline Curves & Diagnostic Plots
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Clear quantitative curves across cluster routing, LDA topic probability, article ranking, and TextRank PageRank scores
          </p>
        </div>

        <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs gap-1">
          {[
            { id: 'clusters', label: 'Cluster Sim Curve', icon: Layers },
            { id: 'topics', label: 'LDA Topic Curve', icon: Hash },
            { id: 'articles', label: 'Article Similarity', icon: FileText },
            { id: 'textrank', label: 'TextRank Curve', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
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

      <div className="studio-panel rounded-xl p-4">
        {activeSubTab === 'clusters' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Cluster Cosine Similarity Curve (Query → Nearest Clusters)
              </h3>
              <span className="text-[11px] text-slate-500">Higher = closer semantic neighborhood</span>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.visualization_data.cluster_similarity} margin={{ top: 10, right: 20, left: 4, bottom: 20 }}>
                  <defs>
                    <linearGradient id="clusterLightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="cluster_id" stroke="#475569" fontSize={11} />
                  <YAxis
                    stroke="#475569"
                    fontSize={11}
                    domain={[0, 1]}
                    label={{ value: 'Cosine Sim', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="similarity" stroke="#4f46e5" strokeWidth={2.5} fill="url(#clusterLightGrad)" dot={{ r: 4, fill: '#4f46e5' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeSubTab === 'topics' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                LDA Topic Probability Distribution Across 5 Latent Topics
              </h3>
              <span className="text-[11px] text-slate-500">Dominant topic: {data.detected_topic}</span>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.visualization_data.topic_distribution} margin={{ top: 10, right: 20, left: 4, bottom: 20 }}>
                  <defs>
                    <linearGradient id="topicLightGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="topic" stroke="#475569" fontSize={11} />
                  <YAxis
                    stroke="#475569"
                    fontSize={11}
                    domain={[0, 1]}
                    label={{ value: 'Mean Probability', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="probability" stroke="#7c3aed" strokeWidth={2.5} fill="url(#topicLightGrad)" dot={{ r: 4, fill: '#7c3aed' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeSubTab === 'articles' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Retrieved Article Cosine Similarity Ranking
              </h3>
              <span className="text-[11px] text-slate-500">Mean: {data.average_similarity.toFixed(4)}</span>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={articleSimData} margin={{ top: 10, right: 20, left: 4, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#475569" fontSize={11} />
                  <YAxis
                    stroke="#475569"
                    fontSize={11}
                    domain={[0, 1]}
                    label={{ value: 'Cosine Sim', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                  <Bar dataKey="similarity" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeSubTab === 'textrank' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                TextRank PageRank Importance Decay Curve (alpha = 0.85)
              </h3>
              <span className="text-[11px] text-slate-500">Sorted highest to lowest salience</span>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={textrankData} margin={{ top: 10, right: 20, left: 4, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#475569" fontSize={11} />
                  <YAxis
                    stroke="#475569"
                    fontSize={11}
                    label={{ value: 'PageRank Score', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }}
                    formatter={(val: any, _name: any, item: any) => [val, `Sentence: "${item.payload.sentence}"`]}
                  />
                  <Line type="monotone" dataKey="score" stroke="#d97706" strokeWidth={2.5} dot={{ r: 4, fill: '#d97706' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
