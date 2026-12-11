import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Avatar, Badge, Box, IconButton, InputAdornment, Menu, MenuItem, Select, TextField, Toolbar, Typography
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { COLORS } from '../../theme/theme';
import { SIDEBAR_WIDTH } from './Sidebar';

export default function Topbar({ onMenuClick, search, onSearchChange }) {
  const navigate = useNavigate();
  const [semester, setSemester] = useState('Current Semester');
  const [anchorEl, setAnchorEl] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem('lms_avatar') || '');
  const [userName, setUserName] = useState(() => localStorage.getItem('lms_name') || 'Anand');

  useEffect(() => {
    const sync = () => {
      setAvatarUrl(localStorage.getItem('lms_avatar') || '');
      setUserName(localStorage.getItem('lms_name') || 'Anand');
    };
    window.addEventListener('lms-profile-updated', sync);
    return () => window.removeEventListener('lms-profile-updated', sync);
  }, []);

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
        color: 'text.primary',
        width: { md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
        ml: { md: `${SIDEBAR_WIDTH}px` },
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexGrow: 1, maxWidth: 480 }}>
          <IconButton onClick={onMenuClick} sx={{ display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <TextField
            size="small"
            fullWidth
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search courses, exams, or resources..."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 6 } }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Select
            size="small"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            sx={{ display: { xs: 'none', sm: 'inline-flex' }, borderRadius: 2.5, fontSize: 13, fontWeight: 600 }}
          >
            <MenuItem value="Current Semester">Current Semester</MenuItem>
            <MenuItem value="Semester 5">Semester 5</MenuItem>
            <MenuItem value="Semester 6">Semester 6</MenuItem>
          </Select>

          <IconButton onClick={() => navigate('/messages')}>
            <Badge badgeContent={3} color="error">
              <NotificationsNoneIcon />
            </Badge>
          </IconButton>

          <Box
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', px: 1, py: 0.5, borderRadius: 2, '&:hover': { bgcolor: 'action.hover' } }}
          >
            <Avatar src={avatarUrl} sx={{ width: 34, height: 34, bgcolor: COLORS.primary, fontSize: 14, fontWeight: 700 }}>
              {userName[0]}
            </Avatar>
            <Typography variant="body2" fontWeight={700} sx={{ display: { xs: 'none', sm: 'block' } }}>{userName}</Typography>
            <KeyboardArrowDownIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          </Box>

          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <MenuItem onClick={() => { setAnchorEl(null); navigate('/profile'); }}>Profile</MenuItem>
            <MenuItem onClick={() => { setAnchorEl(null); navigate('/settings'); }}>Settings</MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
