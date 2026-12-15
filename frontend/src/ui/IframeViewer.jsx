/* Embedded viewer: shows a page, video or document inside an <iframe>, with a
   loading shimmer, and an animated full-screen modal ("pop out"). */
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { createPortal } from 'react-dom';

/* Turns YouTube / Vimeo / Google Drive share links into their embeddable form. */
export function toEmbedUrl(url = '') {
  try {
    const u = new URL(url, window.location.origin);
    if (/youtube\.com$/.test(u.hostname.replace('www.', '')) && u.searchParams.get('v')) return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    if (u.hostname === 'youtu.be') return `https://www.youtube.com/embed${u.pathname}`;
    if (u.hostname.endsWith('vimeo.com') && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
    if (u.hostname === 'drive.google.com') return url.replace(/\/view.*$/, '/preview');
    return u.href;
  } catch { return url; }
}

function Frame({ src, srcDoc, title, height }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <Box sx={{ position: 'relative', height, bgcolor: '#1E1538', borderRadius: 'inherit', overflow: 'hidden' }}>
      {!loaded && <Box className="shimmer" sx={{ position: 'absolute', inset: 0 }} />}
      <motion.iframe
        key={src || srcDoc?.length}
        title={title}
        src={srcDoc ? undefined : src}
        srcDoc={srcDoc}
        onLoad={() => setLoaded(true)}
        initial={{ opacity: 0 }}
        animate={{ opacity: loaded ? 1 : 0 }}
        transition={{ duration: 0.35 }}
        sandbox={srcDoc ? 'allow-same-origin' : 'allow-scripts allow-same-origin allow-popups allow-forms allow-presentation'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        style={{ border: 0, width: '100%', height: '100%', display: 'block', background: '#fff' }}
      />
    </Box>
  );
}

export function IframeModal({ open, onClose, src, srcDoc, title }) {
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="iframe-modal" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, zIndex: 1400, background: 'rgba(20,12,40,.62)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            style={{ width: 'min(1100px, 100%)', height: 'min(86vh, 760px)', background: '#fff', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 30px 80px rgba(0,0,0,.35)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.2, borderBottom: '1px solid #E5EAF2' }}>
              <Typography fontWeight={600} noWrap flexGrow={1}>{title}</Typography>
              {src && !srcDoc && <Tooltip title="Open in new tab"><IconButton size="small" href={src} target="_blank" rel="noopener"><OpenInNewIcon fontSize="small" /></IconButton></Tooltip>}
              <Tooltip title="Close"><IconButton size="small" onClick={onClose}><CloseIcon fontSize="small" /></IconButton></Tooltip>
            </Box>
            <Box sx={{ flexGrow: 1 }}><Frame src={src} srcDoc={srcDoc} title={title} height="100%" /></Box>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* Inline viewer with a "pop out" button that opens the same content in the modal. */
export default function IframeViewer({ src, srcDoc, title = 'Viewer', height = 360 }) {
  const [full, setFull] = useState(false);
  const embed = srcDoc ? undefined : toEmbedUrl(src);
  return (
    <Box sx={{ position: 'relative', '&:hover .pop': { opacity: 1, transform: 'translateY(0)' } }}>
      <Frame src={embed} srcDoc={srcDoc} title={title} height={height} />
      <Tooltip title="Pop out">
        <IconButton className="pop" onClick={() => setFull(true)} sx={{ position: 'absolute', top: 10, right: 10, bgcolor: 'rgba(30,21,56,.75)', color: '#fff', opacity: 0, transform: 'translateY(-6px)', transition: 'all .25s', '&:hover': { bgcolor: '#6C47FF' } }}>
          <OpenInFullIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <IframeModal open={full} onClose={() => setFull(false)} src={embed} srcDoc={srcDoc} title={title} />
    </Box>
  );
}
