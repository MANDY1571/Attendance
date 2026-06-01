import React, { useEffect, useState } from 'react';

import {

  Alert,

  Box,

  Button,

  FormControl,

  InputLabel,

  MenuItem,

  Paper,

  Select,

  Step,

  StepLabel,

  Stepper,

  Table,

  TableBody,

  TableCell,

  TableHead,

  TableRow,

  TextField,

  Typography,

} from '@mui/material';

import client from '../../api/client';

import PageHeader from '../../components/ui/PageHeader';

import { useNotification } from '../../context/NotificationContext';

import { formatApiError } from '../../utils/apiError';



const statuses = [

  { value: 'present', label: 'Явка' },

  { value: 'late', label: 'Опоздание' },

  { value: 'excused_absence', label: 'Пропуск (уваж.)' },

  { value: 'unexcused_absence', label: 'Пропуск (неуваж.)' },

];



const steps = ['Параметры занятия', 'Отметка студентов', 'Сохранение'];



export default function MarkAttendance() {

  const { showNotification } = useNotification();

  const [activeStep, setActiveStep] = useState(0);

  const [groups, setGroups] = useState([]);

  const [disciplines, setDisciplines] = useState([]);

  const [students, setStudents] = useState([]);

  const [groupId, setGroupId] = useState('');

  const [disciplineId, setDisciplineId] = useState('');

  const [classDate, setClassDate] = useState(new Date().toISOString().slice(0, 10));

  const [marks, setMarks] = useState({});

  const [saving, setSaving] = useState(false);



  useEffect(() => {

    client.get('/groups').then(({ data }) => setGroups(data));

    client.get('/disciplines').then(({ data }) => setDisciplines(data));

  }, []);



  const loadStudents = async () => {

    if (!groupId) {

      showNotification('Выберите группу', 'warning');

      return;

    }

    const [studentsRes, gradesRes] = await Promise.all([

      client.get('/students', { params: { group_id: groupId } }),

      client.get('/grades', { params: { group_id: groupId, discipline_id: disciplineId } }),

    ]);

    setStudents(studentsRes.data);

    const gradeMap = {};

    gradesRes.data.forEach((g) => {

      gradeMap[g.student_id] = g;

    });

    const initial = {};

    studentsRes.data.forEach((s) => {

      const existing = gradeMap[s.id];

      initial[s.id] = {

        status: 'present',

        reason: '',

        grade: existing ? String(existing.grade) : '',

        grade_note: existing?.note || '',

      };

    });

    setMarks(initial);

    setActiveStep(1);

  };



  const markAllPresent = () => {

    const next = { ...marks };

    students.forEach((s) => {

      next[s.id] = { ...next[s.id], status: 'present', reason: '' };

    });

    setMarks(next);

    showNotification('Всем отмечена явка', 'info');

  };



  const needsReason = (status) => status === 'excused_absence';



  const validateMarks = () => {

    for (const s of students) {

      const m = marks[s.id];

      if (needsReason(m?.status) && !m?.reason?.trim()) {

        showNotification(`Укажите причину для ${s.full_name}`, 'error');

        return false;

      }

      if (m?.grade && (Number(m.grade) < 2 || Number(m.grade) > 5)) {

        showNotification(`Оценка для ${s.full_name} должна быть от 2 до 5`, 'error');

        return false;

      }

    }

    return true;

  };



  const handleSave = async () => {

    if (!validateMarks()) return;

    setSaving(true);

    setActiveStep(2);

    try {

      const records = students.map((s) => {

        const m = marks[s.id] || {};

        const gradeVal = m.grade ? Number(m.grade) : null;

        return {

          student_id: s.id,

          status: m.status || 'present',

          reason: m.reason?.trim() || null,

          grade: gradeVal >= 2 && gradeVal <= 5 ? gradeVal : null,

          grade_note: m.grade_note?.trim() || null,

        };

      });

      await client.post('/attendance/mark-bulk', {

        group_id: Number(groupId),

        discipline_id: Number(disciplineId),

        class_date: classDate,

        records,

      });

      showNotification('Посещаемость и оценки сохранены', 'success');

      setActiveStep(0);

      setStudents([]);

    } catch (err) {

      showNotification(formatApiError(err, 'Ошибка сохранения'), 'error');

      setActiveStep(1);

    } finally {

      setSaving(false);

    }

  };



  return (

    <>

      <PageHeader title="Фиксация посещаемости" subtitle="Отметка явки и выставление оценок на занятии" />

      <Stepper activeStep={activeStep} sx={{ mb: 3 }}>

        {steps.map((label) => (

          <Step key={label}>

            <StepLabel>{label}</StepLabel>

          </Step>

        ))}

      </Stepper>



      {activeStep === 0 && (

        <Paper variant="outlined" sx={{ p: 3 }}>

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>

            <FormControl sx={{ minWidth: 180 }} size="small">

              <InputLabel>Группа</InputLabel>

              <Select value={groupId} label="Группа" onChange={(e) => setGroupId(e.target.value)}>

                {groups.map((g) => (

                  <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>

                ))}

              </Select>

            </FormControl>

            <FormControl sx={{ minWidth: 200 }} size="small">

              <InputLabel>Дисциплина</InputLabel>

              <Select value={disciplineId} label="Дисциплина" onChange={(e) => setDisciplineId(e.target.value)}>

                {disciplines.map((d) => (

                  <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>

                ))}

              </Select>

            </FormControl>

            <TextField

              type="date"

              label="Дата"

              size="small"

              value={classDate}

              onChange={(e) => setClassDate(e.target.value)}

              InputLabelProps={{ shrink: true }}

            />

          </Box>

          <Button variant="contained" onClick={loadStudents} disabled={!groupId || !disciplineId}>

            Загрузить список студентов

          </Button>

        </Paper>

      )}



      {activeStep === 1 && (

        <Paper variant="outlined" sx={{ p: 2 }}>

          <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>

            <Button size="small" variant="outlined" onClick={markAllPresent}>

              Все «Явка»

            </Button>

            <Button size="small" onClick={() => setActiveStep(0)}>

              Назад

            </Button>

            <Typography variant="caption" color="text.secondary" sx={{ ml: { sm: 1 } }}>

              Причина обязательна только для уважительного пропуска

            </Typography>

          </Box>

          <Box sx={{ overflowX: 'auto' }}>

            <Table size="small">

              <TableHead>

                <TableRow>

                  <TableCell>Студент</TableCell>

                  <TableCell>Статус</TableCell>

                  <TableCell>Причина</TableCell>

                  <TableCell width={80}>Оценка</TableCell>

                  <TableCell minWidth={160}>Примечание к оценке</TableCell>

                </TableRow>

              </TableHead>

              <TableBody>

                {students.map((s) => {

                  const status = marks[s.id]?.status || 'present';

                  const missingReason = needsReason(status) && !marks[s.id]?.reason?.trim();

                  return (

                    <TableRow key={s.id} sx={{ bgcolor: missingReason ? 'error.light' : undefined }}>

                      <TableCell>{s.full_name}</TableCell>

                      <TableCell>

                        <Select

                          size="small"

                          value={status}

                          onChange={(e) =>

                            setMarks((prev) => ({

                              ...prev,

                              [s.id]: { ...prev[s.id], status: e.target.value },

                            }))

                          }

                        >

                          {statuses.map((st) => (

                            <MenuItem key={st.value} value={st.value}>{st.label}</MenuItem>

                          ))}

                        </Select>

                      </TableCell>

                      <TableCell>

                        <TextField

                          size="small"

                          fullWidth

                          placeholder={needsReason(status) ? 'Обязательно' : 'Необязательно'}

                          value={marks[s.id]?.reason || ''}

                          onChange={(e) =>

                            setMarks((prev) => ({

                              ...prev,

                              [s.id]: { ...prev[s.id], reason: e.target.value },

                            }))

                          }

                          error={missingReason}

                        />

                      </TableCell>

                      <TableCell>

                        <TextField

                          size="small"

                          type="number"

                          inputProps={{ min: 2, max: 5, step: 1 }}

                          placeholder="—"

                          value={marks[s.id]?.grade || ''}

                          onChange={(e) =>

                            setMarks((prev) => ({

                              ...prev,

                              [s.id]: { ...prev[s.id], grade: e.target.value },

                            }))

                          }

                          sx={{ width: 72 }}

                        />

                      </TableCell>

                      <TableCell>

                        <TextField

                          size="small"

                          fullWidth

                          placeholder="Комментарий"

                          value={marks[s.id]?.grade_note || ''}

                          onChange={(e) =>

                            setMarks((prev) => ({

                              ...prev,

                              [s.id]: { ...prev[s.id], grade_note: e.target.value },

                            }))

                          }

                        />

                      </TableCell>

                    </TableRow>

                  );

                })}

              </TableBody>

            </Table>

          </Box>

          <Button variant="contained" color="success" sx={{ mt: 2 }} onClick={handleSave} disabled={!students.length}>

            Сохранить

          </Button>

        </Paper>

      )}



      {activeStep === 2 && saving && (

        <Alert severity="info">Сохранение...</Alert>

      )}

    </>

  );

}

