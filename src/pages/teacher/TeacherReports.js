import React, { useEffect, useState } from 'react';
import { Button, Chip, FormControl, InputLabel, MenuItem, Select, TextField } from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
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

export default function TeacherReports() {
  const { showNotification } = useNotification();
  const [groups, setGroups] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [filters, setFilters] = useState({ group_id: '', discipline_id: '', date_from: '', date_to: '' });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    client.get('/groups').then(({ data }) => setGroups(data));
    client.get('/disciplines').then(({ data }) => setDisciplines(data));
  }, []);

  const buildParams = () => {
    const params = {};
    if (filters.group_id) params.group_id = filters.group_id;
    if (filters.discipline_id) params.discipline_id = filters.discipline_id;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    return params;
  };

  const loadReport = async () => {
    setLoading(true);
    try {
      const { data } = await client.get('/attendance', { params: buildParams() });
      setRecords(data);
      setLoaded(true);
    } catch {
      showNotification('Ошибка загрузки отчёта', 'error');
    } finally {
      setLoading(false);
    }
  };

  const download = async (format) => {
    try {
      await downloadAttendanceReport(client, format, buildParams());
      showNotification(`Экспорт ${format.toUpperCase()} выполнен`, 'success');
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка экспорта'), 'error');
    }
  };

  const columns = [
    { id: 'class_date', label: 'Дата', render: (r) => formatDate(r.class_date), minWidth: 90 },
    { id: 'student_name', label: 'Студент', minWidth: 160, maxWidth: 200, wrap: true },
    { id: 'group_name', label: 'Группа', minWidth: 120 },
    { id: 'discipline_name', label: 'Дисциплина', minWidth: 180, maxWidth: 260, wrap: true },
    { id: 'status', label: 'Статус', render: (r) => <AttendanceStatusChip status={r.status} /> },
    { id: 'reason', label: 'Причина', maxWidth: 160, wrap: true, render: (r) => r.reason || '—' },
  ];

  return (
    <>
      <PageHeader
        title="Отчёты по посещаемости"
        subtitle="Фильтрация и выгрузка данных"
        actions={
          loaded ? <Chip label={`Записей: ${records.length}`} color="primary" variant="outlined" /> : null
        }
      />
      <FilterBar>
        <FormControl sx={{ minWidth: 140 }} size="small">
          <InputLabel>Группа</InputLabel>
          <Select value={filters.group_id} label="Группа" onChange={(e) => setFilters((f) => ({ ...f, group_id: e.target.value }))}>
            <MenuItem value="">Все</MenuItem>
            {groups.map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 160 }} size="small">
          <InputLabel>Дисциплина</InputLabel>
          <Select value={filters.discipline_id} label="Дисциплина" onChange={(e) => setFilters((f) => ({ ...f, discipline_id: e.target.value }))}>
            <MenuItem value="">Все</MenuItem>
            {disciplines.map((d) => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
          </Select>
        </FormControl>
        <TextField type="date" label="С" size="small" value={filters.date_from} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))} InputLabelProps={{ shrink: true }} />
        <TextField type="date" label="По" size="small" value={filters.date_to} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))} InputLabelProps={{ shrink: true }} />
        <Button variant="contained" onClick={loadReport}>Сформировать</Button>
        <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => download('csv')}>CSV</Button>
        <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => download('pdf')}>PDF</Button>
      </FilterBar>
      {loading ? (
        <TableSkeleton />
      ) : loaded ? (
        <DataTable columns={columns} rows={records} searchKeys={['student_name', 'group_name', 'discipline_name']} emptyTitle="Нет записей" />
      ) : null}
    </>
  );
}
