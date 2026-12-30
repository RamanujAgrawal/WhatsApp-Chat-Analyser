import React, { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  ShieldCheck,
  Sparkles,
  UserCheck,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export default function UploadView({
  onFileSelected,
  onStartAnalyze,
  onLoadDemo,
  preview,
  previewLoading,
  selectedFile,
  selectedUser,
  onSelectUser,
  error,
  demoLoading,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [guidePlatform, setGuidePlatform] = useState('android');

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Turn Raw WhatsApp Exports into Clear Actionable Insights
        </h1>
        <p className="text-base sm:text-lg text-slate-600">
          Discover open commitments, relationship circles, organisations, and personal goals from your exported chats in minutes.
        </p>
      </div>

      {/* Main Upload Card */}
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            dragging
              ? 'border-emerald-500 bg-emerald-50/60'
              : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.zip"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Upload className="w-6 h-6" />
          </div>
          {selectedFile ? (
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 flex items-center justify-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">Click or drop another .txt or .zip file to replace</p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-base font-medium text-slate-900">
                Drop your WhatsApp <span className="text-emerald-600">.txt</span> or{' '}
                <span className="text-emerald-600">.zip</span> export here
              </p>
              <p className="text-sm text-slate-500">Or click to browse files from your device</p>
            </div>
          )}
        </div>

        {/* Preview loading / Sender selector */}
        {previewLoading && (
          <div className="flex items-center justify-center gap-2 text-sm text-slate-600 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            Reading chat participants...
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {preview && !previewLoading && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 font-medium text-slate-800">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Select your name in this export
              </div>
              <span className="text-xs text-slate-500">
                {preview.total_messages.toLocaleString()} messages across {preview.chats_detected}{' '}
                {preview.chats_detected === 1 ? 'chat' : 'chats'}
              </span>
            </div>

            {preview.senders.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={selectedUser}
                  onChange={(e) => onSelectUser(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  {preview.senders.map((sender) => (
                    <option key={sender} value={sender}>
                      {sender}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onStartAnalyze}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
                >
                  Analyze Chat
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-600">No senders found in this file.</p>
            )}
          </div>
        )}

        {/* Privacy & Sample Report row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Processed in temporary storage and deleted automatically</span>
          </div>

          <button
            type="button"
            onClick={onLoadDemo}
            disabled={demoLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            {demoLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <Sparkles className="w-4 h-4 text-emerald-600" />
            )}
            Try Sample Report
          </button>
        </div>
      </div>

      {/* 3-Step Export Without Media Guide */}
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            How to Export Without Media
          </h2>
          <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setGuidePlatform('android')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                guidePlatform === 'android'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Android
            </button>
            <button
              type="button"
              onClick={() => setGuidePlatform('ios')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                guidePlatform === 'ios'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              iOS
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {guidePlatform === 'android' ? (
            <>
              <StepCard num="1" title="Open Chat Menu" desc="Open the WhatsApp chat, tap the three dots (⋮), and select More." />
              <StepCard num="2" title="Export Chat" desc="Tap Export chat and choose Without media to keep the file small." />
              <StepCard num="3" title="Upload Here" desc="Save the .txt or .zip file and drop it into the box above." />
            </>
          ) : (
            <>
              <StepCard num="1" title="Open Contact Info" desc="Open the WhatsApp chat and tap the contact or group name at the top." />
              <StepCard num="2" title="Export Chat" desc="Scroll down, tap Export Chat, and select Without Media." />
              <StepCard num="3" title="Upload Here" desc="Save the exported .zip to Files and upload it above." />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StepCard({ num, title, desc }) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5">
      <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold">
        {num}
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
    </div>
  );
}
