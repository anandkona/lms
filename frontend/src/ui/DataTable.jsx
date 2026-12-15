import React, { useMemo, useState } from 'react';
import { Box, Button, InputAdornment, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TablePagination, TableRow, TableSortLabel, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';
import { Empty } from './kit';

export function downloadCsv(name, header, data) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [header.map(esc).join(','), ...data.map((r) => r.map(esc).join(','))].join('\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), download: name });
  a.click(); URL.revokeObjectURL(a.href);
}

/* Searchable, filterable, sortable, paginated table with CSV export.
   columns: [{ key, label, render?(row), value?(row) for sort/search/export, align?, width? }]
   filters: [{ key, label, options:[{value,label}] | string[], value?(row) }] */
export default function DataTable({ title, columns, rows, filters = [], actions, toolbar, exportName, empty, pageSize = 10, dense, onRowClick }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState({});
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(pageSize);

  const val = (c, r) => (c.value ? c.value(r) : r[c.key]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => filters.every((fl) => !f[fl.key] || String(fl.value ? fl.value(r) : r[fl.key]) === String(f[fl.key])));
    if (needle) out = out.filter((r) => columns.some((c) => String(val(c, r) ?? '').toLowerCase().includes(needle)));
    if (sort.key) {
      const c = columns.find((x) => x.key === sort.key);
      out = [...out].sort((a, b) => { const x = val(c, a), y = val(c, b); const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }); return sort.dir === 'asc' ? r : -r; });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, f, sort, columns, filters]);

  const visible = shown.slice(page * size, page * size + size);
  const snoCol = { key: '__sno', label: 'S.No', nosort: true, render: (_r, idx) => page * size + idx + 1 };
  const cols = actions ? [snoCol, ...columns, { key: '__actions', label: 'Actions', align: 'right', render: actions, nosort: true }] : [snoCol, ...columns];

  return (
    <Paper sx={{ p: 2.5 }}>
      <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap" mb={2}>
        {title && <Typography variant="h6" fontSize={17} sx={{ mr: 'auto' }}>{title}</Typography>}
        <TextField size="small" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} sx={{ minWidth: 200, flex: title ? '0 1 260px' : 1, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }} />
        {filters.map((fl) => (
          <TextField key={fl.key} select size="small" label={fl.label} value={f[fl.key] ?? ''} onChange={(e) => { setF({ ...f, [fl.key]: e.target.value }); setPage(0); }}
            slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
            sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
            <MenuItem value="">All</MenuItem>
            {fl.options.filter((o) => o != null && o !== '' && (typeof o !== 'object' || o.value != null)).map((o) => { const v = typeof o === 'object' ? o.value : o, l = typeof o === 'object' ? o.label : o; return <MenuItem key={v} value={v}>{l}</MenuItem>; })}
          </TextField>
        ))}
        {exportName && (
          <Button variant="outlined" size="small" startIcon={<DownloadIcon />} onClick={() => downloadCsv(`${exportName}.csv`, columns.map((c) => c.label), shown.map((r) => columns.map((c) => val(c, r))))}>Export</Button>
        )}
        {toolbar}
      </Box>
      {shown.length ? (
        <Box sx={{ overflowX: 'auto', overflowY: 'auto', minHeight: 280, maxHeight: 380, scrollbarWidth: 'thin', '&::-webkit-scrollbar': { width: 7, height: 7 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(108,71,255,.35)', borderRadius: 4 }, '&::-webkit-scrollbar-track': { bgcolor: 'action.hover' } }}>
          <Table stickyHeader size={dense ? 'small' : 'medium'} sx={{ '& td, & th': { py: dense ? 0.8 : 1.2 }, '& thead th': { bgcolor: 'background.paper' } }}>
            <TableHead>
              <TableRow>
                {cols.map((c) => (
                  <TableCell key={c.key} align={c.align} sx={{ fontWeight: 600, color: 'text.secondary', bgcolor: 'action.hover', whiteSpace: 'normal', lineHeight: 1.3, width: c.width }}>
                    {c.nosort || c.render && !c.value && c.key.startsWith('_') ? c.label : (
                      <TableSortLabel active={sort.key === c.key} direction={sort.key === c.key ? sort.dir : 'asc'} onClick={() => setSort({ key: c.key, dir: sort.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc' })}>{c.label}</TableSortLabel>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((r, i) => (
                <TableRow key={r.id ?? i} hover onClick={onRowClick ? () => onRowClick(r) : undefined} sx={onRowClick ? { cursor: 'pointer' } : undefined}>
                  {cols.map((c) => {
                    const v = c.render ? c.render(r, i) : val(c, r) ?? '—';
                    // short values stay on one line; long text wraps so the table fits without scrolling
                    const short = c.nowrap || (typeof v !== 'object' && String(v).length <= 22);
                    return <TableCell key={c.key} align={c.align} onClick={c.key === '__actions' ? (e) => e.stopPropagation() : undefined} sx={{ whiteSpace: short ? 'nowrap' : 'normal', overflowWrap: 'break-word' }}>{v}</TableCell>;
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      ) : <Empty text={empty || 'No records match.'} />}
      {shown.length > size && (
        <TablePagination component="div" count={shown.length} page={page} rowsPerPage={size} onPageChange={(e, p) => setPage(p)}
          onRowsPerPageChange={(e) => { setSize(+e.target.value); setPage(0); }} rowsPerPageOptions={[10, 25, 50]} />
      )}
    </Paper>
  );
}
