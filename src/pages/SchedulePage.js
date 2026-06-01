import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useTheme,
} from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import client from '../api/client';
import PageHeader from '../components/ui/PageHeader';
import EmptyState from '../components/ui/EmptyState';
import { StatCardsSkeleton } from '../components/ui/LoadingState';
import { useNotification } from '../context/NotificationContext';
import { sortScheduleDays, weekdayLabel } from '../utils/weekdays';
import { formatPairs } from '../utils/format';

const LESSON_META = {
  М: { label: 'Лекция', color: 'primary' },
  M: { label: 'Лекция', color: 'primary' },
  Л: { label: 'Лекция', color: 'primary' },
  ПР: { label: 'Практика', color: 'secondary' },
  PR: { label: 'Практика', color: 'secondary' },
  П: { label: 'Практика', color: 'secondary' },
};

function resolveLessonMeta(lesson) {
  const code = (lesson.lesson_type || '').toUpperCase().replace(/"/g, '');
  if (LESSON_META[code]) return LESSON_META[code];

  const subj = (lesson.subject_name || '').toLowerCase();
  if (subj.startsWith('м.') || subj.startsWith('м ')) return LESSON_META['М'];
  if (subj.startsWith('пр.') || subj.startsWith('пр ')) return LESSON_META['ПР'];
  if (subj.startsWith('л.')) return LESSON_META['Л'];
  return { label: 'Занятие', color: 'default' };
}

function parseTimeStart(slot) {
  const m = (slot || '').match(/(\d{1,2})[.:](\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 9999;
}

function LessonCard({ lesson }) {
  const theme = useTheme();
  const meta = resolveLessonMeta(lesson);
  const chipColor = meta.color === 'default' ? undefined : meta.color;

  return (
    <Card
      variant="outlined"
      sx={{
        mb: 1.5,
        borderLeft: 4,
        borderLeftColor: chipColor ? `${theme.palette[chipColor].main}` : theme.palette.divider,
      }}
    >
      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Typography variant="subtitle2" color="primary" fontWeight={700}>
            {lesson.time_slot}
          </Typography>
          <Chip size="small" label={meta.label} color={chipColor} variant="outlined" />
        </Stack>
        <Typography variant="body1" sx={{ fontWeight: 600, mt: 1, lineHeight: 1.35 }}>
          {lesson.subject_name}
        </Typography>
        {lesson.teacher_info && (
          <Stack direction="row" spacing={0.75} alignItems="flex-start" sx={{ mt: 1 }}>
            <PersonOutlineIcon sx={{ fontSize: 18, color: 'text.secondary', mt: 0.15 }} />
            <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
              {lesson.teacher_info}
            </Typography>
          </Stack>
        )}
        {lesson.room && (
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.75 }}>
            <MeetingRoomIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            <Typography variant="body2" color="text.secondary">
              Аудитория {lesson.room}
            </Typography>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}

export default function SchedulePage() {
  const { showNotification } = useNotification();
  const [groups, setGroups] = useState([]);
  const [groupId, setGroupId] = useState('');
  const [days, setDays] = useState([]);
  const [studyWeek, setStudyWeek] = useState(1);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  useEffect(() => {
    client
      .get('/schedule/groups')
      .then((res) => {
        setGroups(res.data);
        if (res.data.length > 0) {
          setGroupId(String(res.data[0].id));
        }
      })
      .catch(() => showNotification('Не удалось загрузить группы', 'error'))
      .finally(() => setLoadingGroups(false));
  }, [showNotification]);

  useEffect(() => {
    if (!groupId) {
      setDays([]);
      return undefined;
    }

    let cancelled = false;
    setLoadingSchedule(true);
    client
      .get('/schedule', { params: { group_id: groupId, study_week: studyWeek } })
      .then((res) => {
        if (!cancelled) setDays(res.data);
      })
      .catch(() => {
        if (!cancelled) showNotification('Не удалось загрузить расписание', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoadingSchedule(false);
      });

    return () => {
      cancelled = true;
    };
  }, [groupId, studyWeek, showNotification]);

  const selectedGroup = groups.find((g) => String(g.id) === String(groupId));

  const sortedDays = useMemo(
    () =>
      sortScheduleDays(days).map((day) => ({
        ...day,
        lessons: [...day.lessons].sort(
          (a, b) => parseTimeStart(a.time_slot) - parseTimeStart(b.time_slot),
        ),
      })),
    [days],
  );

  const totalLessons = sortedDays.reduce((acc, d) => acc + d.lessons.length, 0);

  return (
    <>
      <PageHeader
        title="Расписание занятий"
        subtitle="Лекции — ауд. 303–309, практики — 110–131"
      />

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 280 } }}>
            <InputLabel id="schedule-group-label">Группа</InputLabel>
            <Select
              labelId="schedule-group-label"
              value={groupId}
              label="Группа"
              onChange={(e) => setGroupId(e.target.value)}
              disabled={loadingGroups || groups.length === 0}
            >
              {groups.map((g) => (
                <MenuItem key={g.id} value={String(g.id)}>
                  {g.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={studyWeek}
            onChange={(_, value) => {
              if (value != null) setStudyWeek(value);
            }}
            aria-label="Учебная неделя"
          >
            <ToggleButton value={1} aria-label="Неделя 1">
              Неделя 1
            </ToggleButton>
            <ToggleButton value={2} aria-label="Неделя 2">
              Неделя 2
            </ToggleButton>
          </ToggleButtonGroup>
          {selectedGroup && !loadingSchedule && (
            <Typography variant="body2" color="text.secondary">
              {formatPairs(totalLessons)} · неделя {studyWeek}
            </Typography>
          )}
        </Stack>
      </Paper>

      {loadingGroups ? (
        <StatCardsSkeleton count={3} />
      ) : groups.length === 0 ? (
        <EmptyState
          title="Нет групп с расписанием"
          description="Администратор может загрузить расписание в разделе «Импорт»."
        />
      ) : loadingSchedule ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : sortedDays.length === 0 ? (
        <EmptyState
          title="Расписание не найдено"
          description={`Для группы ${selectedGroup?.name || ''} нет записей.`}
        />
      ) : (
        <AnimatePresence mode="wait">
          <Box
            component={motion.div}
            key={`${groupId}-${studyWeek}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                lg: 'repeat(3, 1fr)',
              },
              gap: 2,
              alignItems: 'start',
            }}
          >
            {sortedDays.map((day) => (
              <Paper
                key={day.weekday}
                variant="outlined"
                sx={{
                  p: 2,
                  minWidth: 0,
                  height: 'fit-content',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Box>
                    <Typography variant="h6" component="span">
                      {weekdayLabel(day.weekday, day.weekday_short)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }} component="span">
                      {day.weekday}
                    </Typography>
                  </Box>
                  <Chip size="small" label={formatPairs(day.lessons.length)} />
                </Stack>
                {day.lessons.map((lesson) => (
                  <LessonCard key={lesson.id} lesson={lesson} />
                ))}
              </Paper>
            ))}
          </Box>
        </AnimatePresence>
      )}
    </>
  );
}
