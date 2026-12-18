/* Shared parts for table cells: a short tag list and one tidy set of row actions. */
import React, { useState } from 'react';
import { Box, Button, Chip, IconButton, ListItemIcon, Menu, MenuItem, Popover, Tooltip, Typography } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';

/* The first `show` items on one line, then "+N more" which opens the full list. */
export function TagList({ items = [], show = 2, title = 'All items' }) {
  const [anchor, setAnchor] = useState(null);
  const list = items.filter(Boolean);
  if (!list.length) return <Typography variant="body2" color="text.secondary">—</Typography>;
  const tag = (t) => <Chip key={t} size="small" variant="outlined" label={t} sx={{ fontSize: 12, height: 24 }} />;
  return (
    <Box display="flex" alignItems="center" gap={0.75} whiteSpace="nowrap" onClick={(e) => e.stopPropagation()}>
      {list.slice(0, show).map(tag)}
      {list.length > show && (<>
        <Chip size="small" clickable label={`+${list.length - show} more`} title={list.slice(show).join(', ')} onClick={(e) => setAnchor(e.currentTarget)} sx={{ fontSize: 12, height: 24 }} />
        <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}>
          <Box p={1.5} maxWidth={320}><Typography variant="caption" color="text.secondary" display="block" mb={1}>{title} ({list.length})</Typography><Box display="flex" flexWrap="wrap" gap={0.75}>{list.map(tag)}</Box></Box>
        </Popover>
      </>)}
    </Box>
  );
}

/* primary: { label, onClick, icon?, variant? } stays visible; icons: always-visible icon buttons; more: the rest, under ⋮ */
export function RowActions({ primary, icons = [], more = [], name = 'this row' }) {
  const [anchor, setAnchor] = useState(null);
  const extra = more.filter(Boolean);
  return (
    <Box display="flex" alignItems="center" justifyContent="flex-end" gap={0.5} whiteSpace="nowrap">
      {primary && <Button size="small" variant={primary.variant || 'outlined'} startIcon={primary.icon} onClick={primary.onClick} sx={{ minWidth: 108, mr: 0.5 }}>{primary.label}</Button>}
      {icons.filter(Boolean).map((a) => <Tooltip key={a.label} title={a.label}><IconButton size="small" color={a.color || 'primary'} aria-label={a.label} onClick={a.onClick}>{a.icon}</IconButton></Tooltip>)}
      {/* one slot after the button on every row (icon, ⋮ or an empty space), so the buttons line up */}
      {extra.length > 0 ? <IconButton size="small" aria-label={`More actions for ${name}`} onClick={(e) => setAnchor(e.currentTarget)}><MoreVertIcon fontSize="small" /></IconButton>
        : icons.filter(Boolean).length === 0 && <Box aria-hidden width={30} />}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {extra.map((a) => <MenuItem key={a.label} onClick={() => { setAnchor(null); a.onClick(); }} sx={{ color: a.color }}>{a.icon && <ListItemIcon sx={{ color: 'inherit' }}>{a.icon}</ListItemIcon>}{a.label}</MenuItem>)}
      </Menu>
    </Box>
  );
}
