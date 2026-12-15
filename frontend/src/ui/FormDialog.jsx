import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, FormHelperText, MenuItem, TextField, Typography } from '@mui/material';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { TIME_OPTIONS, time12 } from './time';
import { validateField, validateForm } from './validation';

/* Dialog built from a field list.
   field: { name, label, type: text|email|tel|url|number|date|datetime|time|select|multiselect|textarea|checkbox|tags|section,
            options, required, min, max, minLength, maxLength, pattern, patternMessage, integer, half, help }
   Every field is checked on submit (see ui/validation.js) and errors show under the field.
   validate(form) may return an extra error message for rules that involve several fields. */
export default function FormDialog({ open, title, fields, initial = {}, submitLabel = 'Save', onClose, onSubmit, maxWidth = 'sm', validate }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setForm(initial); setErrors({}); setError(''); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const blur = (fd) => { const msg = validateField(fd, form[fd.name], form); if (msg) setErrors((e) => ({ ...e, [fd.name]: msg })); };

  const submit = async (e) => {
    e.preventDefault();
    const { errors: errs, values } = validateForm(fields, form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError('Please fix the highlighted fields.');
      const first = fields.find((fd) => errs[fd.name]);
      document.querySelector(`[name="${first?.name}"]`)?.focus();
      return;
    }
    const msg = validate?.(values);
    if (msg) { setError(msg); return; }
    setBusy(true); setError('');
    try { await onSubmit(values); } catch (er) { setError(er.message); } finally { setBusy(false); }
  };

  const opts = (fd) => (fd.options || []).map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
  const input = (fd) => {
    const v = form[fd.name];
    const err = errors[fd.name];
    const common = { fullWidth: true, size: 'small', name: fd.name, label: fd.label, required: fd.required, error: Boolean(err), helperText: err || fd.help, value: v ?? '', onChange: (e) => set(fd.name, e.target.value), onBlur: () => blur(fd) };
    switch (fd.type) {
      case 'select': return <TextField select {...common}>{opts(fd).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>;
      case 'multiselect': return (
        <TextField select {...common} value={v || []} onChange={(e) => set(fd.name, e.target.value)}
          slotProps={{ select: { multiple: true, renderValue: (sel) => <Box display="flex" gap={0.5} flexWrap="wrap">{sel.map((s) => <Chip key={s} size="small" label={opts(fd).find((o) => o.value === s)?.label ?? s} />)}</Box> } }}>
          {opts(fd).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
      );
      case 'textarea': return <TextField {...common} multiline minRows={3} slotProps={{ htmlInput: { maxLength: fd.maxLength || 5000 } }} />;
      case 'checkbox': return (
        <Box>
          <FormControlLabel control={<Checkbox name={fd.name} checked={Boolean(v)} onChange={(e) => set(fd.name, e.target.checked)} />} label={fd.label} />
          {(err || fd.help) && <FormHelperText error={Boolean(err)} sx={{ mt: -0.5 }}>{err || fd.help}</FormHelperText>}
        </Box>
      );
      case 'tags': return <TextField {...common} value={Array.isArray(v) ? v.join(', ') : v ?? ''} onChange={(e) => set(fd.name, e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} helperText={err || fd.help || 'Separate with commas'} />;
      case 'file': return (
        <Box>
          <Button variant="outlined" component="label" fullWidth size="small" startIcon={<CloudUploadOutlinedIcon />} sx={{ justifyContent: 'flex-start', py: 1, textTransform: 'none' }}>
            {v ? 'Change ' : 'Upload '}{fd.label}
            <input hidden type="file" accept={fd.accept || '*/*'} onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const r = new FileReader();
              r.onload = () => set(fd.name, r.result);
              r.readAsDataURL(file);
            }} />
          </Button>
          {v && typeof v === 'string' && v.startsWith('data:image') && <Box component="img" src={v} alt={fd.label} sx={{ mt: 1, width: 44, height: 44, objectFit: 'cover', borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }} />}
          {(err || fd.help) && <FormHelperText error={Boolean(err)}>{err || fd.help}</FormHelperText>}
        </Box>
      );
      /* 12-hour time picker (value stays "HH:MM") */
      case 'time': {
        const list = TIME_OPTIONS.some((o) => o.value === v) || !v ? TIME_OPTIONS : [{ value: v, label: time12(v) }, ...TIME_OPTIONS];
        return <TextField select {...common} slotProps={{ select: { MenuProps: { PaperProps: { sx: { maxHeight: 300 } } } } }}>{list.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>;
      }
      case 'date': case 'number': return <TextField {...common} type={fd.type} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: fd.min, max: fd.max, step: fd.step } }} />;
      case 'email': return <TextField {...common} type="email" slotProps={{ htmlInput: { maxLength: 120, autoComplete: 'off' } }} />;
      case 'tel': return <TextField {...common} type="tel" slotProps={{ htmlInput: { maxLength: 14, inputMode: 'numeric' } }} />;
      case 'url': return <TextField {...common} type="url" placeholder="https://" />;
      case 'datetime': return <TextField {...common} type="datetime-local" value={(v || '').replace(' ', 'T')} onChange={(e) => set(fd.name, e.target.value.replace('T', ' '))} slotProps={{ inputLabel: { shrink: true } }} />;
      default: return <TextField {...common} type="text" slotProps={{ htmlInput: { maxLength: fd.maxLength || 200 } }} />;
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth={maxWidth}>
      <Box component="form" onSubmit={submit} noValidate>
        <DialogTitle sx={{ fontWeight: 600 }}>{title}</DialogTitle>
        <DialogContent dividers sx={{ maxHeight: '65vh', overflowY: 'auto', scrollbarWidth: 'thin', '&::-webkit-scrollbar': { width: 7 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(108,71,255,.35)', borderRadius: 4 }, '&::-webkit-scrollbar-track': { bgcolor: 'action.hover' } }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            {fields.map((fd, i) => (fd.type === 'section'
              ? <Typography key={fd.name} sx={{ gridColumn: '1 / -1', fontSize: 13, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase', color: 'primary.main', mt: i ? 1 : 0, pb: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}>{fd.label}</Typography>
              : <Box key={fd.name} sx={{ gridColumn: fd.half ? 'auto' : '1 / -1' }}>{input(fd)}</Box>))}
          </Box>
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy}>{submitLabel}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
