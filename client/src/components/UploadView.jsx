import React, { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  ShieldCheck,
  ArrowRight,
  Loader2,
  AlertCircle,
  FolderOpen,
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
    <div className="max-w-[720px] mx-auto space-y-10">
      {/* Headline */}
      <div className="text-center space-y-2.5 pt-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
          Turn WhatsApp chat exports into structured insights.
        </h1>
        <p className="text-base text-slate-600">
          Extract action items, people circles, organisations, and goals from your exported conversations.
        </p>
      </div>

      {/* Main Upload Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 sm:p-7 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
            dragging
              ? 'border-[#059669] bg-[#ECFDF5]'
              : 'border-slate-300 hover:border-[#059669] hover:bg-slate-50/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.zip"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="mx-auto w-12 h-12 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center mb-3.5">
            <Upload className="w-5 h-5" />
          </div>
          {selectedFile ? (
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-[#0F172A] flex items-center justify-center gap-2">
                <FileText className="w-4 h-4 text-[#059669]" />
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">Drop another .txt or .zip file to replace</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-base font-medium text-[#0F172A]">
                  Drag and drop your <span className="text-[#059669]">.txt</span> or{' '}
                  <span className="text-[#059669]">.zip</span> WhatsApp export
                </p>
                <p className="text-xs text-slate-500">Exported without media from Android or iOS</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] shadow-sm hover:bg-slate-50">
                <FolderOpen className="w-4 h-4 text-[#059669]" />
                Browse Files
              </span>
            </div>
          )}
        </div>

        {/* Preview loading */}
        {previewLoading && (
          <div className="flex items-center justify-center gap-2 text-sm text-slate-600 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
            Reading chat participants...
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Inline Sender Picker */}
        {preview && !previewLoading && (
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <label htmlFor="sender-select" className="font-medium text-[#0F172A]">
                Which name is yours in these chats?
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {preview.chats_detected} {preview.chats_detected === 1 ? 'file' : 'files'} &bull;{' '}
                {preview.total_messages.toLocaleString()} messages
              </span>
            </div>

            {preview.senders.length > 0 ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  id="sender-select"
                  value={selectedUser}
                  onChange={(e) => onSelectUser(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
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
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors shrink-0"
                >
                  Analyze Chats
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-600">No participants found in this file.</p>
            )}
          </div>
        )}

        {/* Prominent Try Sample Report */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onLoadDemo}
            disabled={demoLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#ECFDF5]/60 px-4 py-3 text-sm font-semibold text-[#059669] hover:bg-[#ECFDF5] transition-colors disabled:opacity-60"
          >
            {demoLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            Try Sample Report
          </button>
        </div>

        {/* Privacy Note */}
        <div
          id="privacy"
          className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1"
        >
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Files are processed in temporary storage and automatically deleted after your session.</span>
        </div>
      </div>

      {/* Compact 3-Step Export Guide */}
      <section
        id="how-it-works"
        className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            How to Export &ldquo;Without Media&rdquo;
          </h2>
          <div className="inline-flex rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-0.5 self-start">
            <button
              type="button"
              onClick={() => setGuidePlatform('android')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                guidePlatform === 'android'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Android
            </button>
            <button
              type="button"
              onClick={() => setGuidePlatform('ios')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                guidePlatform === 'ios'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              iOS
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {guidePlatform === 'android' ? (
            <>
              <StepCard num="1" title="Open Chat Menu" desc="Open a WhatsApp chat, tap ⋮ (top right), and select More." />
              <StepCard num="2" title="Without Media" desc="Tap Export chat and choose Without media." />
              <StepCard num="3" title="Upload File" desc="Upload the saved .txt or .zip file above." />
            </>
          ) : (
            <>
              <StepCard num="1" title="Open Chat Info" desc="Open a WhatsApp chat and tap the contact or group name." />
              <StepCard num="2" title="Without Media" desc="Scroll down, tap Export Chat, and select Without Media." />
              <StepCard num="3" title="Upload File" desc="Save the .zip to Files and upload it above." />
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function StepCard({ num, title, desc }) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-1.5">
      <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#059669] text-white text-xs font-semibold tabular-nums">
        {num}
      </div>
      <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
      <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
    </div>
  );
}
