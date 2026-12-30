import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  FileJson,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Users,
  Building2,
  Target,
  ListChecks,
  MessageSquare,
} from 'lucide-react';
import { downloadPdfReport, downloadCsvExports, downloadRawJson } from '../utils/exports';

const CIRCLE_GROUPS = {
  Family: ['spouse', 'child', 'parent', 'in-law', 'sibling', 'relative'],
  Work: ['colleague', 'partner', 'client', 'vendor'],
  'Support & Social': ['staff', 'friend'],
};

const STATUS_STYLES = {
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  done: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  dropped: 'bg-slate-100 text-slate-600 border-slate-200',
};

const HELP_STYLES = {
  assist: 'bg-emerald-50 text-emerald-700',
  remind: 'bg-sky-50 text-sky-700',
  leave: 'bg-slate-100 text-slate-600',
};

export default function ReportView({ report, meta, onReset }) {
  const [activeTab, setActiveTab] = useState('loops');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedLoops, setExpandedLoops] = useState({});

  const orgMap = useMemo(
    () => Object.fromEntries((report.organisations || []).map((o) => [o.id, o])),
    [report.organisations]
  );

  const chatNames = report._display?.chat_names || {};
  const personNames = report._display?.person_names || {};
  const messageTexts = report._display?.message_texts || {};

  const getPersonLabel = (id) => {
    if (id === 'ME') return personNames.ME || 'You';
    return personNames[id] || id;
  };
  const getChatLabel = (cid) => chatNames[cid] || cid;

  const query = search.trim().toLowerCase();

  const filteredLoops = useMemo(() => {
    return (report.open_loops || []).filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!query) return true;
      const ownerLabel = (personNames[l.owner] || l.owner || '').toLowerCase();
      const chatLabel = (chatNames[l.chat_id] || l.chat_id || '').toLowerCase();
      const msgBody = (messageTexts[l.source_msg]?.body || '').toLowerCase();
      return (
        (l.title || '').toLowerCase().includes(query) ||
        ownerLabel.includes(query) ||
        (l.type || '').toLowerCase().includes(query) ||
        chatLabel.includes(query) ||
        msgBody.includes(query)
      );
    });
  }, [report.open_loops, statusFilter, query, personNames, chatNames, messageTexts]);

  const filteredPeople = useMemo(() => {
    return (report.people || []).filter((p) => {
      if (!query) return true;
      const nameLabel = (personNames[p.id] || p.id || '').toLowerCase();
      return (
        nameLabel.includes(query) ||
        (p.circle || '').toLowerCase().includes(query)
      );
    });
  }, [report.people, query, personNames]);

  const filteredOrgs = useMemo(() => {
    return (report.organisations || []).filter((o) => {
      if (!query) return true;
      return (
        (o.name || '').toLowerCase().includes(query) ||
        (o.type || '').toLowerCase().includes(query)
      );
    });
  }, [report.organisations, query]);

  const filteredGoals = useMemo(() => {
    return (report.goals || []).filter((g) => {
      if (!query) return true;
      return (
        (g.title || '').toLowerCase().includes(query) ||
        (g.area || '').toLowerCase().includes(query) ||
        (g.type || '').toLowerCase().includes(query)
      );
    });
  }, [report.goals, query]);

  const toggleExpand = (idx) => {
    setExpandedLoops((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const kpis = [
    { label: 'Messages', value: meta.totalMessages ?? '—' },
    { label: 'Chats', value: (report.chats || []).length },
    { label: 'People', value: (report.people || []).length },
    { label: 'Organisations', value: (report.organisations || []).length },
    { label: 'Goals', value: (report.goals || []).length },
    { label: 'Open Loops', value: (report.open_loops || []).length },
  ];

  const tabs = [
    { id: 'loops', label: 'Action Items', count: (report.open_loops || []).length, icon: ListChecks },
    { id: 'people', label: 'People & Circles', count: (report.people || []).length, icon: Users },
    { id: 'orgs', label: 'Organisations & Chats', count: (report.organisations || []).length, icon: Building2 },
    { id: 'goals', label: 'Goals', count: (report.goals || []).length, icon: Target },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action & Export Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {meta.isDemo ? 'Sample Life Report' : 'Your WhatsApp Life Report'}
          </h1>
          <p className="text-sm text-slate-500">
            {meta.userName ? `Perspective: ${meta.userName}` : 'Structured summary of people, commitments, and goals'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadPdfReport(report, meta)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download PDF Report
          </button>

          <button
            type="button"
            onClick={() => downloadCsvExports(report)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-600" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-slate-600" />
            Analyze Another Chat
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More options"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white shadow-lg py-1 z-20">
                <button
                  type="button"
                  onClick={() => {
                    downloadRawJson(report);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  <FileJson className="w-4 h-4 text-slate-500" />
                  Download Raw JSON
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-xl border border-slate-200 px-4 py-3.5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{k.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Search + Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter items, people, or orgs..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-6">
          {activeTab === 'loops' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['all', 'open', 'done', 'dropped'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize border transition-colors ${
                      statusFilter === st
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredLoops.length === 0 ? (
                <EmptyState text="No action items match your current filter." />
              ) : (
                <div className="space-y-3">
                  {filteredLoops.map((loop, idx) => {
                    const isExpanded = !!expandedLoops[idx];
                    return (
                      <div
                        key={`${loop.source_msg}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={loop.status} />
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 capitalize">
                                {loop.type}
                              </span>
                              <span className="text-xs text-slate-500">
                                Owner: <strong className="text-slate-700">{getPersonLabel(loop.owner)}</strong>
                              </span>
                              <span className="text-xs text-slate-500">
                                Chat: <strong className="text-slate-700">{getChatLabel(loop.chat_id)}</strong>
                              </span>
                              {loop.due && (
                                <span className="text-xs text-slate-500">
                                  Due: <strong className="text-slate-700">{loop.due}</strong>
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-semibold text-slate-900">{loop.title}</h3>
                            {loop.help && (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${
                                    HELP_STYLES[loop.help.action] || 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  Suggested: {loop.help.action}
                                </span>
                                <span className="text-xs text-slate-600">
                                  {loop.help.next_step || loop.help.reason || loop.help.remind_at || ''}
                                </span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleExpand(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 self-start shrink-0"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                            Evidence
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-slate-500">Chat:</span>
                              <span className="bg-slate-100 px-2 py-0.5 rounded font-medium text-slate-800">
                                {getChatLabel(loop.chat_id)}
                              </span>
                            </div>
                            <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
                              <span className="text-slate-500 block mb-0.5">Original message:</span>
                              {messageTexts[loop.source_msg] ? (
                                <p className="text-slate-800">
                                  <strong className="font-semibold">
                                    {messageTexts[loop.source_msg].sender}:
                                  </strong>{' '}
                                  &ldquo;{messageTexts[loop.source_msg].body}&rdquo;
                                </p>
                              ) : (
                                <p className="text-slate-500 italic">Original message unavailable</p>
                              )}
                            </div>
                            {loop.closed_by && (
                              <div className="rounded-lg bg-emerald-50/60 border border-emerald-200/70 px-3 py-2">
                                <span className="text-emerald-700 block mb-0.5">Completed / closed by:</span>
                                {messageTexts[loop.closed_by] ? (
                                  <p className="text-slate-800">
                                    <strong className="font-semibold">
                                      {messageTexts[loop.closed_by].sender}:
                                    </strong>{' '}
                                    &ldquo;{messageTexts[loop.closed_by].body}&rdquo;
                                  </p>
                                ) : (
                                  <p className="text-slate-500 italic">Closing message unavailable</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'people' && (
            <div className="space-y-6">
              {filteredPeople.length === 0 ? (
                <EmptyState text="No people match your search." />
              ) : (
                Object.entries(CIRCLE_GROUPS).map(([groupName, circles]) => {
                  const groupPeople = filteredPeople.filter((p) => circles.includes(p.circle));
                  if (groupPeople.length === 0) return null;
                  return (
                    <div key={groupName} className="space-y-3">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                        {groupName} ({groupPeople.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {groupPeople.map((p) => (
                          <div
                            key={p.id}
                            className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-900">{getPersonLabel(p.id)}</span>
                              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700 capitalize">
                                {p.circle}
                              </span>
                            </div>
                            {p.links && p.links.length > 0 && (
                              <div className="text-xs text-slate-600">
                                {p.links.map((lk, i) => (
                                  <span key={i} className="inline-block mr-2">
                                    {lk.link} <strong>{orgMap[lk.organisation]?.name || lk.organisation}</strong>
                                  </span>
                                ))}
                              </div>
                            )}
                            {p.looks_after && p.looks_after.length > 0 && (
                              <div className="text-xs text-slate-600">
                                Looks after:{' '}
                                <strong>{p.looks_after.map((cid) => getPersonLabel(cid)).join(', ')}</strong>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'orgs' && (
            <div className="space-y-6">
              {filteredOrgs.length === 0 ? (
                <EmptyState text="No organisations match your search." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredOrgs.map((org) => {
                    const orgChats = (report.chats || []).filter((c) => c.organisation === org.id);
                    return (
                      <div key={org.id} className="rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-slate-900">{org.name}</h3>
                            <p className="text-xs text-slate-500 capitalize">
                              {org.type} • {org.side} • {org.role}
                            </p>
                          </div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {orgChats.length} {orgChats.length === 1 ? 'chat' : 'chats'}
                          </span>
                        </div>
                        {orgChats.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {orgChats.map((c) => (
                              <span
                                key={c.chat_id}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700"
                              >
                                <MessageSquare className="w-3 h-3 text-slate-400" />
                                {getChatLabel(c.chat_id)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'goals' && (
            <div className="space-y-4">
              {filteredGoals.length === 0 ? (
                <EmptyState text="No goals match your search." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredGoals.map((g, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700 capitalize">
                          {g.area}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 capitalize">
                          {g.type}
                        </span>
                        <span className="text-xs text-slate-500">Horizon: {g.horizon}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">{g.title}</h3>
                      <div className="text-xs text-slate-600 space-y-1.5">
                        <span className="text-slate-500 block">Supporting messages:</span>
                        {(g.evidence || []).map((id) =>
                          messageTexts[id] ? (
                            <div key={id} className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1.5">
                              <strong className="text-slate-800">{messageTexts[id].sender}:</strong>{' '}
                              &ldquo;{messageTexts[id].body}&rdquo;
                            </div>
                          ) : (
                            <code key={id} className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                              {id}
                            </code>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const Icon = status === 'done' ? CheckCircle2 : status === 'dropped' ? XCircle : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        STATUS_STYLES[status] || STATUS_STYLES.open
      }`}
    >
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}

function EmptyState({ text }) {
  return <p className="text-center text-sm text-slate-500 py-10">{text}</p>;
}
