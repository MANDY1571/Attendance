import React from 'react';
import { Link as RouterLink, Navigate } from 'react-router-dom';
import { Box, Button, Card, CardContent, Typography, useTheme } from '@mui/material';
import { motion } from 'framer-motion';
import SchoolIcon from '@mui/icons-material/School';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SecurityIcon from '@mui/icons-material/Security';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { useAuth } from '../context/AuthContext';

const features = [
  { icon: EventAvailableIcon, title: 'Фиксация посещаемости', text: 'Быстрая отметка явки, опозданий и пропусков на занятиях' },
  { icon: AssessmentIcon, title: 'Отчёты и аналитика', text: 'Фильтры, экспорт CSV/PDF, статистика по группам и дисциплинам' },
  { icon: SecurityIcon, title: 'Роли и доступ', text: 'Разделение прав для студента, преподавателя и администратора' },
  { icon: CalendarMonthIcon, title: 'Расписание занятий', text: 'Недельное расписание групп с чередованием недель и быстрым доступом' },
];

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const theme = useTheme();

  if (isAuthenticated) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
    if (user.role === 'student') return <Navigate to="/student" replace />;
  }

  return (
    <Box>
      <Box
        component={motion.div}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        sx={{
          borderRadius: 4,
          p: { xs: 4, md: 6 },
          mb: 4,
          background:
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, #1565C0 0%, #00897B 100%)'
              : 'linear-gradient(135deg, #1976D2 0%, #26A69A 100%)',
          color: 'white',
        }}
      >
        <SchoolIcon sx={{ fontSize: 48, mb: 2, opacity: 0.9 }} />
        <Typography variant="h3" component="h1" gutterBottom fontWeight={700} sx={{ fontSize: { xs: '1.75rem', md: '2.5rem' } }}>
          ИМСИТ Учёт посещаемости
        </Typography>
        <Typography variant="h6" sx={{ opacity: 0.9, mb: 3, maxWidth: 600 }}>
          Современный веб-сервис для образовательных организаций: контроль дисциплины и прозрачная отчётность
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            size="large"
            component={RouterLink}
            to="/login"
            disableElevation
            sx={{
              bgcolor: '#FFFFFF',
              color: 'primary.main',
              backgroundImage: 'none',
              boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
              '&:hover': {
                bgcolor: '#F5F5F5',
                backgroundImage: 'none',
              },
            }}
          >
            Войти
          </Button>
          <Button variant="outlined" size="large" component={RouterLink} to="/register" sx={{ borderColor: 'white', color: 'white', '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}>
            Регистрация
          </Button>
        </Box>
      </Box>

      <Typography variant="h5" gutterBottom fontWeight={600} sx={{ mb: 2 }}>
        Возможности системы
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2,
        }}
      >
        {features.map(({ icon: Icon, title, text }, i) => (
          <Card
            key={title}
            component={motion.div}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            whileHover={{ y: -4 }}
            sx={{ height: '100%' }}
          >
            <CardContent>
              <Icon color="primary" sx={{ fontSize: 40, mb: 1 }} />
              <Typography variant="h6" gutterBottom>
                {title}
              </Typography>
              <Typography color="text.secondary">{text}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
}
