/* Real PDF files built from the data (not a print of the screen). jsPDF is loaded only when a PDF is asked for. */
const clean = (v) => (v == null || v === '' ? '—' : String(v));
const stamp = () => new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* Table report: title, organisation and date on top, the full table (header repeats on every page), page numbers at the bottom. */
export async function downloadPdf({ name, title, org = '', header = [], data = [], fontSize = 9 }) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: header.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(30, 27, 75); doc.text(title || 'Report', 40, 44);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90, 94, 119);
  doc.text([org, `Generated ${stamp()} · ${data.length} row${data.length === 1 ? '' : 's'}`].filter(Boolean).join('  ·  '), 40, 62);
  autoTable(doc, {
    head: [header.map(clean)], body: data.map((r) => r.map(clean)), startY: 78, margin: { left: 40, right: 40, bottom: 40 },
    styles: { fontSize, cellPadding: fontSize < 8 ? 3 : 6, textColor: [20, 20, 43], lineColor: [228, 231, 241], lineWidth: 0.5, overflow: 'linebreak' },
    headStyles: { fillColor: [67, 56, 202], textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [245, 246, 251] },
    didDrawPage: () => { doc.setFontSize(8.5); doc.setTextColor(120); doc.text(`Page ${doc.getNumberOfPages()}`, w - 40, h - 20, { align: 'right' }); doc.text('Agnes CRT & LMS', 40, h - 20); },
  });
  doc.save(`${name || 'report'}.pdf`);
}

/* One-page resume from the resume builder fields */
export async function downloadResumePdf({ name = 'Student', email = '', objective = '', education = '', projects = '', certifications = '', skills = [] }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight(), m = 48, maxW = w - m * 2;
  let y = 56;
  const need = (n) => { if (y + n > h - 48) { doc.addPage(); y = 56; } };
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(30, 27, 75); doc.text(name, m, y); y += 20;
  if (email) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(90, 94, 119); doc.text(email, m, y); y += 10; }
  doc.setDrawColor(67, 56, 202); doc.setLineWidth(1.5); doc.line(m, y + 6, w - m, y + 6); y += 26;
  const section = (label, text, bullets) => {
    const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    need(40); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(67, 56, 202); doc.text(label.toUpperCase(), m, y); y += 16;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(20, 20, 43);
    lines.forEach((l) => { doc.splitTextToSize(bullets ? `•  ${l}` : l, maxW).forEach((ln) => { need(16); doc.text(ln, m, y); y += 15; }); });
    y += 10;
  };
  section('Career objective', objective); section('Education', education); section('Skills', (skills || []).join(', ')); section('Projects', projects, true); section('Certifications', certifications);
  doc.save(`${name.replace(/\s+/g, '_')}_resume.pdf`);
}
