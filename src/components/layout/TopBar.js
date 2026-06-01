import React, { useState } from 'react';
import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import MenuIcon from '@mui/icons-material/Menu';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import SchoolIcon from '@mui/icons-material/School';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AssessmentIcon from '@mui/icons-material/Assessment';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import LoginIcon from '@mui/icons-material/Login';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import GroupsIcon from '@mui/icons-material/Groups';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../theme/ThemeModeProvider';
import UserAvatar from '../ui/UserAvatar';
import { ROLE_LABELS } from '../../utils/format';

const SCHEDULE_LINK = { to: '/schedule', label: 'Расписание', icon: CalendarMonthIcon };

const NAV_BY_ROLE = {
  student: [
    { to: '/student', label: 'Кабинет', icon: DashboardIcon },
    { to: '/student/attendance', label: 'Посещаемость', icon: EventAvailableIcon },
    SCHEDULE_LINK,
  ],
  teacher: [
    { to: '/teacher', label: 'Панель', icon: DashboardIcon },
    { to: '/teacher/curated', label: 'Курируемые группы', icon: GroupsIcon },
    { to: '/teacher/mark', label: 'Отметить', icon: HowToRegIcon },
    { to: '/teacher/reports', label: 'Отчёты', icon: AssessmentIcon },
    SCHEDULE_LINK,
  ],
  admin: [
    { to: '/admin', label: 'Админ-панель', icon: AdminPanelSettingsIcon },
    { to: '/admin/curated', label: 'Группы', icon: GroupsIcon },
    { to: '/admin/attendance', label: 'Посещаемость', icon: EventAvailableIcon },
    SCHEDULE_LINK,
  ],
};

function NavLinks({ items, onNavigate }) {
  const location = useLocation();

  return items.map(({ to, label, icon: Icon }) => {
    const active = location.pathname === to;
    return (
      <Button
        key={to}
        color="inherit"
        component={RouterLink}
        to={to}
        onClick={onNavigate}
        startIcon={<Icon fontSize="small" />}
        sx={{
          mx: 0.5,
          borderRadius: 2,
          bgcolor: active ? 'rgba(255,255,255,0.15)' : 'transparent',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
        }}
      >
        {label}
      </Button>
    );
  });
}

export default function TopBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    navigate('/login');
  };

  const roleNav = user?.role ? NAV_BY_ROLE[user.role] || [] : [];
  const guestNav = [
    { to: '/login', label: 'Вход', icon: LoginIcon },
    { to: '/register', label: 'Регистрация', icon: PersonAddIcon },
  ];

  const drawerContent = (
    <Box sx={{ width: 260, pt: 2 }} role="presentation">
      <List>
        {(isAuthenticated ? roleNav : guestNav).map(({ to, label, icon: Icon }) => (
          <ListItemButton
            key={to}
            component={RouterLink}
            to={to}
            onClick={() => setDrawerOpen(false)}
          >
            <ListItemIcon>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        ))}
        {isAuthenticated && (
          <>
            <ListItemButton component={RouterLink} to="/profile" onClick={() => setDrawerOpen(false)}>
              <ListItemIcon>
                <PersonIcon />
              </ListItemIcon>
              <ListItemText primary="Личный кабинет" />
            </ListItemButton>
            <ListItemButton onClick={handleLogout}>
              <ListItemIcon>
                <LogoutIcon />
              </ListItemIcon>
              <ListItemText primary="Выход" />
            </ListItemButton>
          </>
        )}
      </List>
    </Box>
  );

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        color="primary"
        sx={{
          backdropFilter: 'blur(12px)',
          borderBottom: 1,
          borderColor: (t) =>
            t.palette.mode === 'dark' ? 'divider' : 'rgba(255,255,255,0.12)',
          boxShadow: (t) =>
            t.palette.mode === 'dark' ? 'none' : '0 4px 20px rgba(13,71,161,0.25)',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 56, sm: 64 } }}>
            {isMobile && (
              <IconButton color="inherit" edge="start" onClick={() => setDrawerOpen(true)} sx={{ mr: 1 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                color: 'inherit',
                textDecoration: 'none',
                flexGrow: isMobile ? 1 : 0,
                mr: 3,
              }}
            >
              <SchoolIcon />
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { sm: '1rem', md: '1.15rem' } }}>
                <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                  ИМСИТ{' '}
                </Box>
                Учёт посещаемости
              </Typography>
            </Box>

            {!isMobile && (
              <Box sx={{ flexGrow: 1, display: 'flex' }}>
                {isAuthenticated && <NavLinks items={roleNav} />}
              </Box>
            )}

            <IconButton
              color="inherit"
              onClick={toggleMode}
              aria-label="Переключить тему"
              sx={{
                transition: 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.3s ease',
                '&:hover': { transform: 'rotate(20deg) scale(1.05)' },
              }}
            >
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>

            {isAuthenticated ? (
              <>
                <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ ml: 1, p: 0.5 }}>
                  <UserAvatar user={user} size={38} />
                </IconButton>
                <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
                  <MenuItem disabled>
                    <Box>
                      <Typography variant="subtitle2">{user.full_name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ROLE_LABELS[user.role]}
                      </Typography>
                    </Box>
                  </MenuItem>
                  <MenuItem component={RouterLink} to="/profile" onClick={() => setAnchorEl(null)}>
                    <PersonIcon fontSize="small" sx={{ mr: 1 }} />
                    Личный кабинет
                  </MenuItem>
                  <MenuItem onClick={handleLogout}>
                    <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                    Выход
                  </MenuItem>
                </Menu>
              </>
            ) : (
              !isMobile && <NavLinks items={guestNav} />
            )}
          </Toolbar>
        </Container>
      </AppBar>
      <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        {drawerContent}
      </Drawer>
    </>
  );
}
