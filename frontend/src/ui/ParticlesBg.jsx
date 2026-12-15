/* Particle background with constellation lines (particles.js style), drawn on one canvas.
   Dots drift and link to nearby dots; the mouse "grabs" nearby dots with brighter lines and
   a gentle pull; a click adds a few dots. Pauses when the tab is hidden; static when the
   user prefers reduced motion. */
import React, { useEffect, useRef } from 'react';

export default function ParticlesBg({ color = '255,255,255', linkDistance = 130, density = 9000, max = 130, sx }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0; let h = 0; let dpr = 1; let raf = 0; let running = true;
    let dots = [];
    const mouse = { x: -9999, y: -9999, on: false };
    const sm = { x: -9999, y: -9999 }; // smoothed cursor: glides after the real one, so dots never jerk

    const make = (x, y) => ({
      x: x ?? Math.random() * w, y: y ?? Math.random() * h,
      vx: 0, vy: 0, bx: (Math.random() - 0.5) * 0.22, by: (Math.random() - 0.5) * 0.22, // bx/by = the dot's own calm drift
      ring: 70 + Math.random() * 80, // the distance this dot settles at around the cursor, so dots never pile up
      r: 1 + Math.random() * 1.8, a: 0.45 + Math.random() * 0.5,
    });
    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width; h = rect.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.max(35, Math.min(max, Math.round((w * h) / density)));
      if (dots.length < want) dots = dots.concat(Array.from({ length: want - dots.length }, () => make()));
      else dots.length = want;
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const L = linkDistance; const L2 = L * L;
      // links between dots
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j]; const dx = a.x - b.x; const dy = a.y - b.y; const d2 = dx * dx + dy * dy;
          if (d2 < L2) {
            ctx.strokeStyle = `rgba(${color},${(1 - Math.sqrt(d2) / L) * 0.35})`;
            ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      // links to the mouse (grab)
      if (mouse.on) {
        const G = L * 1.45; const G2 = G * G;
        for (const p of dots) {
          const dx = p.x - sm.x; const dy = p.y - sm.y; const d2 = dx * dx + dy * dy;
          if (d2 < G2) {
            ctx.strokeStyle = `rgba(${color},${(1 - Math.sqrt(d2) / G) * 0.75})`;
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(sm.x, sm.y); ctx.stroke();
          }
        }
      }
      // dots
      for (const p of dots) {
        ctx.fillStyle = `rgba(${color},${p.a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    };

    const step = () => {
      if (mouse.on) { sm.x += (mouse.x - sm.x) * 0.06; sm.y += (mouse.y - sm.y) * 0.06; }
      for (const p of dots) {
        let ax = 0; let ay = 0;
        if (mouse.on) {
          /* soft spring towards the dot's own ring around the cursor: pulled in from outside, eased out from inside,
             fading to nothing at the edge of the 230 px range, so the cloud forms gently and never collapses */
          const dx = sm.x - p.x; const dy = sm.y - p.y; const d = Math.hypot(dx, dy);
          if (d < 230 && d > 0.5) { const f = ((d - p.ring) / 230) * 0.03 * (1 - d / 230); ax = (dx / d) * f; ay = (dy / d) * f; }
        }
        // ease velocity back towards the calm drift every frame (smooth start, smooth stop)
        p.vx += ax + (p.bx - p.vx) * 0.025; p.vy += ay + (p.by - p.vy) * 0.025;
        const sp = Math.hypot(p.vx, p.vy); if (sp > 0.6) { p.vx *= 0.6 / sp; p.vy *= 0.6 / sp; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }
      draw();
      if (running) raf = requestAnimationFrame(step);
    };

    const host = canvas.parentElement;
    // Listen on the window, so the cursor still works when page content sits on top of the canvas
    const onMove = (e) => { const r = canvas.getBoundingClientRect(); const was = mouse.on; mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (!was) { sm.x = mouse.x; sm.y = mouse.y; } mouse.on = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= r.width && mouse.y <= r.height; };
    const onLeave = () => { mouse.on = false; };
    const onClick = (e) => {
      if (e.target.closest('input,button,a,label,[role=button],.MuiPaper-root')) return; // not when using the form
      const r = canvas.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      for (let k = 0; k < 4; k++) dots.push(make(e.clientX - r.left + (Math.random() - 0.5) * 20, e.clientY - r.top + (Math.random() - 0.5) * 20));
      if (dots.length > max + 40) dots.splice(0, dots.length - (max + 40));
      if (reduce) draw();
    };
    const onVis = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!reduce && !running) { running = true; raf = requestAnimationFrame(step); }
    };

    resize();
    const ro = new ResizeObserver(() => { resize(); if (reduce) draw(); });
    ro.observe(host);
    window.addEventListener('mousemove', onMove); document.documentElement.addEventListener('mouseleave', onLeave); window.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', onVis);
    if (reduce) draw(); else raf = requestAnimationFrame(step);

    return () => {
      running = false; cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener('mousemove', onMove); document.documentElement.removeEventListener('mouseleave', onLeave); window.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [color, linkDistance, density, max]);

  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'block', pointerEvents: 'none', ...sx }} />;
}
