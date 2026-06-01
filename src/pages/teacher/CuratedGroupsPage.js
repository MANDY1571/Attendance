import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import GroupsIcon from '@mui/icons-material/Groups';
import client from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { StatCardsSkeleton } from '../../components/ui/LoadingState';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { formatApiError } from '../../utils/apiError';

export default function CuratedGroupsPage() {
  const { showNotification } = useNotification();
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client
      .get('/groups/curated')
      .then(({ data }) => setGroups(data))
      .catch((err) => showNotification(formatApiError(err, 'Ошибка загрузки'), 'error'))
      .finally(() => setLoading(false));
  }, [showNotification]);

  const isAdmin = user?.role === 'admin';
  const groupPath = (id) => (isAdmin ? `/admin/groups/${id}` : `/teacher/groups/${id}`);

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Группы' : 'Курируемые группы'}
        subtitle={
          isAdmin
            ? 'Просмотр состава и посещаемости по группам'
            : 'Группы под вашим кураторством — состав и посещаемость'
        }
      />

      {loading ? (
        <StatCardsSkeleton count={3} />
      ) : groups.length === 0 ? (
        <EmptyState
          title={isAdmin ? 'Нет групп' : 'Нет курируемых групп'}
          description={
            isAdmin
              ? 'Добавьте группы в разделе «Группы» админ-панели.'
              : 'Администратор может назначить вас куратором группы в разделе «Группы».'
          }
        />
      ) : (
        <Stack spacing={2}>
          {groups.map((g) => (
            <Card key={g.id} variant="outlined">
              <CardActionArea component={RouterLink} to={groupPath(g.id)}>
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <GroupsIcon color="primary" />
                      <Box>
                        <Typography variant="h6">{g.name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {g.specialty} · {g.year} г.
                        </Typography>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <Chip size="small" label={`${g.students_count} студ.`} />
                      {g.curator_name && (
                        <Chip size="small" variant="outlined" label={`Куратор: ${g.curator_name}`} />
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      )}
    </>
  );
}
