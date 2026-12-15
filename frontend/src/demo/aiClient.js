/* Live AI client. Calls the AI provider the platform owner set in Platform Settings (AI group); every caller keeps
   the built-in engine (aiEngine.js / built-in answers) as the fallback, so features still work when AI is
   switched off, when the provider is busy or rate-limited, or when it returns something unusable.
   Default provider: Pollinations, a free OpenAI-compatible model that needs no API key. */
import { LIVE, db } from './db';
import { csrfFetch } from '../services/api';

const DEFAULTS = { 'ai.enabled': 'true', 'ai.api_url': 'https://text.pollinations.ai/openai', 'ai.model': 'openai', 'ai.api_key': '', 'ai.share_student_data': 'true' };
const setting = (key) => {
  const row = (db().platform_settings || []).find((s) => s.key === key);
  return row && row.value !== undefined ? String(row.value).trim() : DEFAULTS[key];
};
export function aiConfig() {
  return {
    enabled: setting('ai.enabled') !== 'false',
    url: setting('ai.api_url') || DEFAULTS['ai.api_url'],
    model: setting('ai.model') || DEFAULTS['ai.model'],
    key: setting('ai.api_key'),
    shareStudentData: setting('ai.share_student_data') !== 'false',
  };
}

let lastSource = 'fallback';
/* 'live' when the last AI answer came from the provider, 'fallback' when it came from the built-in engine */
export const lastAiSource = () => lastSource;
export const markSource = (s) => { lastSource = s; };

/* Live mode: every AI call goes to our PHP API (/api/ai/chat), which calls the provider with the key kept on the
   server and checks the daily limit. (The provider refuses calls made directly from web pages.)
   Demo mode (no backend): the page calls the provider directly. */
function endpoint(cfg, body) {
  if (LIVE) return { url: '/api/ai/chat', live: true, init: { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } };
  return { url: cfg.url, init: { headers: { 'Content-Type': 'application/json', ...(cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {}) }, body: JSON.stringify({ model: cfg.model, ...body }) } };
}

/* The free tier refuses calls that come too close together, so calls are spaced out,
   and after a failure live calls are skipped for a short while instead of waiting on each one. */
const MIN_GAP_MS = 4000;
let lastCallAt = 0;
let coolDownUntil = 0;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/* Sends chat messages; returns the reply text, or null when AI is off, sharing is not allowed, or the call fails.
   studentData: true when the messages contain text a student wrote (answers, resume). */
export async function aiChat(messages, { temperature = 0.4, maxTokens = 900, studentData = false, timeoutMs = 25000 } = {}) {
  const cfg = aiConfig();
  if (!cfg.enabled || (studentData && !cfg.shareStudentData) || Date.now() < coolDownUntil) return null;
  const wait = lastCallAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await pause(wait);
  lastCallAt = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const { url, init, live } = endpoint(cfg, { messages, temperature, max_tokens: maxTokens });
    const res = await (live ? csrfFetch : fetch)(url, { method: 'POST', signal: ctrl.signal, ...init });
    if (!res.ok) throw new Error(`AI provider returned ${res.status}`);
    const data = await res.json();
    const text = LIVE ? data?.text : data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) throw new Error('Empty AI reply');
    return text.trim();
  } catch (e) {
    coolDownUntil = Date.now() + 20000;
    console.warn('[AI] provider unavailable, using built-in answers:', e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* Asks for JSON and parses it (tolerates ```json fences and text around the object). Returns null on any failure. */
export async function aiJson(system, user, opts) {
  const text = await aiChat([{ role: 'system', content: `${system}\nReply with valid JSON only, no markdown, no commentary.` }, { role: 'user', content: user }], opts);
  if (!text) return null;
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = cleaned.search(/[[{]/);
  if (start < 0) return null;
  const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
}

/* Streams a chat reply (OpenAI-compatible server-sent events): onToken(textSoFar) runs as words arrive.
   Returns the full text, or null when AI is off / unavailable (the caller then streams its built-in answer).
   signal: an AbortSignal so the user can press Stop. */
export async function aiStream(messages, { onToken, signal, temperature = 0.5, maxTokens = 1200, studentData = false, timeoutMs = 30000 } = {}) {
  const cfg = aiConfig();
  if (!cfg.enabled || (studentData && !cfg.shareStudentData) || Date.now() < coolDownUntil) return null;
  const wait = lastCallAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await pause(wait);
  lastCallAt = Date.now();
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  signal?.addEventListener('abort', stop);
  let timer = setTimeout(stop, timeoutMs); // until the first words arrive
  let text = '';
  try {
    const { url, init, live } = endpoint(cfg, { messages, temperature, max_tokens: maxTokens, stream: true });
    const res = await (live ? csrfFetch : fetch)(url, { method: 'POST', signal: ctrl.signal, ...init });
    if (!res.ok || !res.body) throw new Error(`AI provider returned ${res.status}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(timer); timer = setTimeout(stop, 20000); // a stalled stream is stopped too
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const line of lines) {
        const l = line.trim();
        if (!l.startsWith('data:')) continue;
        const payload = l.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const piece = JSON.parse(payload)?.choices?.[0]?.delta?.content;
          if (piece) { text += piece; onToken?.(text); }
        } catch { /* partial line: ignore */ }
      }
    }
    if (!text.trim()) throw new Error('Empty AI reply');
    markSource('live');
    return text;
  } catch (e) {
    if (signal?.aborted) { markSource('live'); return text; } // stopped by the user: keep what arrived
    if (text.trim()) { markSource('live'); return text; } // cut off mid-way: keep the part we have
    coolDownUntil = Date.now() + 20000;
    console.warn('[AI] provider unavailable, using built-in answers:', e.message);
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/* Types out a ready-made answer in small chunks so built-in answers appear the same way as live ones. */
export async function typeOut(text, onToken, signal) {
  const parts = String(text).match(/\S+\s*|\s+/g) || [];
  let out = '';
  for (let i = 0; i < parts.length; i += 2) {
    if (signal?.aborted) break;
    out += parts.slice(i, i + 2).join('');
    onToken?.(out);
    await pause(18 + Math.random() * 28);
  }
  return out;
}
