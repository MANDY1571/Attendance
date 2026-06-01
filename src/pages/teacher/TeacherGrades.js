import React, { useEffect, useState } from 'react';
import {
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import client from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { useNotification } from '../../context/NotificationContext';
import { formatApiError } from '../../utils/apiError';

export default function TeacherGrades() {
  const { showNotification } = useNotification();
  const [groups, setGroups] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState({});
  const [groupId, setGroupId] = useState('');
  const [disciplineId, setDisciplineId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([client.get('/groups'), client.get('/disciplines'), client.get('/teachers/me')]).then(
      ([gr, disc, me]) => {
        setGroups(gr.data);
        setDisciplines(disc.data);
        if (me.data.assigned_group_id) {
          setGroupId(String(me.data.assigned_group_id));
        }
      },
    );
  }, []);

  const loadStudents = async () => {
    if (!groupId || !disciplineId) {
      showNotification('Выберите группу и дисциплину', 'warning');
      return;
    }
    setLoading(true);
    try {
      const [studentsRes, gradesRes] = await Promise.all([
        client.get('/students', { params: { group_id: groupId } }),
        client.get('/grades', { params: { group_id: groupId, discipline_id: disciplineId } }),
      ]);
      setStudents(studentsRes.data);
      const map = {};
      gradesRes.data.forEach((g) => {
        map[g.student_id] = { grade: String(g.grade), note: g.note || '' };
      });
      studentsRes.data.forEach((s) => {
        if (!map[s.id]) map[s.id] = { grade: '', note: '' };
      });
      setGrades(map);
    } finally {
      setLoading(false);
    }
  };

  const saveGrades = async () => {
    if (!disciplineId) return;
    setSaving(true);
    try {
      const tasks = students
        .filter((s) => {
          const g = grades[s.id]?.grade;
          return g && Number(g) >= 2 && Number(g) <= 5;
        })
        .map((s) =>
          client.put('/grades', {
            student_id: s.id,
            discipline_id: Number(disciplineId),
            grade: Number(grades[s.id].grade),
            note: grades[s.id].note?.trim() || null,
          }),
        );
      await Promise.all(tasks);
      showNotification('Оценки сохранены', 'success');
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка сохранения'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Оценки студентов" subtitle="Оценки и примечания по дисциплинам (2–5)" />
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 180, mr: 2, mb: { xs: 2, sm: 0 } }}>
          <InputLabel>Группа</InputLabel>
          <Select value={groupId} label="Группа" onChange={(e) => setGroupId(e.target.value)}>
            {groups.map((g) => (
              <MenuItem key={g.id} value={String(g.id)}>
                {g.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 220, mr: 2, mb: { xs: 2, sm: 0 } }}>
          <InputLabel>Дисциплина</InputLabel>
          <Select value={disciplineId} label="Дисциплина" onChange={(e) => setDisciplineId(e.target.value)}>
            {disciplines.map((d) => (
              <MenuItem key={d.id} value={String(d.id)}>
                {d.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button variant="contained" onClick={loadStudents} disabled={!groupId || !disciplineId || loading}>
          Загрузить
        </Button>
      </Paper>

      {students.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Студент</TableCell>
                <TableCell width={100}>Оценка</TableCell>
                <TableCell>Примечание</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {students.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.full_name}</TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      type="number"
                      inputProps={{ min: 2, max: 5, step: 1 }}
                      placeholder="—"
                      value={grades[s.id]?.grade || ''}
                      onChange={(e) =>
                        setGrades((prev) => ({
                          ...prev,
                          [s.id]: { ...prev[s.id], grade: e.target.value },
                        }))
                      }
                      sx={{ width: 80 }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Комментарий к оценке"
                      value={grades[s.id]?.note || ''}
                      onChange={(e) =>
                        setGrades((prev) => ({
                          ...prev,
                          [s.id]: { ...prev[s.id], note: e.target.value },
                        }))
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Button variant="contained" color="success" sx={{ mt: 2 }} onClick={saveGrades} disabled={saving}>
            Сохранить оценки
          </Button>
        </Paper>
      )}
    </>
  );
}
