import React from 'react';
import { CheckCircle2, Circle, Loader2, AlertTriangle, RotateCcw } from 'lucide-react';

const STAGES = [
  { key: 'parsing', label: 'Parsing chat export' },
  { key: 'people', label: 'Identifying people & circles' },
  { key: 'orgs', label: 'Detecting organisations & chat ties' },
  { key: 'goals', label: 'Extracting personal goals' },
  { key: 'loops', label: 'Finding open loops & action items' },
];

export default function ProcessingView({ stage, progress, error, onReset }) {
  const activeIdx = STAGES.findIndex((s) => s.key === stage);

  if (stage === 'error' || error) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-rose-200 shadow-sm p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-slate-900">Analysis Could Not Be Completed</h2>
          <p className="text-sm text-slate-600 break-words">
            {error || 'An unexpected error occurred while processing your export.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Try Another File
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm font-medium">
          <span className="text-slate-900">Analyzing your WhatsApp export...</span>
          <span className="text-emerald-600">{progress}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-emerald-600 rounded-full transition-all duration-500"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {STAGES.map((s, idx) => {
          const isDone = stage === 'done' || (activeIdx !== -1 && idx < activeIdx);
          const isCurrent = s.key === stage;
          return (
            <div
              key={s.key}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 border text-sm transition-colors ${
                isCurrent
                  ? 'border-emerald-200 bg-emerald-50/60 text-slate-900 font-medium'
                  : isDone
                  ? 'border-slate-100 bg-slate-50 text-slate-600'
                  : 'border-transparent text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-emerald-600 animate-spin shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <span>{s.label}</span>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-center text-slate-500">
        Temporary files are automatically deleted as soon as processing finishes.
      </p>
    </div>
  );
}
