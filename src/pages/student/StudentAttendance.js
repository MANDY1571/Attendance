import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Chip,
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
  Typography,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import GradeIcon from '@mui/icons-material/Grade';
import client from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import FilterBar from '../../components/ui/FilterBar';
import DataTable from '../../components/ui/DataTable';
import AttendanceStatusChip from '../../components/ui/AttendanceStatusChip';
import { TableSkeleton } from '../../components/ui/LoadingState';
import { formatDate } from '../../utils/format';
import { useNotification } from '../../context/NotificationContext';
import { downloadAttendanceReport } from '../../utils/downloadReport';
import { formatApiError } from '../../utils/apiError';

export default function StudentAttendance() {
  const { showNotification } = useNotification();
  const [records, setRecords] = useState([]);
  const [grades, setGrades] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [disciplineId, setDisciplineId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = disciplineId ? { discipline_id: disciplineId } : {};
      const [attendanceRes, gradesRes] = await Promise.all([
        client.get('/attendance', { params }),
        client.get('/grades', { params }),
      ]);
      setRecords(attendanceRes.data);
      setGrades(gradesRes.data);
    } finally {
      setLoading(false);
    }
  }, [disciplineId]);

  useEffect(() => {
    client.get('/disciplines').then(({ data }) => setDisciplines(data));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const download = async (format) => {
    try {
      const params = disciplineId ? { discipline_id: disciplineId } : {};
      await downloadAttendanceReport(client, format, params);
      showNotification(`Отчёт ${format.toUpperCase()} загружен`, 'success');
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка экспорта'), 'error');
    }
  };

  const columns = [
    { id: 'class_date', label: 'Дата', render: (r) => formatDate(r.class_date) },
    { id: 'discipline_name', label: 'Дисциплина' },
    { id: 'group_name', label: 'Группа' },
    { id: 'status', label: 'Статус', render: (r) => <AttendanceStatusChip status={r.status} /> },
    { id: 'reason', label: 'Причина', render: (r) => r.reason || '—' },
  ];

  const gradeByDiscipline = grades.reduce((acc, g) => {
    acc[g.discipline_id] = g;
    return acc;
  }, {});

  const uniqueGradeDisciplines = Object.values(
    grades.reduce((acc, g) => {
      acc[g.discipline_id] = g;
      return acc;
    }, {}),
  );

  return (
    <>
      <PageHeader
        title="Моя посещаемость"
        subtitle="История занятий, оценки и экспорт"
        actions={
          <>
            <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => download('csv')}>
              CSV
            </Button>
            <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => download('pdf')}>
              PDF
            </Button>
          </>
        }
      />

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
          <GradeIcon color="secondary" />
          <Typography variant="h6">Оценки по дисциплинам</Typography>
        </Stack>
        {uniqueGradeDisciplines.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Оценки пока не выставлены преподавателем
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Дисциплина</TableCell>
                <TableCell align="center">Оценка</TableCell>
                <TableCell>Примечание</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {uniqueGradeDisciplines.map((g) => (
                <TableRow key={g.discipline_id}>
                  <TableCell>{g.discipline_name}</TableCell>
                  <TableCell align="center">
                    <Chip label={g.grade} size="small" color="primary" />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {g.note || '—'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <FilterBar>
        <FormControl sx={{ minWidth: 220 }} size="small">
          <InputLabel>Дисциплина</InputLabel>
          <Select value={disciplineId} label="Дисциплина" onChange={(e) => setDisciplineId(e.target.value)}>
            <MenuItem value="">Все</MenuItem>
            {disciplines.map((d) => (
              <MenuItem key={d.id} value={d.id}>
                {d.name}
                {gradeByDiscipline[d.id] ? ` (${gradeByDiscipline[d.id].grade})` : ''}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </FilterBar>
      {loading ? (
        <TableSkeleton />
      ) : (
        <DataTable
          columns={columns}
          rows={records}
          searchKeys={['discipline_name', 'group_name', 'reason']}
          emptyTitle="Нет записей о посещаемости"
          emptyDescription="Записи появятся после отметки преподавателем"
        />
      )}
    </>
  );
}
