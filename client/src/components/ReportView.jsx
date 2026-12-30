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
  Friends: ['friend'],
  Colleagues: ['colleague', 'partner'],
  Clients: ['client', 'vendor'],
  Staff: ['staff'],
};

const STATUS_BADGE = {
  open: 'bg-[#FEF3C7] text-[#92400E]',
  done: 'bg-[#D1FAE5] text-[#065F46]',
  dropped: 'bg-[#F1F5F9] text-[#475569]',
};

export default function ReportView({ report, meta, onReset }) {
  const [activeTab, setActiveTab] = useState('loops');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedLoops, setExpandedLoops] = useState({});
  const [expandedGoals, setExpandedGoals] = useState({});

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
      return nameLabel.includes(query) || (p.circle || '').toLowerCase().includes(query);
    });
  }, [report.people, query, personNames]);

  const filteredOrgs = useMemo(() => {
    return (report.organisations || []).filter((o) => {
      if (!query) return true;
      return (o.name || '').toLowerCase().includes(query) || (o.type || '').toLowerCase().includes(query);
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

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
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
      {/* Sticky Top Report Bar */}
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-[#F8FAFC]/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] truncate">
              {meta.isDemo ? 'Sample Report' : 'Chat Analysis Report'}
            </h1>
            <p className="text-xs text-slate-500 tabular-nums">
              {(report.chats || []).length} chats &bull;{' '}
              {typeof meta.totalMessages === 'number'
                ? `${meta.totalMessages.toLocaleString()} messages`
                : 'Summary'}
              {meta.userName ? ` • ${meta.userName}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadPdfReport(report, meta)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>

            <button
              type="button"
              onClick={() => downloadCsvExports(report)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Export CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="More options"
                className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-[#E2E8F0] bg-white shadow-lg py-1 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      downloadRawJson(report);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-sm text-[#0F172A] hover:bg-slate-50"
                  >
                    <FileJson className="w-4 h-4 text-slate-500" />
                    Download Raw JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReset();
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-left text-sm text-[#0F172A] hover:bg-slate-50"
                  >
                    <RotateCcw className="w-4 h-4 text-slate-500" />
                    Analyze Another Chat
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-xl border border-[#E2E8F0] px-4 py-3.5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{k.label}</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
              {typeof k.value === 'number' ? k.value.toLocaleString() : k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabbed Dashboard */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        {/* Sticky Tab + Search Header */}
        <div className="p-4 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white">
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
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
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
              placeholder="Search items, people, or chats..."
              className="w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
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
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredLoops.length === 0 ? (
                <EmptyState
                  text="No action items match your current filters."
                  onClear={search || statusFilter !== 'all' ? clearFilters : null}
                />
              ) : (
                <div className="space-y-3">
                  {filteredLoops.map((loop, idx) => {
                    const isExpanded = !!expandedLoops[idx];
                    return (
                      <div
                        key={`${loop.source_msg}-${idx}`}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-4 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={loop.status} />
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 capitalize">
                                {loop.type}
                              </span>
                              <span className="text-xs text-slate-500">
                                Owner: <strong className="text-[#0F172A]">{getPersonLabel(loop.owner)}</strong>
                              </span>
                              <span className="text-xs text-slate-500">
                                Chat: <strong className="text-[#0F172A]">{getChatLabel(loop.chat_id)}</strong>
                              </span>
                              {loop.due && (
                                <span className="text-xs text-slate-500 tabular-nums">
                                  Due: <strong className="text-[#0F172A]">{loop.due}</strong>
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-semibold text-[#0F172A]">{loop.title}</h3>
                            {loop.help && (
                              <p className="text-xs text-slate-600">
                                <span className="font-medium text-[#059669] capitalize">{loop.help.action}:</span>{' '}
                                {loop.help.next_step || loop.help.reason || loop.help.remind_at || ''}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setExpandedLoops((p) => ({ ...p, [idx]: !p[idx] }))}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0F172A] self-start shrink-0"
                          >
                            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            View source message
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-slate-100 text-xs space-y-2">
                            <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2.5">
                              {messageTexts[loop.source_msg] ? (
                                <p className="text-[#0F172A] leading-relaxed">
                                  <strong className="font-semibold">{messageTexts[loop.source_msg].sender}:</strong>{' '}
                                  &ldquo;{messageTexts[loop.source_msg].body}&rdquo;
                                </p>
                              ) : (
                                <p className="text-slate-500 italic">Source message not available</p>
                              )}
                            </div>
                            {loop.closed_by && messageTexts[loop.closed_by] && (
                              <div className="rounded-lg bg-[#ECFDF5] border border-emerald-200 px-3 py-2.5">
                                <span className="text-[#065F46] font-medium block mb-0.5">Closed by:</span>
                                <p className="text-[#0F172A]">
                                  <strong className="font-semibold">{messageTexts[loop.closed_by].sender}:</strong>{' '}
                                  &ldquo;{messageTexts[loop.closed_by].body}&rdquo;
                                </p>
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
                <EmptyState
                  text="No people match your search."
                  onClear={search ? clearFilters : null}
                />
              ) : (
                Object.entries(CIRCLE_GROUPS).map(([groupName, circles]) => {
                  const groupPeople = filteredPeople.filter((p) => circles.includes(p.circle));
                  if (groupPeople.length === 0) return null;
                  return (
                    <div key={groupName} className="space-y-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {groupName} ({groupPeople.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {groupPeople.map((p) => {
                          const linkedChats = (report.chats || [])
                            .filter((c) => c.person === p.id)
                            .map((c) => getChatLabel(c.chat_id));
                          return (
                            <div
                              key={p.id}
                              className="rounded-xl border border-[#E2E8F0] p-4 space-y-2 bg-[#F8FAFC]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-[#0F172A] truncate">
                                  {getPersonLabel(p.id)}
                                </span>
                                <span className="rounded-full bg-[#ECFDF5] border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-[#059669] capitalize shrink-0">
                                  {p.circle}
                                </span>
                              </div>
                              {p.links && p.links.length > 0 && (
                                <p className="text-xs text-slate-600">
                                  {p.links.map((lk, i) => (
                                    <span key={i} className="mr-2">
                                      {lk.link}{' '}
                                      <strong className="text-[#0F172A]">
                                        {orgMap[lk.organisation]?.name || lk.organisation}
                                      </strong>
                                    </span>
                                  ))}
                                </p>
                              )}
                              {p.looks_after && p.looks_after.length > 0 && (
                                <p className="text-xs text-slate-600">
                                  Looks after:{' '}
                                  <strong className="text-[#0F172A]">
                                    {p.looks_after.map((id) => getPersonLabel(id)).join(', ')}
                                  </strong>
                                </p>
                              )}
                              {linkedChats.length > 0 && (
                                <p className="text-xs text-slate-500 truncate">
                                  Chats: {linkedChats.join(', ')}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'orgs' && (
            <div className="space-y-4">
              {filteredOrgs.length === 0 ? (
                <EmptyState
                  text="No organisations match your search."
                  onClear={search ? clearFilters : null}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredOrgs.map((org) => {
                    const orgChats = (report.chats || []).filter((c) => c.organisation === org.id);
                    const orgPeople = (report.people || []).filter((p) =>
                      (p.links || []).some((lk) => lk.organisation === org.id)
                    );
                    return (
                      <div key={org.id} className="rounded-xl border border-[#E2E8F0] p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-[#0F172A]">{org.name}</h3>
                            <p className="text-xs text-slate-500 capitalize">
                              {org.type} &bull; {org.side} &bull; {org.role}
                            </p>
                          </div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
                            {orgChats.length} {orgChats.length === 1 ? 'chat' : 'chats'}
                          </span>
                        </div>
                        {orgPeople.length > 0 && (
                          <p className="text-xs text-slate-600">
                            People:{' '}
                            <strong className="text-[#0F172A]">
                              {orgPeople.map((p) => getPersonLabel(p.id)).join(', ')}
                            </strong>
                          </p>
                        )}
                        {orgChats.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {orgChats.map((c) => (
                              <span
                                key={c.chat_id}
                                className="inline-flex items-center gap-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1 text-xs text-slate-700"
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
                <EmptyState
                  text="No goals match your search."
                  onClear={search ? clearFilters : null}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredGoals.map((g, idx) => {
                    const isExpanded = !!expandedGoals[idx];
                    return (
                      <div key={idx} className="rounded-xl border border-[#E2E8F0] p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#ECFDF5] border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-[#059669] capitalize">
                              {g.area}
                            </span>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 capitalize">
                              {g.type}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500 tabular-nums">Horizon: {g.horizon}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#0F172A]">{g.title}</h3>
                        <button
                          type="button"
                          onClick={() => setExpandedGoals((p) => ({ ...p, [idx]: !p[idx] }))}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0F172A]"
                        >
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          View chat evidence ({(g.evidence || []).length})
                        </button>
                        {isExpanded && (
                          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                            {(g.evidence || []).map((id) =>
                              messageTexts[id] ? (
                                <div key={id} className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                                  <strong className="text-[#0F172A]">{messageTexts[id].sender}:</strong>{' '}
                                  &ldquo;{messageTexts[id].body}&rdquo;
                                </div>
                              ) : null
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
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const Icon = status === 'done' ? CheckCircle2 : status === 'dropped' ? XCircle : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
        STATUS_BADGE[status] || STATUS_BADGE.open
      }`}
    >
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}

function EmptyState({ text, onClear }) {
  return (
    <div className="text-center py-10 space-y-3">
      <p className="text-sm text-slate-500">{text}</p>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
