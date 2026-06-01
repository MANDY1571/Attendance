import React from 'react';
import { Box, Container, Paper, Typography, useTheme } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import { motion } from 'framer-motion';
export default function AuthLayout({ title, subtitle, children }) {
  const theme = useTheme();

  return (
    <Box
        sx={{
          minHeight: 'calc(100vh - 64px)',
          display: 'flex',
          alignItems: 'center',
          py: 4,
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, #0F1419 0%, #1A2332 50%, #0D47A1 100%)'
            : 'linear-gradient(135deg, #E3F2FD 0%, #F4F7FB 50%, #B3E5FC 100%)',
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 4,
              alignItems: 'center',
            }}
          >
            <Box
              component={motion.div}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              sx={{ display: { xs: 'none', md: 'block' } }}
            >
              <SchoolIcon sx={{ fontSize: 56, color: 'primary.main', mb: 2 }} />
              <Typography variant="h4" gutterBottom fontWeight={700}>
                ИМСИТ Учёт посещаемости
              </Typography>
              <Typography color="text.secondary" paragraph>
                Автоматизация фиксации явки, контроль пропусков и формирование отчётности для студентов,
                преподавателей и администрации.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Роли: студент, преподаватель, администратор
                <br />
                • Отчёты CSV и PDF
                <br />
                • Статистика и журнал посещаемости
              </Typography>
            </Box>
            <Paper
              component={motion.div}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              elevation={8}
              sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3 }}
            >
              <Typography variant="h5" gutterBottom fontWeight={600}>
                {title}
              </Typography>
              {subtitle && (
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                  {subtitle}
                </Typography>
              )}
              {children}
            </Paper>
          </Box>
        </Container>
      </Box>
  );
}
