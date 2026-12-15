/* Shared pieces for AI features (AI Assistant, AI Interview Prep): avatar, thinking dots, streaming cursor
   and a small Markdown renderer (headings, bold/italic, inline code, code blocks with copy, lists, quotes, tables). */
import React, { useState } from 'react';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { motion } from 'framer-motion';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import { COLORS } from '../theme/theme';

export const AI_GRADIENT = `linear-gradient(135deg, ${COLORS.primary} 0%, #A855F7 55%, #EC4899 100%)`;

/* Gradient avatar with a soft glow; the glow pulses while the AI is thinking or writing */
export function AiAvatar({ size = 34, active = false }) {
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {active && (
        <Box component={motion.div} animate={{ scale: [1, 1.35, 1], opacity: [0.55, 0, 0.55] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          sx={{ position: 'absolute', inset: 0, borderRadius: '50%', background: AI_GRADIENT }} />
      )}
      <Box sx={{ position: 'relative', width: size, height: size, borderRadius: '50%', background: AI_GRADIENT, display: 'grid', placeItems: 'center', color: '#fff', boxShadow: '0 4px 14px rgba(108,71,255,.35)' }}>
        <AutoAwesomeIcon sx={{ fontSize: size * 0.52 }} />
      </Box>
    </Box>
  );
}

/* Three bouncing dots and a label, shown until the first words arrive */
export function ThinkingDots({ label = 'Thinking' }) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, py: 0.75 }}>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        {[0, 1, 2].map((i) => (
          <Box key={i} component={motion.span} animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
            sx={{ width: 7, height: 7, borderRadius: '50%', background: AI_GRADIENT, display: 'block' }} />
        ))}
      </Box>
      <Typography component={motion.span} animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.6, repeat: Infinity }} sx={{ fontSize: 13.5, color: 'text.secondary', fontWeight: 500 }}>{label}…</Typography>
    </Box>
  );
}

/* Blinking block cursor at the end of streaming text */
export const StreamCursor = () => (
  <Box component={motion.span} animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.9, repeat: Infinity }}
    sx={{ display: 'inline-block', width: 8, height: 17, ml: 0.25, verticalAlign: 'text-bottom', borderRadius: 0.5, bgcolor: COLORS.primary }} />
);

function CopyButton({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  const copy = () => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); };
  return (
    <Tooltip title={done ? 'Copied' : label}>
      <IconButton size="small" onClick={copy} sx={{ color: 'inherit' }}>{done ? <CheckIcon sx={{ fontSize: 16 }} /> : <ContentCopyIcon sx={{ fontSize: 16 }} />}</IconButton>
    </Tooltip>
  );
}
export { CopyButton };

/* inline: `code`, **bold**, *italic*, [link](url) */
function inline(text, keyBase) {
  const out = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0; let m; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    const k = `${keyBase}-${i++}`;
    if (t.startsWith('`')) out.push(<Box key={k} component="code" sx={{ px: 0.6, py: 0.1, borderRadius: 1, bgcolor: 'rgba(108,71,255,.08)', color: COLORS.primary, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '0.88em' }}>{t.slice(1, -1)}</Box>);
    else if (t.startsWith('**')) out.push(<Box key={k} component="strong" sx={{ fontWeight: 600 }}>{t.slice(2, -2)}</Box>);
    else if (t.startsWith('[')) { const [, label, href] = t.match(/\[([^\]]+)\]\(([^)]+)\)/); out.push(<a key={k} href={/^https?:/.test(href) ? href : undefined} target="_blank" rel="noreferrer" style={{ color: COLORS.primary }}>{label}</a>); }
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function CodeBlock({ lang, code }) {
  return (
    <Box sx={{ my: 1.25, borderRadius: 2, overflow: 'hidden', bgcolor: '#1E1B2E', color: '#E9E6FF' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 0.25, bgcolor: 'rgba(255,255,255,.06)', fontSize: 12, color: '#B9B3DA' }}>
        <span>{lang || 'code'}</span><CopyButton text={code} label="Copy code" />
      </Box>
      <Box component="pre" sx={{ m: 0, p: 1.5, overflowX: 'auto', fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 13, lineHeight: 1.6 }}>{code}</Box>
    </Box>
  );
}

/* Markdown → React (safe: no HTML is injected). Works on partial text while it streams. */
export function Markdown({ text = '', streaming = false }) {
  const lines = String(text).replace(/\r/g, '').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^\s*```(\w+)?/);
    if (fence) { // code block (may still be open while streaming)
      const body = []; i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) { body.push(lines[i]); i += 1; }
      i += 1;
      blocks.push({ type: 'code', lang: fence[1], code: body.join('\n') });
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) { // table
      const rows = []; while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i]); i += 1; }
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      blocks.push({ type: 'table', head: cells(rows[0]), rows: rows.slice(2).map(cells) });
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { blocks.push({ type: 'h', level: h[1].length, text: h[2] }); i += 1; continue; }
    if (/^\s*([-*•])\s+/.test(line)) { const items = []; while (i < lines.length && /^\s*([-*•])\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*•]\s+/, '')); i += 1; } blocks.push({ type: 'ul', items }); continue; }
    if (/^\s*\d+[.)]\s+/.test(line)) { const items = []; while (i < lines.length && (/^\s*\d+[.)]\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) { if (/^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); else items[items.length - 1] += `\n${lines[i].trim()}`; i += 1; } blocks.push({ type: 'ol', items }); continue; }
    if (/^\s*>\s?/.test(line)) { const q = []; while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i += 1; } blocks.push({ type: 'quote', text: q.join(' ') }); continue; }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) { blocks.push({ type: 'hr' }); i += 1; continue; }
    if (!line.trim()) { i += 1; continue; }
    const para = [line]; i += 1;
    while (i < lines.length && lines[i].trim() && !/^(\s*```|#{1,4}\s|\s*[-*•]\s|\s*\d+[.)]\s|\s*>)/.test(lines[i])) { para.push(lines[i]); i += 1; }
    blocks.push({ type: 'p', text: para.join('\n') });
  }
  const last = blocks.length - 1;
  const cursor = (bi) => (streaming && bi === last ? <StreamCursor /> : null);
  return (
    <Box sx={{ fontSize: 14.5, lineHeight: 1.7, color: 'text.primary', '& > :first-of-type': { mt: 0 }, wordBreak: 'break-word' }}>
      {blocks.map((b, bi) => {
        const k = `b${bi}`;
        switch (b.type) {
          case 'code': return <Box key={k}><CodeBlock lang={b.lang} code={b.code} />{cursor(bi)}</Box>;
          case 'h': return <Typography key={k} sx={{ fontWeight: 600, fontSize: b.level <= 2 ? 17 : 15.5, mt: 1.75, mb: 0.5 }}>{inline(b.text, k)}{cursor(bi)}</Typography>;
          case 'ul': return <Box key={k} component="ul" sx={{ pl: 2.5, my: 0.75, '& li': { mb: 0.4 }, '& li::marker': { color: COLORS.primary } }}>{b.items.map((t, j) => <li key={j}>{inline(t, `${k}-${j}`)}{j === b.items.length - 1 && cursor(bi)}</li>)}</Box>;
          case 'ol': return <Box key={k} component="ol" sx={{ pl: 2.75, my: 0.75, '& li': { mb: 0.5, whiteSpace: 'pre-line' }, '& li::marker': { color: COLORS.primary, fontWeight: 600 } }}>{b.items.map((t, j) => <li key={j}>{inline(t, `${k}-${j}`)}{j === b.items.length - 1 && cursor(bi)}</li>)}</Box>;
          case 'quote': return <Box key={k} sx={{ borderLeft: `3px solid ${COLORS.primary}`, pl: 1.5, my: 1, color: 'text.secondary' }}>{inline(b.text, k)}{cursor(bi)}</Box>;
          case 'hr': return <Box key={k} component="hr" sx={{ border: 0, borderTop: '1px solid', borderColor: 'divider', my: 1.5 }} />;
          case 'table': return (
            <Box key={k} sx={{ my: 1.25, overflowX: 'auto' }}>
              <Box component="table" sx={{ borderCollapse: 'collapse', fontSize: 13.5, '& th, & td': { border: '1px solid', borderColor: 'divider', px: 1.25, py: 0.6, textAlign: 'left' }, '& th': { bgcolor: 'rgba(108,71,255,.06)', fontWeight: 600 } }}>
                <thead><tr>{b.head.map((c, j) => <th key={j}>{inline(c, `${k}h${j}`)}</th>)}</tr></thead>
                <tbody>{b.rows.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j}>{inline(c, `${k}r${ri}c${j}`)}</td>)}</tr>)}</tbody>
              </Box>
            </Box>
          );
          default: return <Typography key={k} component="p" sx={{ my: 0.75, fontSize: 'inherit', lineHeight: 'inherit', whiteSpace: 'pre-line' }}>{inline(b.text, k)}{cursor(bi)}</Typography>;
        }
      })}
      {streaming && !blocks.length && <StreamCursor />}
    </Box>
  );
}
