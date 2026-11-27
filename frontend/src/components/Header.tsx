import React from 'react';
import {
  Cpu,
  Search,
  GitCompare,
  ListChecks,
  BarChart3,
  Layers,
  Workflow,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pipelineReady: boolean;
  datasetArticles?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  pipelineReady,
  datasetArticles = 1500,
}) => {
  const tabs = [
    { id: 'studio', label: 'Query Studio', icon: Search },
    { id: 'combinations', label: 'All 8 Combinations', icon: GitCompare },
    { id: 'prompts25', label: '25 Prompts Benchmark', icon: ListChecks },
    { id: 'benchmarks', label: '6-Model Benchmarks', icon: BarChart3 },
    { id: 'clusters', label: 'Clusters & Topics', icon: Layers },
    { id: 'flows', label: 'Algorithms & Flows', icon: Workflow },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between py-3 gap-3">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-base font-bold text-slate-900 tracking-tight">
                    News Summarization ML Studio
                  </h1>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                      pipelineReady
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {pipelineReady ? (
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                    ) : (
                      <Clock className="w-3 h-3 mr-1 animate-spin" />
                    )}
                    {pipelineReady
                      ? `Online • ${datasetArticles.toLocaleString()} Articles`
                      : 'Initializing...'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Clustering, LDA Topic Modeling, TextRank & Multi-Pipeline Evaluation Workspace
                </p>
              </div>
            </div>
          </div>

          {/* Studio Navigation */}
          <nav className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
