/* The body of the Forgot password page (pages/ForgotPassword.jsx): account → code from e-mail → new password → done.
   Talks to /api/auth/recovery/*. The code is only ever in the e-mail; this screen sees it only as typed. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import { AnimatePresence, motion } from 'framer-motion';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import LockResetIcon from '@mui/icons-material/LockReset';
import CheckIcon from '@mui/icons-material/Check';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import api, { initCsrf } from '../services/api';
import { snack } from './snackbar';
import { confetti } from './confetti';

const STEPS = [['Account', MailOutlineIcon], ['Verify', MarkEmailReadOutlinedIcon], ['New password', LockResetIcon]];
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
const post = async (path, body) => {
  try { await initCsrf(); return (await api.post(`/auth/recovery/${path}`, body)).data; }
  catch (e) { const d = e?.response?.data; throw Object.assign(new Error(d?.error || 'Cannot reach the server. Check your connection and try again.'), { data: d || {} }); }
};
const GRADIENT = 'linear-gradient(135deg, #818CF8 0%, #4F46E5 55%, #4338CA 100%)';

/* three connected steps; the finished ones are ticked, the current one glows */
function StepRail({ active }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }} role="list" aria-label="Progress">
      {STEPS.map(([label, Icon], i) => {
        const done = i < active, now = i === active;
        return (
          <React.Fragment key={label}>
            <Box role="listitem" aria-current={now ? 'step' : undefined} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75, width: 64, flexShrink: 0 }}>
              <Box sx={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', transition: 'all .35s ease', color: done || now ? '#fff' : 'text.disabled',
                background: done || now ? GRADIENT : 'transparent', border: '2px solid', borderColor: done || now ? 'transparent' : 'divider',
                boxShadow: now ? '0 0 0 5px rgba(79,70,229,.18), 0 8px 18px rgba(79,70,229,.35)' : 'none', '& svg': { fontSize: 18 } }}>
                {done ? <CheckIcon /> : <Icon />}
              </Box>
              <Typography sx={{ fontSize: 11.5, fontWeight: now ? 700 : 500, color: now ? 'primary.main' : 'text.secondary', textAlign: 'center', lineHeight: 1.2 }}>{label}</Typography>
            </Box>
            {i < STEPS.length - 1 && <Box sx={{ flex: 1, height: 3, mt: '17px', mx: 0.5, borderRadius: 2, bgcolor: 'divider', overflow: 'hidden' }}>
              <Box sx={{ height: '100%', width: i < active ? '100%' : '0%', background: GRADIENT, transition: 'width .5s ease' }} />
            </Box>}
          </React.Fragment>
        );
      })}
    </Box>
  );
}

/* step header: icon badge on the left, title and one line of help beside it */
function Head({ icon, title, children }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Box component={motion.div} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        sx={{ width: 46, height: 46, flexShrink: 0, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: '#fff', background: GRADIENT, boxShadow: '0 8px 18px rgba(79,70,229,.3)', '& svg': { fontSize: 24 } }}>{icon}</Box>
      <Box minWidth={0}>
        <Typography component="h1" sx={{ fontSize: { xs: 18, sm: 19.5 }, fontWeight: 700, lineHeight: 1.25 }}>{title}</Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.4 }}>{children}</Typography>
      </Box>
    </Box>
  );
}

/* six separate boxes: type, paste, backspace and arrow keys all behave like a one-time-code field */
function OtpBoxes({ value, onChange, disabled, error }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');
  const focus = (i) => refs.current[Math.max(0, Math.min(5, i))]?.focus();
  useEffect(() => { refs.current[Math.min(value.length, 5)]?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const put = (text, at) => { const next = (value.slice(0, at) + text).replace(/\D/g, '').slice(0, 6); onChange(next); focus(next.length >= 6 ? 5 : next.length); };
  return (
    <Box component={motion.div} animate={error ? { x: [0, -9, 9, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.4 }} role="group" aria-label="6-digit code"
      onPaste={(e) => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (t) { e.preventDefault(); put(t, 0); } }}
      sx={{ display: 'flex', gap: { xs: 0.75, sm: 1.25 }, justifyContent: 'center' }}>
      {digits.map((d, i) => (
        <Box key={i} component="input" ref={(el) => { refs.current[i] = el; }} value={d} disabled={disabled} inputMode="numeric" pattern="[0-9]*" aria-label={`Digit ${i + 1} of 6`} autoComplete={i === 0 ? 'one-time-code' : 'off'}
          onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); if (!v) { onChange(value.slice(0, i) + value.slice(i + 1)); return; } put(v, i); }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !d) focus(i - 1); else if (e.key === 'ArrowLeft') focus(i - 1); else if (e.key === 'ArrowRight') focus(i + 1); }}
          onFocus={(e) => e.target.select()}
          sx={{ width: { xs: 40, sm: 44 }, height: { xs: 46, sm: 50 }, textAlign: 'center', fontSize: 22, fontWeight: 700, fontFamily: 'inherit', borderRadius: 2.5, outline: 'none', p: 0,
            border: '1.5px solid', borderColor: error ? 'error.main' : d ? 'primary.main' : 'tint.line', bgcolor: d ? 'tint.soft' : 'background.paper', color: 'text.primary', transition: 'all .15s',
            '&:focus': { borderColor: 'primary.main', boxShadow: '0 0 0 4px rgba(79,70,229,.2)' }, '&:disabled': { opacity: 0.6 } }} />
      ))}
    </Box>
  );
}

/* time left on the code, as a ring that empties */
function Ring({ left, total }) {
  const r = 13, c = 2 * Math.PI * r, frac = Math.max(0, Math.min(1, left / total));
  return (
    <Box sx={{ position: 'relative', width: 32, height: 32, flexShrink: 0 }} role="timer" aria-label={`Code expires in ${mmss(left)}`}>
      <svg width="32" height="32" viewBox="0 0 32 32" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="16" cy="16" r={r} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="3" />
        <circle cx="16" cy="16" r={r} fill="none" stroke={left < 60 ? '#DC2626' : '#4F46E5'} strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: 'stroke-dashoffset 1s linear, stroke .3s' }} />
      </svg>
      
    </Box>
  );
}

const STRENGTH = [['Too short', '#9A9EB5'], ['Weak', '#DC2626'], ['Fair', '#D97706'], ['Good', '#2563EB'], ['Strong', '#16A34A']];
const strengthOf = (p) => (p ? [p.length >= 8, /[A-Za-z]/.test(p) && /\d/.test(p), p.length >= 12, /[^A-Za-z0-9]/.test(p) && /[A-Z]/.test(p)].filter(Boolean).length : 0);

function Rule({ ok, children }) {
  return <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: 99, fontSize: 12, fontWeight: 500, transition: 'all .2s', bgcolor: ok ? 'rgba(22,163,74,.14)' : 'action.hover', color: ok ? 'success.main' : 'text.secondary' }}>{ok ? <CheckIcon sx={{ fontSize: 14 }} /> : <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor', opacity: 0.5, mx: '4px' }} />}{children}</Box>;
}

const STEP_H = { xs: 308, sm: 296 }; // every step has the same height, so the card does not jump between steps
const slide = { initial: { opacity: 0, x: 28 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -28 }, transition: { duration: 0.25 } };

export default function PasswordRecovery({ loginId = '', collegeCode = '', onClose, onDone }) {
  const [step, setStep] = useState('find'); // find | code | password | done
  const [identifier, setIdentifier] = useState(loginId || '');
  const [college, setCollege] = useState(collegeCode || '');
  const [needCollege, setNeedCollege] = useState(false);
  const [token, setToken] = useState('');
  const [masked, setMasked] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const [lifetime, setLifetime] = useState(600);
  const [resendAt, setResendAt] = useState(0);
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(0); // bumps on every wrong code, to shake the boxes
  const [resetToken, setResetToken] = useState('');
  const [pwd, setPwd] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fatal, setFatal] = useState(false); // the e-mail service itself is not set up
  const [now, setNow] = useState(Date.now());
  const [loginAfter, setLoginAfter] = useState('');
  const done = useRef(null);
  const tried = useRef('');

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => () => clearTimeout(done.current), []);

  const left = Math.max(0, Math.round((expiresAt - now) / 1000));
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const isRoll = identifier.trim() !== '' && !identifier.includes('@');
  const active = { find: 0, code: 1, password: 2, done: 3 }[step];
  const rules = useMemo(() => ({ len: pwd.length >= 8, mix: /[A-Za-z]/.test(pwd) && /\d/.test(pwd), match: pwd !== '' && pwd === again }), [pwd, again]);
  const score = strengthOf(pwd);

  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e) {
      setError(e.message);
      if (e.data?.mail_not_configured) setFatal(true);
      if (e.data?.need_college_code) setNeedCollege(true);
      if (e.data?.retry_after) setResendAt(Date.now() + e.data.retry_after * 1000);
      if (e.data?.expired) setStep('find');
      if (step === 'code') setWrong((n) => n + 1);
    } finally { setBusy(false); }
  };
  const take = (d) => { setToken(d.token); setMasked(d.masked); setLifetime(d.expires_in); setExpiresAt(Date.now() + d.expires_in * 1000); setResendAt(Date.now() + d.resend_after * 1000); setCode(''); tried.current = ''; setStep('code'); };

  const send = () => run(async () => { take(await post('start', { identifier: identifier.trim(), college_code: college.trim() })); });
  const resend = () => run(async () => { take(await post('resend', { token })); snack({ type: 'info', title: 'New code sent', message: `Check ${masked}. The earlier code no longer works.` }); });
  const verify = () => run(async () => {
    const d = await post('verify', { token, code });
    setResetToken(d.reset_token); setStep('password');
    snack({ type: 'success', title: 'Verified', message: 'Your code is correct. Now choose a new password.' });
  });
  const finish = (id) => { clearTimeout(done.current); onDone?.(id || loginAfter); onClose?.(); };
  const reset = () => run(async () => {
    const d = await post('reset', { reset_token: resetToken, password: pwd, confirm: again });
    setLoginAfter(d.login_id); setStep('done'); confetti({ count: 90, origin: { x: 0.5, y: 0.3 } });
    snack({ type: 'success', title: 'Password changed', message: 'Sign in with your new password.' });
    done.current = setTimeout(() => finish(d.login_id), 5000);
  });

  /* the 6th digit starts the check by itself (once per code) */
  useEffect(() => { if (step === 'code' && code.length === 6 && !busy && left > 0 && tried.current !== code) { tried.current = code; verify(); } }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => { e.preventDefault(); if (busy) return; if (step === 'find') send(); else if (step === 'code') verify(); else if (step === 'password') reset(); };
  const field = { '& .MuiOutlinedInput-root': { borderRadius: 2.5 } };
  const spin = busy ? <CircularProgress size={16} color="inherit" /> : null;
  const cta = { minHeight: 44, borderRadius: 2.5, fontWeight: 600, fontSize: 15, background: GRADIENT, boxShadow: '0 10px 22px rgba(79,70,229,.32)', color: '#fff', '&:hover': { background: GRADIENT, filter: 'brightness(1.06)' }, '&.Mui-disabled': { background: 'action.disabledBackground', boxShadow: 'none', color: 'text.disabled' } };

  return (
    <Box>
      {step !== 'done' && <StepRail active={active} />}
      {error && <Alert severity={fatal ? 'warning' : 'error'} role="alert" sx={{ mb: 2, borderRadius: 2.5 }}>{error}</Alert>}
      <Box component="form" noValidate onSubmit={submit} sx={{ minHeight: STEP_H, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <AnimatePresence mode="wait" initial={false}>
          {step === 'find' && (
            <Box key="find" component={motion.div} {...slide} display="grid" gap={1.5}>
              <Head icon={<MailOutlineIcon />} title="Forgot your password?">Tell us who you are and we will email you a 6-digit code.</Head>
              <TextField autoFocus size="small" label="Email address or roll number" value={identifier} onChange={(e) => { setIdentifier(e.target.value); setError(''); setNeedCollege(false); }} autoComplete="username" sx={field}
                helperText="Staff use their registered email. Students use their roll number."
                slotProps={{ input: { startAdornment: <InputAdornment position="start">{isRoll ? <BadgeOutlinedIcon fontSize="small" /> : <MailOutlineIcon fontSize="small" />}</InputAdornment> } }} />
              {(isRoll || needCollege) && <TextField size="small" label={needCollege ? 'College code (required)' : 'College code (optional)'} value={college} error={needCollege && !college.trim()} onChange={(e) => setCollege(e.target.value.toUpperCase().slice(0, 10))} sx={field}
                helperText={needCollege ? 'More than one college uses this roll number. Enter your college code to continue.' : 'Only if your college gave you one. Leave empty if you are not sure.'} />}
              <Button type="submit" variant="contained" disabled={busy || !identifier.trim() || fatal} startIcon={spin} sx={cta}>{busy ? 'Sending…' : 'Send code'}</Button>
            </Box>
          )}

          {step === 'code' && (
            <Box key="code" component={motion.div} {...slide} display="grid" gap={1.5}>
              <Head icon={<MarkEmailReadOutlinedIcon />} title="Check your email">If an account matches, a code was sent to <b>{masked}</b>. Check spam too.</Head>
              <OtpBoxes value={code} onChange={(v) => { setCode(v); setError(''); }} disabled={busy} error={Boolean(error) && wrong > 0} key={wrong} />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mt: -0.5 }}>
                <Ring left={left} total={lifetime} />
                <Typography variant="body2" sx={{ lineHeight: 1.3, fontSize: 13 }}>{left > 0 ? <>Code valid for <b>{mmss(left)}</b> · works once</> : <b>The code has expired. Ask for a new one.</b>}</Typography>
              </Box>
              <Button type="submit" variant="contained" disabled={busy || code.length !== 6 || left === 0} startIcon={spin} sx={cta}>{busy ? 'Checking…' : 'Verify code'}</Button>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <Button size="small" disabled={busy || wait > 0} onClick={resend}>{wait > 0 ? `Resend code in ${mmss(wait)}` : 'Resend code'}</Button>
                <Link component="button" type="button" underline="hover" sx={{ fontSize: 13 }} onClick={() => { setStep('find'); setError(''); setCode(''); }}>Use a different account</Link>
              </Box>
            </Box>
          )}

          {step === 'password' && (
            <Box key="password" component={motion.div} {...slide} display="grid" gap={1.25}>
              <Head icon={<LockResetIcon />} title="Set a new password">Choose something you have not used before.</Head>
              <TextField autoFocus size="small" label="New password" type={show ? 'text' : 'password'} value={pwd} onChange={(e) => { setPwd(e.target.value); setError(''); }} autoComplete="new-password" sx={field}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><LockOutlinedIcon fontSize="small" /></InputAdornment>,
                  endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShow((x) => !x)} aria-label={show ? 'Hide passwords' : 'Show passwords'}>{show ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> } }} />
              <Box aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mt: -0.25 }}>
                <Box sx={{ display: 'flex', gap: 0.5, flex: 1 }}>{[1, 2, 3, 4].map((n) => <Box key={n} sx={{ flex: 1, height: 5, borderRadius: 3, bgcolor: n <= score ? STRENGTH[score][1] : 'action.selected', transition: 'background-color .25s' }} />)}</Box>
                <Typography variant="caption" sx={{ minWidth: 64, textAlign: 'right', color: pwd ? STRENGTH[score][1] : 'text.secondary', fontWeight: 600 }}>{pwd ? STRENGTH[score][0] : 'Strength'}</Typography>
              </Box>
              <TextField size="small" label="Confirm password" type={show ? 'text' : 'password'} value={again} onChange={(e) => { setAgain(e.target.value); setError(''); }} autoComplete="new-password" sx={field}
                error={again !== '' && pwd !== again} helperText={again !== '' && pwd !== again ? 'The two passwords do not match' : undefined}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><LockOutlinedIcon fontSize="small" /></InputAdornment>, endAdornment: again && pwd === again ? <InputAdornment position="end"><CheckIcon fontSize="small" color="success" /></InputAdornment> : undefined } }} />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}><Rule ok={rules.len}>8+ characters</Rule><Rule ok={rules.mix}>Letters + numbers</Rule><Rule ok={rules.match}>Match</Rule></Box>
              <Button type="submit" variant="contained" disabled={busy || !(rules.len && rules.mix && rules.match)} startIcon={spin} sx={{ ...cta, mt: 0.5 }}>{busy ? 'Saving…' : 'Reset password'}</Button>
            </Box>
          )}

          {step === 'done' && (
            <Box key="done" component={motion.div} {...slide} textAlign="center" py={1}>
              <Box component={motion.div} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                sx={{ width: 84, height: 84, mx: 'auto', mb: 2, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff', background: 'linear-gradient(135deg,#34D399,#16A34A)', boxShadow: '0 14px 30px rgba(22,163,74,.38)' }}><CheckIcon sx={{ fontSize: 46 }} /></Box>
              <Typography component="h1" sx={{ fontSize: { xs: 22, sm: 24 }, fontWeight: 700 }}>Password changed</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>You can now sign in with your new password.</Typography>
              <Button variant="contained" sx={{ ...cta, mt: 2.5, minWidth: 200 }} onClick={() => finish()}>Back to sign in</Button>
              <Typography variant="caption" color="text.secondary" display="block" mt={1.25}>Taking you there in a few seconds…</Typography>
            </Box>
          )}
        </AnimatePresence>
      </Box>
      {step !== 'done' && <Box sx={{ textAlign: 'center', mt: 2.5 }}><Link component="button" type="button" underline="hover" sx={{ fontSize: 14 }} onClick={onClose}>← Back to sign in</Link></Box>}
    </Box>
  );
}
