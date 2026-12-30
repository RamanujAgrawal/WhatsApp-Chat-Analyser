import React, { useEffect, useState } from 'react';
import { MessageSquareText } from 'lucide-react';
import { getDemoReport, getJobStatus, previewSenders, startAnalysis } from './api';
import UploadView from './components/UploadView';
import ProcessingView from './components/ProcessingView';
import ReportView from './components/ReportView';

export default function App() {
  const [view, setView] = useState('upload');
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);

  const [jobId, setJobId] = useState(null);
  const [jobStage, setJobStage] = useState('parsing');
  const [jobProgress, setJobProgress] = useState(10);
  const [jobError, setJobError] = useState('');

  const [report, setReport] = useState(null);
  const [reportMeta, setReportMeta] = useState({});

  const handleFileSelected = async (file) => {
    setSelectedFile(file);
    setUploadError('');
    setPreview(null);
    setPreviewLoading(true);
    try {
      const data = await previewSenders(file);
      setPreview(data);
      setSelectedUser(data.senders?.[0] || '');
    } catch (err) {
      setUploadError(err.message || 'Could not read export file.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleStartAnalyze = async () => {
    if (!selectedFile) return;
    setUploadError('');
    try {
      const { job_id } = await startAnalysis(selectedFile, selectedUser);
      setJobId(job_id);
      setJobStage('parsing');
      setJobProgress(10);
      setJobError('');
      setReportMeta({
        userName: selectedUser,
        totalMessages: preview?.total_messages,
        isDemo: false,
      });
      setView('processing');
    } catch (err) {
      setUploadError(err.message || 'Failed to start analysis.');
    }
  };

  const handleLoadDemo = async () => {
    setUploadError('');
    setDemoLoading(true);
    try {
      const data = await getDemoReport();
      setReport(data);
      setReportMeta({ userName: 'Meera (Sample)', totalMessages: 29, isDemo: true });
      setView('report');
    } catch (err) {
      setUploadError(err.message || 'Could not load sample report.');
    } finally {
      setDemoLoading(false);
    }
  };

  useEffect(() => {
    if (view !== 'processing' || !jobId) return;

    const interval = setInterval(async () => {
      try {
        const status = await getJobStatus(jobId);
        setJobStage(status.stage);
        setJobProgress(status.progress ?? 0);
        if (status.stage === 'done' && status.result) {
          clearInterval(interval);
          setReport(status.result);
          setView('report');
        } else if (status.stage === 'error') {
          clearInterval(interval);
          setJobError(status.error || 'Analysis failed.');
        }
      } catch (err) {
        clearInterval(interval);
        setJobError(err.message || 'Lost connection to server.');
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [view, jobId]);

  const handleReset = () => {
    setView('upload');
    setSelectedFile(null);
    setPreview(null);
    setSelectedUser('');
    setUploadError('');
    setJobId(null);
    setJobError('');
    setReport(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-[#059669] text-white flex items-center justify-center">
              <MessageSquareText className="w-4 h-4" />
            </div>
            <span className="font-semibold text-[#0F172A] tracking-tight">
              WhatsApp Chat Analyser
            </span>
          </button>

          {view === 'upload' && (
            <nav className="flex items-center gap-5 text-sm text-slate-600">
              <a href="#how-it-works" className="hover:text-[#0F172A] transition-colors">
                How it works
              </a>
              <a href="#privacy" className="hover:text-[#0F172A] transition-colors">
                Privacy
              </a>
            </nav>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {view === 'upload' && (
          <UploadView
            onFileSelected={handleFileSelected}
            onStartAnalyze={handleStartAnalyze}
            onLoadDemo={handleLoadDemo}
            preview={preview}
            previewLoading={previewLoading}
            selectedFile={selectedFile}
            selectedUser={selectedUser}
            onSelectUser={setSelectedUser}
            error={uploadError}
            demoLoading={demoLoading}
          />
        )}

        {view === 'processing' && (
          <ProcessingView
            stage={jobStage}
            progress={jobProgress}
            error={jobError}
            onReset={handleReset}
          />
        )}

        {view === 'report' && report && (
          <ReportView report={report} meta={reportMeta} onReset={handleReset} />
        )}
      </main>
    </div>
  );
}
