/* One search box for the whole app: as you type, it suggests matching words from the data being searched. */
import React, { useMemo } from 'react';
import { Autocomplete, InputAdornment, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

const MAX = 8;
/* words that contain what was typed: those starting with it first, then the shorter ones */
export function matches(values, typed) {
  const q = typed.trim().toLowerCase();
  if (!q) return [];
  const seen = new Map();
  for (const v of values) {
    const t = typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
    if (t && t !== '—' && t.length <= 70 && t.toLowerCase().includes(q)) seen.set(t.toLowerCase(), t);
  }
  const rank = (t) => (t.toLowerCase().startsWith(q) ? 0 : 1);
  return [...seen.values()].sort((a, b) => rank(a) - rank(b) || a.length - b.length || a.localeCompare(b)).slice(0, MAX);
}

/* values: a function returning every word that can be searched (only called once something is typed) */
export default function SearchBox({ value, onChange, values, placeholder = 'Search…', sx, fullWidth }) {
  const options = useMemo(() => (value.trim() ? matches(values(), value) : []), [value, values]);
  return (
    <Autocomplete freeSolo disableClearable size="small" fullWidth={fullWidth} sx={sx} options={options} filterOptions={(x) => x}
      inputValue={value} onInputChange={(e, v, reason) => { if (reason !== 'reset') onChange(v); }} onChange={(e, v) => onChange(v || '')}
      renderInput={(params) => (
        <TextField {...params} placeholder={placeholder} inputProps={{ ...params.inputProps, 'aria-label': placeholder }}
          InputProps={{ ...params.InputProps, startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
      )} />
  );
}
