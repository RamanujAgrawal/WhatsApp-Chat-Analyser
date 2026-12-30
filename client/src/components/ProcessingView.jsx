import React from 'react';
import { CheckCircle2, Circle, Loader2, AlertTriangle, RotateCcw } from 'lucide-react';

const STAGES = [
  { key: 'parsing', label: 'Parsing & cleaning messages' },
  { key: 'people', label: 'Grouping people & relationship circles' },
  { key: 'orgs', label: 'Mapping organisations & chats' },
  { key: 'goals', label: 'Extracting goals & open loops' },
  { key: 'loops', label: 'Building your report' },
];

export default function ProcessingView({ stage, progress, error, onReset }) {
  const activeIdx = STAGES.findIndex((s) => s.key === stage);

  if (stage === 'error' || error) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl border border-rose-200 shadow-sm p-6 sm:p-8 text-center space-y-5 mt-6">
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-[#0F172A]">We couldn&rsquo;t finish this analysis</h2>
          <p className="text-sm text-slate-600 break-words">
            {error || 'Something went wrong while processing your chat export.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-6 mt-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm font-medium">
          <span className="text-[#0F172A]">Preparing your report</span>
          <span className="text-[#059669] tabular-nums">{progress}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-[#059669] rounded-full transition-all duration-500"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {STAGES.map((s, idx) => {
          const isDone = stage === 'done' || (activeIdx !== -1 && idx < activeIdx);
          const isCurrent = s.key === stage;
          return (
            <div
              key={s.key}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 border text-sm transition-colors ${
                isCurrent
                  ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#0F172A] font-medium'
                  : isDone
                  ? 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600'
                  : 'border-transparent text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-[#059669] animate-spin shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <span>{s.label}</span>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-center text-slate-500">
        Your uploaded files are kept in temporary storage and deleted automatically once complete.
      </p>
    </div>
  );
}
