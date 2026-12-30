import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(headers, rows) {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function downloadPdfReport(report, meta = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const orgMap = Object.fromEntries((report.organisations || []).map((o) => [o.id, o.name]));
  const personNames = report._display?.person_names || {};
  const chatNames = report._display?.chat_names || {};
  const messageTexts = report._display?.message_texts || {};
  const pName = (id) => (id === 'ME' ? personNames.ME || 'You' : personNames[id] || id);

  // Title & Metadata
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('WhatsApp Chat Analysis Report', 40, 48);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  const subtitleParts = [`Generated ${new Date().toLocaleDateString()}`];
  if (meta.userName) subtitleParts.push(`Account: ${meta.userName}`);
  if (meta.isDemo) subtitleParts.push('Sample Report');
  doc.text(subtitleParts.join('  •  '), 40, 66);

  // KPI Summary Table
  const kpiRows = [[
    meta.totalMessages ?? '—',
    (report.chats || []).length,
    (report.people || []).length,
    (report.organisations || []).length,
    (report.goals || []).length,
    (report.open_loops || []).length,
  ]];

  autoTable(doc, {
    startY: 82,
    head: [['Messages', 'Chats', 'People', 'Organisations', 'Goals', 'Open Loops']],
    body: kpiRows,
    theme: 'grid',
    headStyles: { fillColor: [5, 150, 105], fontSize: 9 },
    styles: { fontSize: 10, halign: 'center' },
    margin: { left: 40, right: 40 },
  });

  // Open Loops Table
  let nextY = doc.lastAutoTable.finalY + 22;
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Action Items & Open Loops', 40, nextY);

  const loopRows = (report.open_loops || []).map((l) => [
    l.title || '',
    l.status || '',
    l.type || '',
    pName(l.owner || ''),
    l.due || '—',
    l.help?.action ? `${l.help.action}${l.help.next_step ? `: ${l.help.next_step}` : ''}` : '—',
  ]);

  autoTable(doc, {
    startY: nextY + 8,
    head: [['Title', 'Status', 'Type', 'Owner', 'Due', 'Suggested Action']],
    body: loopRows.length ? loopRows : [['No open loops detected', '', '', '', '', '']],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 5, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 160 }, 5: { cellWidth: 120 } },
    margin: { left: 40, right: 40 },
  });

  // People & Circles Table
  nextY = doc.lastAutoTable.finalY + 22;
  if (nextY > 720) {
    doc.addPage();
    nextY = 48;
  }
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('People & Circles', 40, nextY);

  const peopleRows = (report.people || []).map((p) => [
    pName(p.id),
    p.circle,
    (p.links || []).map((lk) => `${lk.link} ${orgMap[lk.organisation] || lk.organisation}`).join(', ') || '—',
    (p.looks_after || []).map((id) => pName(id)).join(', ') || '—',
  ]);

  autoTable(doc, {
    startY: nextY + 8,
    head: [['Name', 'Circle', 'Organisation Links', 'Looks After']],
    body: peopleRows.length ? peopleRows : [['No contacts classified', '', '', '']],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  // Organisations Table
  nextY = doc.lastAutoTable.finalY + 22;
  if (nextY > 720) {
    doc.addPage();
    nextY = 48;
  }
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Organisations', 40, nextY);

  const orgRows = (report.organisations || []).map((o) => [
    o.name,
    o.type,
    o.side,
    o.role,
    (report.chats || []).filter((c) => c.organisation === o.id).length,
  ]);

  autoTable(doc, {
    startY: nextY + 8,
    head: [['Name', 'Type', 'Side', 'Role', 'Linked Chats']],
    body: orgRows.length ? orgRows : [['No organisations detected', '', '', '', '']],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  // Goals Table
  nextY = doc.lastAutoTable.finalY + 22;
  if (nextY > 720) {
    doc.addPage();
    nextY = 48;
  }
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Goals', 40, nextY);

  const goalRows = (report.goals || []).map((g) => [
    g.title,
    g.area,
    g.type,
    g.horizon,
    (g.evidence || []).map((id) => (messageTexts[id] ? `${messageTexts[id].sender}: "${messageTexts[id].body}"` : id)).join(' | '),
  ]);

  autoTable(doc, {
    startY: nextY + 8,
    head: [['Goal', 'Area', 'Type', 'Horizon', 'Evidence']],
    body: goalRows.length ? goalRows : [['No long-term goals detected', '', '', '', '']],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    styles: { fontSize: 8.5, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  doc.save('whatsapp-analysis-report.pdf');
}

export function downloadCsvExports(report) {
  const orgMap = Object.fromEntries((report.organisations || []).map((o) => [o.id, o.name]));
  const personNames = report._display?.person_names || {};
  const chatNames = report._display?.chat_names || {};
  const messageTexts = report._display?.message_texts || {};
  const pName = (id) => (id === 'ME' ? personNames.ME || 'You' : personNames[id] || id);

  const loopsCsv = toCsv(
    ['title', 'type', 'status', 'owner', 'chat', 'due', 'source_message', 'closed_by_message', 'help_action', 'help_detail'],
    (report.open_loops || []).map((l) => [
      l.title,
      l.type,
      l.status,
      pName(l.owner),
      chatNames[l.chat_id] || l.chat_id,
      l.due || '',
      messageTexts[l.source_msg] ? `${messageTexts[l.source_msg].sender}: ${messageTexts[l.source_msg].body}` : l.source_msg,
      l.closed_by && messageTexts[l.closed_by] ? `${messageTexts[l.closed_by].sender}: ${messageTexts[l.closed_by].body}` : (l.closed_by || ''),
      l.help?.action || '',
      l.help?.next_step || l.help?.remind_at || l.help?.reason || '',
    ])
  );
  triggerDownload(new Blob([loopsCsv], { type: 'text/csv;charset=utf-8;' }), 'open_loops.csv');

  const peopleCsv = toCsv(
    ['name', 'circle', 'organisation_links', 'looks_after'],
    (report.people || []).map((p) => [
      pName(p.id),
      p.circle,
      (p.links || []).map((lk) => `${lk.link}:${orgMap[lk.organisation] || lk.organisation}`).join('; '),
      (p.looks_after || []).map((id) => pName(id)).join('; '),
    ])
  );
  setTimeout(() => {
    triggerDownload(new Blob([peopleCsv], { type: 'text/csv;charset=utf-8;' }), 'people.csv');
  }, 150);
}

export function downloadRawJson(report) {
  const { _display, ...cleanReport } = report;
  const content = JSON.stringify(cleanReport, null, 2);
  triggerDownload(new Blob([content], { type: 'application/json;charset=utf-8;' }), 'whatsapp-analysis.json');
}
