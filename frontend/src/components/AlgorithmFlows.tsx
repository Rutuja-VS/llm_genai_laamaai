import React from 'react';
import { Workflow, ShieldCheck, ArrowRight, Sliders, Cpu } from 'lucide-react';
import type { AlgorithmCatalogResponse } from '../types/api';

interface AlgorithmFlowsProps {
  catalog: AlgorithmCatalogResponse | null;
}

export const AlgorithmFlows: React.FC<AlgorithmFlowsProps> = ({ catalog }) => {
  if (!catalog) {
    return (
      <div className="studio-card rounded-2xl p-8 text-center text-sm text-slate-500">
        Loading algorithm catalog and strict protocols...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Architecture Overview */}
      <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
          <Workflow className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ML Studio Pipeline Flows, Algorithm Explanations & Strict Protocols
            </h2>
            <p className="text-xs text-slate-500">
              End-to-end architecture across all 8 clustering, topic modeling, and hybrid summarization combinations
            </p>
          </div>
        </div>

        {/* High-Level Master Pipeline Diagram */}
        <div className="studio-panel rounded-xl p-4 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Master Multi-Stage Execution Flow
          </span>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              '1. Query (25 Prompts or Outside Query)',
              '2. MiniLM 384-D Vector',
              '3. Cluster / Density Retrieval + Deduplication',
              '4. 5-Topic LDA / 2-Stage Summary LDA',
              '5. TextRank Graph (PageRank alpha=0.85)',
              '6. Abstractive / MMR Summarizer',
              '7. ROUGE + Cosine + RMS Evaluation',
            ].map((stage, i, arr) => (
              <React.Fragment key={i}>
                <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs">
                  {stage}
                </div>
                {i < arr.length - 1 && <ArrowRight className="w-4 h-4 text-indigo-500 shrink-0" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* All 8 Algorithm Flow Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {catalog.algorithms.map((alg) => (
          <div key={alg.id} className="studio-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-600" />
                {alg.name}
              </h3>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {alg.type}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{alg.description}</p>

            {/* Visual Step Flow */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Pipeline Data Flow
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {alg.flow.map((step, idx) => (
                  <React.Fragment key={idx}>
                    <span className="px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-800">
                      {step}
                    </span>
                    {idx < alg.flow.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-indigo-500 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Strict Protocols + Hyperparameters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 studio-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Strict Evaluation & Retrieval Protocols</h3>
          </div>
          <div className="space-y-3">
            {catalog.strict_protocols.map((p, idx) => (
              <div key={idx} className="studio-panel rounded-xl p-3.5">
                <h4 className="text-xs font-bold text-slate-900 mb-1">
                  {idx + 1}. {p.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">{p.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 studio-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
            <Sliders className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Model & Hyperparameter Specs</h3>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {Object.entries(catalog.hyperparameters).map(([k, v]) => (
              <div key={k} className="py-2 flex items-center justify-between gap-2">
                <span className="font-medium text-slate-600">{k.replaceAll('_', ' ')}</span>
                <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                  {String(v)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
