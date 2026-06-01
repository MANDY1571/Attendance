import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import AssessmentIcon from '@mui/icons-material/Assessment';
import GradeIcon from '@mui/icons-material/Grade';
import GroupsIcon from '@mui/icons-material/Groups';
import client from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { useNotification } from '../../context/NotificationContext';
import { formatApiError } from '../../utils/apiError';

const actions = [
  {
    to: '/teacher/mark',
    title: 'Отметить посещаемость',
    description: 'Выберите группу, дисциплину и дату, отметьте статусы студентов',
    icon: HowToRegIcon,
    color: 'primary.main',
  },
  {
    to: '/teacher/grades',
    title: 'Выставить оценки',
    description: 'Оценки по дисциплинам для студентов вашей группы',
    icon: GradeIcon,
    color: 'secondary.main',
  },
  {
    to: '/teacher/reports',
    title: 'Отчёты',
    description: 'Сформируйте ведомость с фильтрами и экспортом',
    icon: AssessmentIcon,
    color: 'info.main',
  },
];

export default function TeacherDashboard() {
  const { showNotification } = useNotification();
  const [profile, setProfile] = useState(null);
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([client.get('/teachers/me'), client.get('/groups')]).then(([me, gr]) => {
      setProfile(me.data);
      setGroups(gr.data);
      setSelectedGroup(me.data.assigned_group_id ? String(me.data.assigned_group_id) : '');
    });
  }, []);

  const saveGroup = async () => {
    setSaving(true);
    try {
      const { data } = await client.patch('/teachers/me/group', {
        group_id: selectedGroup ? Number(selectedGroup) : null,
      });
      setProfile(data);
      showNotification('Группа закреплена', 'success');
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Панель преподавателя" subtitle="Быстрый доступ к основным функциям" />

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
          <GroupsIcon color="primary" />
          <Typography variant="h6">Моя группа</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Закрепитесь за группой, с которой вы работаете как куратор или классный руководитель.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 260 }}>
            <InputLabel>Группа</InputLabel>
            <Select
              value={selectedGroup}
              label="Группа"
              onChange={(e) => setSelectedGroup(e.target.value)}
            >
              <MenuItem value="">Не выбрана</MenuItem>
              {groups.map((g) => (
                <MenuItem key={g.id} value={String(g.id)}>
                  {g.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button variant="contained" onClick={saveGroup} disabled={saving}>
            Сохранить
          </Button>
          {profile?.assigned_group_name && (
            <Typography variant="body2" color="text.secondary">
              Текущая: {profile.assigned_group_name}
            </Typography>
          )}
        </Stack>
      </Paper>

      <Stack spacing={2}>
        {actions.map(({ to, title, description, icon: Icon, color }, i) => (
          <Card
            key={to}
            component={motion.div}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ y: -4 }}
          >
            <CardActionArea component={RouterLink} to={to} sx={{ p: 2 }}>
              <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                <Icon sx={{ fontSize: 40, color, flexShrink: 0 }} />
                <Box>
                  <Typography variant="h6" gutterBottom>
                    {title}
                  </Typography>
                  <Typography color="text.secondary">{description}</Typography>
                </Box>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </>
  );
}
