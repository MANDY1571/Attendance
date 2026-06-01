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
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import client from '../api/client';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import { TableSkeleton } from '../components/ui/LoadingState';
import { useNotification } from '../context/NotificationContext';
import { formatApiError } from '../utils/apiError';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { showNotification } = useNotification();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    client
      .get(`/groups/${groupId}/detail`)
      .then(({ data }) => setDetail(data))
      .catch((err) => showNotification(formatApiError(err, 'Не удалось загрузить группу'), 'error'))
      .finally(() => setLoading(false));
  }, [groupId, showNotification]);

  const attendanceRate =
    detail && detail.attendance_total
      ? Math.round((detail.attendance_present / detail.attendance_total) * 100)
      : 0;

  const isAdminView = location.pathname.startsWith('/admin');
  const backPath = location.pathname.startsWith('/teacher')
    ? '/teacher/curated'
    : isAdminView
      ? '/admin/curated'
      : '/admin';

  return (
    <>
      <PageHeader
        title={detail?.name || 'Группа'}
        subtitle={detail ? `${detail.specialty} · ${detail.year} г.` : 'Загрузка…'}
        actions={
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(backPath)}>
            Назад
          </Button>
        }
      />

      {loading ? (
        <TableSkeleton />
      ) : !detail ? (
        <Typography color="text.secondary">Группа не найдена</Typography>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <GroupsIcon color="primary" />
                  <Typography variant="h6">Сведения</Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Куратор: {detail.curator_name || 'не назначен'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Студентов: {detail.students_count}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  Посещаемость группы
                </Typography>
                <Typography variant="h4" fontWeight={700} color="primary.main">
                  {attendanceRate}%
                </Typography>
                <LinearProgress variant="determinate" value={attendanceRate} sx={{ mt: 1, mb: 1, height: 8, borderRadius: 4 }} />
                <Typography variant="body2" color="text.secondary">
                  {detail.attendance_present} явок из {detail.attendance_total} записей
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                <Typography variant="h6" gutterBottom>
                  Быстрые действия
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button component={RouterLink} to="/schedule" size="small" variant="outlined">
                    Расписание
                  </Button>
                  {isAdminView && (
                    <Button
                      component={RouterLink}
                      to={`/admin/attendance?group_id=${detail.id}`}
                      size="small"
                      variant="outlined"
                    >
                      Посещаемость
                    </Button>
                  )}
                </Stack>
              </Paper>
            </Grid>
          </Grid>

          <Typography variant="h6" sx={{ mb: 1.5 }}>
            Состав группы
          </Typography>
          <DataTable
            columns={[
              { id: 'full_name', label: 'ФИО', minWidth: 160, maxWidth: 220, wrap: true },
              { id: 'email', label: 'Email', minWidth: 160, maxWidth: 200, wrap: true },
              { id: 'student_ticket', label: 'Билет', minWidth: 100 },
              { id: 'phone', label: 'Телефон', render: (s) => s.phone || '—' },
            ]}
            rows={detail.students}
            searchKeys={['full_name', 'email', 'student_ticket']}
            emptyTitle="В группе нет студентов"
          />
        </>
      )}
    </>
  );
}
