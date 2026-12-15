/* Animation kit built on Framer Motion: page transitions, scroll reveals,
   staggered grids, count-up numbers and hover-lift cards.
   Everything respects the user's "reduce motion" setting. */
import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { Paper } from '@mui/material';

export const MPaper = motion.create(Paper);
export const ease = [0.22, 1, 0.36, 1];

/* Whole-page enter/exit, keyed by route in DashboardLayout. */
export function PageTransition({ children }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease }}
    >
      {children}
    </motion.div>
  );
}

/* Fades content up when it scrolls into view. */
export function Reveal({ children, delay = 0, y = 18, style }) {
  const reduce = useReducedMotion();
  return (
    <motion.div style={style} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay, ease }}>
      {children}
    </motion.div>
  );
}

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };
export const rise = { hidden: { opacity: 0, y: 20, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease } } };

/* Animates a number from 0 to its value; keeps any prefix/suffix such as "%" or "₹". */
export function CountUp({ value, duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const text = String(value ?? '');
  const m = text.match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/);
  const [shown, setShown] = useState(m && !reduce ? m[1] + '0' + m[3] : text);
  useEffect(() => {
    if (!m || reduce) { setShown(text); return undefined; }
    if (!inView) return undefined;
    const target = parseFloat(m[2].replace(/,/g, ''));
    const decimals = (m[2].split('.')[1] || '').length;
    const grouped = m[2].includes(',');
    const c = animate(0, target, {
      duration, ease,
      onUpdate: (v) => {
        const n = decimals ? v.toFixed(decimals) : Math.round(v);
        setShown(m[1] + (grouped ? Number(n).toLocaleString('en-IN') : n) + m[3]);
      },
    });
    return () => c.stop();
  }, [text, inView, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref}>{shown}</span>;
}

/* A number that tweens whenever it changes (used by the progress ring). */
export function useTween(value, duration = 1) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) { setV(value); return undefined; }
    const c = animate(v, value, { duration, ease, onUpdate: setV });
    return () => c.stop();
  }, [value, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/* Hover-lift + press feedback for any card. */
export const hoverLift = {
  whileHover: { y: -5, boxShadow: '0 18px 36px rgba(30,21,56,.14)' },
  whileTap: { scale: 0.985 },
  transition: { type: 'spring', stiffness: 320, damping: 24 },
};
