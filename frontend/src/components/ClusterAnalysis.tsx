import React, { useState } from 'react';
import { Layers, AlertCircle, BarChart3, PieChart, Sparkles } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  Cell,
} from 'recharts';
import type { QueryResponse, PCAScatterPoint } from '../types/api';

interface ClusterAnalysisProps {
  data: QueryResponse;
  pcaScatter?: PCAScatterPoint[];
}

export const ClusterAnalysis: React.FC<ClusterAnalysisProps> = ({ data, pcaScatter = [] }) => {
  const [selectedCluster, setSelectedCluster] = useState<number | null>(data.top_cluster_id);

  const clusterChartData = data.top_clusters.map((c) => ({
    name: `Cluster ${c.cluster_id}`,
    similarity: c.similarity,
    articles: c.article_count,
    id: c.cluster_id,
  }));

  const isDbscan = data.algorithm === 'dbscan' || data.algorithm === 'dbscan_lda';
  const isHybrid = data.algorithm === 'hybrid' || data.algorithm === 'kmeans_lda';
  const clusterColors = ['#4f46e5', '#7c3aed', '#0284c7', '#059669', '#d97706', '#2563eb', '#0d9488', '#65a30d'];

  return (
    <div className="studio-card rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Cluster Vector Space & Distribution</h2>
            <p className="text-xs text-slate-500">
              Engine: <strong className="text-slate-800">{data.algorithm_name}</strong> ({data.algorithm_type})
            </p>
          </div>
        </div>

        {isDbscan && (
          <div className="flex items-center space-x-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-medium text-amber-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>DBSCAN Density Mode: Outliers isolated as Noise (-1)</span>
          </div>
        )}

        {isHybrid && (
          <div className="flex items-center space-x-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-medium text-emerald-800">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Hybrid Routing + Topic / Density Filtering Active</span>
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="studio-panel p-4 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
              <BarChart3 className="w-4 h-4 mr-1.5 text-indigo-600" />
              Top Cluster Cosine Similarity
            </h3>
            <span className="text-[11px] text-slate-500">Proximity to Query Vector</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clusterChartData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} domain={[0, 1]} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px' }} />
                <Bar dataKey="similarity" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-panel p-4 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
              <PieChart className="w-4 h-4 mr-1.5 text-violet-600" />
              2D PCA Embedding Space Projection
            </h3>
            <span className="text-[11px] text-slate-500">Red = Noise (-1)</span>
          </div>
          <div className="h-72">
            {pcaScatter && pcaScatter.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="PCA-1"
                    stroke="#475569"
                    fontSize={10}
                    label={{ value: 'PCA Component 1', position: 'insideBottom', offset: -10, fontSize: 10, fill: '#64748b' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name="PCA-2"
                    stroke="#475569"
                    fontSize={10}
                    label={{ value: 'PCA-2', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#64748b' }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload }) => {
                      if (payload && payload.length) {
                        const pt = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-300 p-2 rounded-lg text-xs text-slate-900 shadow-md">
                            <p className="font-bold text-indigo-700">
                              {pt.is_noise ? 'Outlier / Noise (-1)' : `Cluster ${pt.cluster_id}`}
                            </p>
                            <p className="text-slate-500 text-[11px]">Article Index: {pt.index}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Scatter name="Articles" data={pcaScatter}>
                    {pcaScatter.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.is_noise ? '#dc2626' : clusterColors[Math.abs(entry.cluster_id) % clusterColors.length]}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-xs text-slate-500">
                Loading 2D cluster projection...
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clusters Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Cluster ID</th>
              <th className="py-3 px-4">Similarity</th>
              <th className="py-3 px-4">Cluster Size</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.top_clusters.map((c) => (
              <tr
                key={c.cluster_id}
                onClick={() => setSelectedCluster(c.cluster_id)}
                className={`cursor-pointer ${
                  selectedCluster === c.cluster_id ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <td className="py-3 px-4 font-bold text-slate-900">Cluster {c.cluster_id}</td>
                <td className="py-3 px-4 font-mono font-bold text-emerald-700">{c.similarity.toFixed(4)}</td>
                <td className="py-3 px-4 text-slate-600">{c.article_count} articles</td>
                <td className="py-3 px-4">
                  {c.is_noise ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                      Noise (-1)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Dense Cluster
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
