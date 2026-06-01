import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import GroupsIcon from '@mui/icons-material/Groups';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import EventNoteIcon from '@mui/icons-material/EventNote';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteIcon from '@mui/icons-material/Delete';
import { BarChart, Bar, XAxis, YAxis, Tooltip as ChartTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import client from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import { StatCardsSkeleton } from '../../components/ui/LoadingState';
import { useNotification } from '../../context/NotificationContext';
import { formatApiError } from '../../utils/apiError';

const tabConfig = [
  { label: 'Группы', icon: GroupsIcon },
  { label: 'Студенты', icon: PersonIcon },
  { label: 'Преподаватели', icon: SchoolIcon },
  { label: 'Дисциплины', icon: MenuBookIcon },
  { label: 'Импорт', icon: UploadFileIcon },
];

const selectMenuProps = {
  disableScrollLock: true,
  PaperProps: { sx: { maxHeight: 280 } },
};

const editDialogContentSx = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  overflow: 'visible',
};

const emptyGroupForm = () => ({
  name: '',
  year: new Date().getFullYear(),
  specialty: '',
  curator_user_id: '',
});

const emptyStudentForm = () => ({
  full_name: '',
  email: '',
  password: 'student123',
  student_ticket: '',
  phone: '',
  group_id: '',
});

const emptyTeacherForm = () => ({
  full_name: '',
  email: '',
  password: 'teacher123',
  phone: '',
  specialization: '',
});

const emptyDisciplineForm = () => ({
  name: '',
  code: '',
  hours: 72,
  teacher_id: '',
});

function TabPanel({ children, value, index }) {
  if (value !== index) return null;
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      sx={{ pt: 2 }}
    >
      {children}
    </Box>
  );
}

export default function AdminDashboard() {
  const { showNotification } = useNotification();
  const tabsRef = useRef(null);
  const [tab, setTab] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editGroup, setEditGroup] = useState(null);
  const [editStudent, setEditStudent] = useState(null);
  const [editTeacher, setEditTeacher] = useState(null);
  const [editDiscipline, setEditDiscipline] = useState(null);
  const [importing, setImporting] = useState(false);

  const [specialties, setSpecialties] = useState([]);
  const [groupForm, setGroupForm] = useState(emptyGroupForm());
  const [studentForm, setStudentForm] = useState(emptyStudentForm());
  const [teacherForm, setTeacherForm] = useState(emptyTeacherForm());
  const [disciplineForm, setDisciplineForm] = useState(emptyDisciplineForm());

  const reload = async () => {
    const [s, g, st, t, d, spec] = await Promise.all([
      client.get('/admin/stats'),
      client.get('/groups'),
      client.get('/students'),
      client.get('/teachers'),
      client.get('/disciplines'),
      client.get('/groups/specialties'),
    ]);
    setStats(s.data);
    setGroups(g.data);
    setStudents(st.data);
    setTeachers(t.data);
    setDisciplines(d.data);
    setSpecialties(spec.data);
    setLoading(false);
  };

  useEffect(() => {
    reload();
  }, []);

  const handleCreate = async (type) => {
    try {
      if (type === 'group') {
        if (!groupForm.name.trim()) {
          showNotification('Укажите название группы', 'warning');
          return;
        }
        if (!groupForm.specialty) {
          showNotification('Выберите специальность', 'warning');
          return;
        }
        await client.post('/groups', {
          ...groupForm,
          name: groupForm.name.trim(),
          year: Number(groupForm.year),
          curator_user_id: groupForm.curator_user_id ? Number(groupForm.curator_user_id) : null,
        });
      }
      if (type === 'student') {
        if (!studentForm.full_name.trim()) {
          showNotification('Укажите ФИО студента', 'warning');
          return;
        }
        if (!studentForm.email.trim()) {
          showNotification('Укажите email студента', 'warning');
          return;
        }
        if (!studentForm.student_ticket.trim()) {
          showNotification('Укажите номер билета', 'warning');
          return;
        }
        if (!studentForm.group_id) {
          showNotification('Выберите группу', 'warning');
          return;
        }
        await client.post('/students', {
          ...studentForm,
          full_name: studentForm.full_name.trim(),
          email: studentForm.email.trim(),
          student_ticket: studentForm.student_ticket.trim(),
          group_id: Number(studentForm.group_id),
        });
      }
      if (type === 'teacher') await client.post('/teachers', teacherForm);
      if (type === 'discipline') await client.post('/disciplines', { ...disciplineForm, hours: Number(disciplineForm.hours), teacher_id: Number(disciplineForm.teacher_id) });
      showNotification('Запись добавлена', 'success');
      if (type === 'group') setGroupForm(emptyGroupForm());
      if (type === 'student') setStudentForm(emptyStudentForm());
      if (type === 'teacher') setTeacherForm(emptyTeacherForm());
      if (type === 'discipline') setDisciplineForm(emptyDisciplineForm());
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    }
  };

  const handleUpdateGroup = async () => {
    if (!editGroup) return;
    if (!editGroup.name?.trim()) {
      showNotification('Укажите название группы', 'warning');
      return;
    }
    if (!editGroup.specialty) {
      showNotification('Выберите специальность', 'warning');
      return;
    }
    try {
      await client.put(`/groups/${editGroup.id}`, {
        name: editGroup.name,
        year: Number(editGroup.year),
        specialty: editGroup.specialty,
        curator_user_id: editGroup.curator_user_id ? Number(editGroup.curator_user_id) : null,
      });
      showNotification('Группа обновлена', 'success');
      setEditGroup(null);
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    }
  };

  const handleUpdateStudent = async () => {
    if (!editStudent) return;
    try {
      await client.put(`/students/${editStudent.id}`, {
        full_name: editStudent.full_name,
        email: editStudent.email,
        student_ticket: editStudent.student_ticket,
        phone: editStudent.phone || null,
        group_id: Number(editStudent.group_id),
      });
      showNotification('Студент обновлён', 'success');
      setEditStudent(null);
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    }
  };

  const handleUpdateTeacher = async () => {
    if (!editTeacher) return;
    try {
      await client.put(`/teachers/${editTeacher.id}`, {
        full_name: editTeacher.full_name,
        email: editTeacher.email,
        phone: editTeacher.phone || null,
        specialization: editTeacher.specialization || null,
      });
      showNotification('Преподаватель обновлён', 'success');
      setEditTeacher(null);
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    }
  };

  const handleUpdateDiscipline = async () => {
    if (!editDiscipline) return;
    try {
      await client.put(`/disciplines/${editDiscipline.id}`, {
        name: editDiscipline.name,
        code: editDiscipline.code,
        hours: Number(editDiscipline.hours),
        teacher_id: Number(editDiscipline.teacher_id),
      });
      showNotification('Дисциплина обновлена', 'success');
      setEditDiscipline(null);
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    }
  };

  const handleImport = async (type, file, replace = false) => {
    if (!file && type !== 'schedule') return;
    setImporting(true);
    try {
      const form = new FormData();
      if (file) form.append('file', file);
      const url = type === 'schedule'
        ? `/import/schedule?replace=${replace}`
        : `/import/${type}`;
      const res = await client.post(url, file ? form : null, file ? { headers: { 'Content-Type': 'multipart/form-data' } } : {});
      const { created, skipped, errors, extra } = res.data;
      const extraMsg = extra ? ` (${JSON.stringify(extra)})` : '';
      showNotification(`Импорт: добавлено ${created}, пропущено ${skipped}${extraMsg}`, errors?.length ? 'warning' : 'success');
      if (errors?.length) {
        console.warn('Import errors:', errors);
      }
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка импорта'), 'error');
    } finally {
      setImporting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await client.delete(`/${deleteTarget.type}/${deleteTarget.id}`);
      showNotification('Удалено', 'success');
      reload();
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка удаления'), 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const chartData = stats
    ? [
        { name: 'Студенты', count: stats.students },
        { name: 'Преподаватели', count: stats.teachers },
        { name: 'Группы', count: stats.groups },
        { name: 'Дисциплины', count: stats.disciplines },
      ]
    : [];

  const groupName = (id) => groups.find((g) => g.id === id)?.name || id;

  const goToTab = (index) => {
    setTab(index);
    tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <PageHeader title="Административная панель" subtitle="Управление справочниками и обзор системы" />

      {loading ? (
        <StatCardsSkeleton count={5} />
      ) : (
        stats && (
          <>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
                gap: 2,
                mb: 3,
              }}
            >
              <StatCard label="Студенты" value={stats.students} icon={PersonIcon} colorKey="primary" delay={0} onClick={() => goToTab(1)} />
              <StatCard label="Преподаватели" value={stats.teachers} icon={SchoolIcon} colorKey="secondary" delay={0.05} onClick={() => goToTab(2)} />
              <StatCard label="Группы" value={stats.groups} icon={GroupsIcon} colorKey="info" delay={0.1} onClick={() => goToTab(0)} />
              <StatCard label="Дисциплины" value={stats.disciplines} icon={MenuBookIcon} colorKey="warning" delay={0.15} onClick={() => goToTab(3)} />
              <StatCard label="Посещаемость" value={stats.attendance_records} icon={EventNoteIcon} colorKey="success" delay={0.2} to="/admin/attendance" />
            </Box>
            <Paper variant="outlined" sx={{ p: 2, mb: 3, height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <ChartTooltip />
                  <Bar dataKey="count" fill="#1565C0" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Paper>
          </>
        )
      )}

      <Box ref={tabsRef}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
          {tabConfig.map(({ label, icon: Icon }, i) => (
            <Tab key={label} icon={<Icon />} iconPosition="start" label={label} id={`tab-${i}`} />
          ))}
        </Tabs>
      </Box>

      <AnimatePresence mode="wait">
        <TabPanel value={tab} index={0} key="groups">
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <TextField size="small" label="Название" value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} required />
              <TextField size="small" label="Год" type="number" value={groupForm.year} onChange={(e) => setGroupForm({ ...groupForm, year: e.target.value })} />
              <FormControl size="small" sx={{ minWidth: 280 }} required>
                <InputLabel>Специальность</InputLabel>
                <Select
                  value={groupForm.specialty}
                  label="Специальность"
                  onChange={(e) => setGroupForm({ ...groupForm, specialty: e.target.value })}
                  MenuProps={selectMenuProps}
                >
                  <MenuItem value="">Выберите…</MenuItem>
                  {specialties.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Куратор</InputLabel>
                <Select
                  value={groupForm.curator_user_id}
                  label="Куратор"
                  onChange={(e) => setGroupForm({ ...groupForm, curator_user_id: e.target.value })}
                  MenuProps={selectMenuProps}
                >
                  <MenuItem value="">Не назначен</MenuItem>
                  {teachers.map((t) => (
                    <MenuItem key={t.user_id} value={String(t.user_id)}>{t.full_name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button variant="contained" onClick={() => handleCreate('group')}>Добавить</Button>
            </Box>
          </Paper>
          <DataTable
            columns={[
              { id: 'id', label: 'ID', width: 48, ellipsis: false },
              { id: 'name', label: 'Название', minWidth: 130, maxWidth: 160 },
              { id: 'year', label: 'Год', width: 56, ellipsis: false },
              { id: 'specialty', label: 'Специальность', minWidth: 160, maxWidth: 220, wrap: true },
              {
                id: 'curator_name',
                label: 'Куратор',
                minWidth: 100,
                maxWidth: 140,
                render: (g) => g.curator_name || '—',
              },
              { id: 'students_count', label: 'Студ.', width: 56, align: 'center', ellipsis: false },
              {
                id: 'actions',
                label: '',
                width: 120,
                align: 'right',
                ellipsis: false,
                render: (g) => (
                  <Box sx={{ display: 'flex', gap: 0.25, justifyContent: 'flex-end' }}>
                    <Tooltip title="Просмотр">
                      <IconButton
                        size="small"
                        color="primary"
                        component={RouterLink}
                        to={`/admin/groups/${g.id}`}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Изменить">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setEditGroup({
                            ...g,
                            curator_user_id: g.curator_user_id ? String(g.curator_user_id) : '',
                          })
                        }
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Удалить">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setDeleteTarget({ type: 'groups', id: g.id, name: g.name })}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                ),
              },
            ]}
            rows={groups}
            searchKeys={['name', 'specialty']}
          />
        </TabPanel>

        <TabPanel value={tab} index={1} key="students">
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <TextField size="small" label="ФИО" value={studentForm.full_name} onChange={(e) => setStudentForm({ ...studentForm, full_name: e.target.value })} />
              <TextField size="small" label="Email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />
              <TextField size="small" label="Билет" value={studentForm.student_ticket} onChange={(e) => setStudentForm({ ...studentForm, student_ticket: e.target.value })} />
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Группа</InputLabel>
                <Select value={studentForm.group_id} label="Группа" onChange={(e) => setStudentForm({ ...studentForm, group_id: e.target.value })}>
                  {groups.map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
                </Select>
              </FormControl>
              <Button variant="contained" onClick={() => handleCreate('student')}>Добавить</Button>
            </Box>
          </Paper>
          <DataTable
            columns={[
              { id: 'full_name', label: 'ФИО' },
              { id: 'email', label: 'Email' },
              { id: 'group_id', label: 'Группа', render: (s) => groupName(s.group_id) },
              {
                id: 'actions',
                label: '',
                render: (s) => (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Button size="small" startIcon={<EditIcon />} onClick={() => setEditStudent({ ...s, group_id: String(s.group_id) })}>
                      Изменить
                    </Button>
                    <Button size="small" color="error" onClick={() => setDeleteTarget({ type: 'students', id: s.id, name: s.full_name })}>
                      Удалить
                    </Button>
                  </Box>
                ),
              },
            ]}
            rows={students}
            searchKeys={['full_name', 'email']}
          />
        </TabPanel>

        <TabPanel value={tab} index={2} key="teachers">
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <TextField size="small" label="ФИО" value={teacherForm.full_name} onChange={(e) => setTeacherForm({ ...teacherForm, full_name: e.target.value })} />
              <TextField size="small" label="Email" value={teacherForm.email} onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })} />
              <TextField size="small" label="Специализация" value={teacherForm.specialization} onChange={(e) => setTeacherForm({ ...teacherForm, specialization: e.target.value })} />
              <Button variant="contained" onClick={() => handleCreate('teacher')}>Добавить</Button>
            </Box>
          </Paper>
          <DataTable
            columns={[
              { id: 'full_name', label: 'ФИО' },
              { id: 'email', label: 'Email' },
              { id: 'specialization', label: 'Специализация' },
              {
                id: 'actions',
                label: '',
                render: (t) => (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Button size="small" startIcon={<EditIcon />} onClick={() => setEditTeacher({ ...t })}>
                      Изменить
                    </Button>
                    <Button size="small" color="error" onClick={() => setDeleteTarget({ type: 'teachers', id: t.id, name: t.full_name })}>
                      Удалить
                    </Button>
                  </Box>
                ),
              },
            ]}
            rows={teachers}
            searchKeys={['full_name', 'email']}
          />
        </TabPanel>

        <TabPanel value={tab} index={3} key="disciplines">
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <TextField size="small" label="Название" value={disciplineForm.name} onChange={(e) => setDisciplineForm({ ...disciplineForm, name: e.target.value })} />
              <TextField size="small" label="Код" value={disciplineForm.code} onChange={(e) => setDisciplineForm({ ...disciplineForm, code: e.target.value })} />
              <TextField size="small" label="Часы" type="number" value={disciplineForm.hours} onChange={(e) => setDisciplineForm({ ...disciplineForm, hours: e.target.value })} />
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Преподаватель</InputLabel>
                <Select value={disciplineForm.teacher_id} label="Преподаватель" onChange={(e) => setDisciplineForm({ ...disciplineForm, teacher_id: e.target.value })}>
                  {teachers.map((t) => <MenuItem key={t.id} value={t.id}>{t.full_name}</MenuItem>)}
                </Select>
              </FormControl>
              <Button variant="contained" onClick={() => handleCreate('discipline')}>Добавить</Button>
            </Box>
          </Paper>
          <DataTable
            columns={[
              { id: 'name', label: 'Название' },
              { id: 'code', label: 'Код' },
              { id: 'hours', label: 'Часы' },
              {
                id: 'teacher_id',
                label: 'Преподаватель',
                render: (d) => teachers.find((t) => t.id === d.teacher_id)?.full_name || d.teacher_id,
              },
              {
                id: 'actions',
                label: '',
                render: (d) => (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Button
                      size="small"
                      startIcon={<EditIcon />}
                      onClick={() => setEditDiscipline({ ...d, teacher_id: String(d.teacher_id) })}
                    >
                      Изменить
                    </Button>
                    <Button size="small" color="error" onClick={() => setDeleteTarget({ type: 'disciplines', id: d.id, name: d.name })}>
                      Удалить
                    </Button>
                  </Box>
                ),
              },
            ]}
            rows={disciplines}
            searchKeys={['name', 'code']}
          />
        </TabPanel>

        <TabPanel value={tab} index={4} key="import">
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Импорт из Excel / CSV
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Студенты: колонки full_name (или фамилия, имя, отчество), group_name, student_ticket, email (необяз.).
              Дисциплины: name, code, hours.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 520 }}>
              <Box>
                <Typography variant="body2" sx={{ mb: 0.5 }}>Студенты</Typography>
                <Button variant="outlined" component="label" disabled={importing}>
                  Выбрать файл
                  <input type="file" hidden accept=".xlsx,.xls,.csv" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport('students', f); e.target.value = ''; }} />
                </Button>
              </Box>
              <Box>
                <Typography variant="body2" sx={{ mb: 0.5 }}>Дисциплины</Typography>
                <Button variant="outlined" component="label" disabled={importing}>
                  Выбрать файл
                  <input type="file" hidden accept=".xlsx,.xls,.csv" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport('disciplines', f); e.target.value = ''; }} />
                </Button>
              </Box>
              <Box>
                <Typography variant="body2" sx={{ mb: 0.5 }}>Расписание (xlsx)</Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button variant="outlined" component="label" disabled={importing}>
                    Загрузить файл
                    <input type="file" hidden accept=".xlsx,.xls" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport('schedule', f, true); e.target.value = ''; }} />
                  </Button>
                  <Button variant="contained" disabled={importing} onClick={() => handleImport('schedule', null, true)}>
                    Из файла по умолчанию
                  </Button>
                </Box>
              </Box>
            </Box>
          </Paper>
        </TabPanel>
      </AnimatePresence>

      <Dialog open={Boolean(editGroup)} onClose={() => setEditGroup(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Редактирование группы</DialogTitle>
        <DialogContent sx={editDialogContentSx}>
          <TextField label="Название" value={editGroup?.name || ''} onChange={(e) => setEditGroup({ ...editGroup, name: e.target.value })} />
          <TextField label="Год" type="number" value={editGroup?.year || ''} onChange={(e) => setEditGroup({ ...editGroup, year: e.target.value })} />
          <FormControl>
            <InputLabel>Специальность</InputLabel>
            <Select
              value={editGroup?.specialty || ''}
              label="Специальность"
              onChange={(e) => setEditGroup({ ...editGroup, specialty: e.target.value })}
              MenuProps={selectMenuProps}
            >
              {specialties.map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl>
            <InputLabel>Куратор</InputLabel>
            <Select
              value={editGroup?.curator_user_id ? String(editGroup.curator_user_id) : ''}
              label="Куратор"
              onChange={(e) => setEditGroup({ ...editGroup, curator_user_id: e.target.value || null })}
              MenuProps={selectMenuProps}
            >
              <MenuItem value="">Не назначен</MenuItem>
              {teachers.map((t) => (
                <MenuItem key={t.user_id} value={String(t.user_id)}>{t.full_name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditGroup(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleUpdateGroup}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(editStudent)} onClose={() => setEditStudent(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Редактирование студента</DialogTitle>
        <DialogContent sx={editDialogContentSx}>
          <TextField label="ФИО" value={editStudent?.full_name || ''} onChange={(e) => setEditStudent({ ...editStudent, full_name: e.target.value })} />
          <TextField label="Email" value={editStudent?.email || ''} onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })} />
          <TextField label="Билет" value={editStudent?.student_ticket || ''} onChange={(e) => setEditStudent({ ...editStudent, student_ticket: e.target.value })} />
          <TextField label="Телефон" value={editStudent?.phone || ''} onChange={(e) => setEditStudent({ ...editStudent, phone: e.target.value })} />
          <FormControl>
            <InputLabel>Группа</InputLabel>
            <Select value={editStudent?.group_id || ''} label="Группа" onChange={(e) => setEditStudent({ ...editStudent, group_id: e.target.value })}>
              {groups.map((g) => <MenuItem key={g.id} value={String(g.id)}>{g.name}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditStudent(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleUpdateStudent}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(editTeacher)} onClose={() => setEditTeacher(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Редактирование преподавателя</DialogTitle>
        <DialogContent sx={editDialogContentSx}>
          <TextField label="ФИО" value={editTeacher?.full_name || ''} onChange={(e) => setEditTeacher({ ...editTeacher, full_name: e.target.value })} />
          <TextField label="Email" value={editTeacher?.email || ''} onChange={(e) => setEditTeacher({ ...editTeacher, email: e.target.value })} />
          <TextField label="Телефон" value={editTeacher?.phone || ''} onChange={(e) => setEditTeacher({ ...editTeacher, phone: e.target.value })} />
          <TextField label="Специализация" value={editTeacher?.specialization || ''} onChange={(e) => setEditTeacher({ ...editTeacher, specialization: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditTeacher(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleUpdateTeacher}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(editDiscipline)} onClose={() => setEditDiscipline(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Редактирование дисциплины</DialogTitle>
        <DialogContent sx={editDialogContentSx}>
          <TextField label="Название" value={editDiscipline?.name || ''} onChange={(e) => setEditDiscipline({ ...editDiscipline, name: e.target.value })} />
          <TextField label="Код" value={editDiscipline?.code || ''} onChange={(e) => setEditDiscipline({ ...editDiscipline, code: e.target.value })} />
          <TextField label="Часы" type="number" value={editDiscipline?.hours || ''} onChange={(e) => setEditDiscipline({ ...editDiscipline, hours: e.target.value })} />
          <FormControl>
            <InputLabel>Преподаватель</InputLabel>
            <Select
              value={editDiscipline?.teacher_id || ''}
              label="Преподаватель"
              onChange={(e) => setEditDiscipline({ ...editDiscipline, teacher_id: e.target.value })}
            >
              {teachers.map((t) => (
                <MenuItem key={t.id} value={String(t.id)}>{t.full_name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDiscipline(null)}>Отмена</Button>
          <Button variant="contained" onClick={handleUpdateDiscipline}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Подтверждение удаления</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Удалить «{deleteTarget?.name}»? Это действие нельзя отменить.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Отмена</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Удалить
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
