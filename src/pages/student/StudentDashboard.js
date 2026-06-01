import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CancelIcon from '@mui/icons-material/Cancel';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import GroupsIcon from '@mui/icons-material/Groups';
import BadgeIcon from '@mui/icons-material/Badge';
import PersonIcon from '@mui/icons-material/Person';
import GradeIcon from '@mui/icons-material/Grade';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import client from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import { StatCardsSkeleton } from '../../components/ui/LoadingState';
import AttendanceStatusChip from '../../components/ui/AttendanceStatusChip';
import { formatDate } from '../../utils/format';

const CHART_COLORS = ['#2E7D32', '#ED6C02', '#0288D1', '#D32F2F'];

const statConfig = [
  { key: 'total', label: 'Всего занятий', icon: EventAvailableIcon, colorKey: 'primary' },
  { key: 'present', label: 'Явки', icon: CheckCircleIcon, colorKey: 'success' },
  { key: 'late', label: 'Опоздания', icon: ScheduleIcon, colorKey: 'warning' },
  { key: 'excused_absence', label: 'Уваж. пропуски', icon: CancelIcon, colorKey: 'info' },
  { key: 'unexcused_absence', label: 'Неуваж. пропуски', icon: ReportProblemIcon, colorKey: 'error' },
];

export default function StudentDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client
      .get('/students/me/overview')
      .then(({ data }) => setOverview(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <>
        <PageHeader title="Личный кабинет студента" />
        <StatCardsSkeleton count={5} />
      </>
    );
  }

  const stats = overview?.stats || {};
  const chartData = [
    { name: 'Явки', value: stats.present || 0 },
    { name: 'Опоздания', value: stats.late || 0 },
    { name: 'Уваж. пропуски', value: stats.excused_absence || 0 },
    { name: 'Неуваж. пропуски', value: stats.unexcused_absence || 0 },
  ].filter((d) => d.value > 0);

  return (
    <>
      <PageHeader
        title="Личный кабинет студента"
        subtitle="Сводная статистика посещаемости за учебный период"
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        {statConfig.map(({ key, label, icon, colorKey }, i) => (
          <StatCard key={key} label={label} value={stats[key]} icon={icon} colorKey={colorKey} delay={i * 0.05} />
        ))}
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Профиль
            </Typography>
            <Stack spacing={1.25}>
              <Stack direction="row" spacing={1} alignItems="center">
                <PersonIcon fontSize="small" color="action" />
                <Typography variant="body2">{overview.full_name}</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <BadgeIcon fontSize="small" color="action" />
                <Typography variant="body2">Билет: {overview.student_ticket}</Typography>
              </Stack>
              {overview.group && (
                <>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <GroupsIcon fontSize="small" color="action" />
                    <Typography variant="body2">{overview.group.name}</Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {overview.group.specialty} · {overview.group.year} г.
                  </Typography>
                  {overview.group.curator_name && (
                    <Typography variant="body2" color="text.secondary">
                      Куратор: {overview.group.curator_name}
                    </Typography>
                  )}
                </>
              )}
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Посещаемость
            </Typography>
            <Typography variant="h3" fontWeight={700} color="primary.main" sx={{ mb: 1 }}>
              {stats.attendance_rate ?? 0}%
            </Typography>
            <LinearProgress
              variant="determinate"
              value={Math.min(stats.attendance_rate || 0, 100)}
              sx={{ height: 10, borderRadius: 5, mb: 1.5 }}
            />
            <Typography variant="body2" color="text.secondary">
              Явки и опоздания из {stats.total || 0} занятий
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
              <Button component={RouterLink} to="/student/attendance" size="small" variant="outlined">
                Посещаемость
              </Button>
              <Button component={RouterLink} to="/schedule" size="small" variant="outlined" startIcon={<CalendarMonthIcon />}>
                Расписание
              </Button>
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <GradeIcon color="secondary" />
              <Typography variant="h6">Оценки</Typography>
            </Stack>
            {overview.grades?.length ? (
              <Stack spacing={1}>
                {overview.grades.slice(0, 5).map((g) => (
                  <Box key={g.id}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" sx={{ pr: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {g.discipline_name}
                      </Typography>
                      <Chip size="small" label={g.grade} color="primary" />
                    </Stack>
                    {g.note && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                        {g.note}
                      </Typography>
                    )}
                  </Box>
                ))}
                {overview.grades.length > 5 && (
                  <Typography variant="caption" color="text.secondary">
                    и ещё {overview.grades.length - 5}…
                  </Typography>
                )}
              </Stack>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Оценки пока не выставлены
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>

      {overview.recent_attendance?.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Последние занятия
          </Typography>
          <Stack spacing={1}>
            {overview.recent_attendance.map((record) => (
              <Stack
                key={record.id}
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                alignItems={{ sm: 'center' }}
                justifyContent="space-between"
                sx={{ py: 0.75, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}
              >
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    {record.discipline_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(record.class_date)} · {record.group_name}
                  </Typography>
                </Box>
                <AttendanceStatusChip status={record.status} />
              </Stack>
            ))}
          </Stack>
        </Paper>
      )}

      {chartData.length > 0 && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: 2, height: 320 }}>
              <Typography variant="subtitle1" gutterBottom>
                Распределение посещаемости
              </Typography>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: 2, height: 320 }}>
              <Typography variant="subtitle1" gutterBottom>
                Статистика по категориям
              </Typography>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#1565C0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
        </Grid>
      )}
    </>
  );
}
