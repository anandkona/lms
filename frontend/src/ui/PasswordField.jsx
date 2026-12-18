/* A password box with a show/hide (eye) button. Drop-in for <TextField type="password" ...>. */
import React, { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';

export default function PasswordField({ slotProps, ...props }) {
  const [show, setShow] = useState(false);
  const eye = (
    <InputAdornment position="end">
      <IconButton size="small" edge="end" tabIndex={-1} onClick={() => setShow((s) => !s)} onMouseDown={(e) => e.preventDefault()} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
      </IconButton>
    </InputAdornment>
  );
  return <TextField {...props} type={show ? 'text' : 'password'} slotProps={{ ...slotProps, input: { ...(slotProps?.input || {}), endAdornment: eye } }} />;
}
