/* Catches a crash inside one page so the rest of the app (menu, top bar) keeps working,
   instead of the whole screen going blank. Reset by changing `resetKey` (the page path). */
import React from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[page crashed]', error, info?.componentStack); // eslint-disable-line no-console
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 8, px: 2 }}>
        <Paper sx={{ p: 4, maxWidth: 520, textAlign: 'center' }}>
          <ErrorOutlineIcon sx={{ fontSize: 44, color: 'error.main' }} />
          <Typography sx={{ fontSize: 19, fontWeight: 600, mt: 1 }}>This page could not be shown</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Something on this page went wrong. Your data is safe. Try reloading, or go back to the dashboard.
          </Typography>
          <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1.5, fontFamily: 'monospace', wordBreak: 'break-word' }}>
            {String(this.state.error?.message || this.state.error).slice(0, 200)}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mt: 2.5 }}>
            <Button variant="contained" onClick={() => window.location.reload()}>Reload</Button>
            <Button onClick={() => { this.setState({ error: null }); this.props.onHome?.(); }}>Go to dashboard</Button>
          </Box>
        </Paper>
      </Box>
    );
  }
}
