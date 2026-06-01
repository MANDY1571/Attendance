import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  Link,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import client from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import AuthLayout from '../layout/AuthLayout';
import { buildFullName, validateFullName } from '../../utils/validateFullName';
import { formatApiError } from '../../utils/apiError';

export default function Register() {
  const { register } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [form, setForm] = useState({
    lastName: '',
    firstName: '',
    patronymic: '',
    email: '',
    password: '',
    confirm: '',
    group_id: '',
    student_ticket: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    client.get('/auth/register-options').then(({ data }) => setGroups(data));
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const fullName = buildFullName(form.lastName, form.firstName, form.patronymic);
    const fioError = validateFullName(fullName);
    if (fioError) {
      setError(fioError);
      return;
    }
    if (!form.group_id) {
      setError('Выберите учебную группу');
      return;
    }
    if (!form.student_ticket.trim()) {
      setError('Укажите номер студенческого билета');
      return;
    }
    if (form.password.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Пароли не совпадают');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: fullName,
        email: form.email,
        password: form.password,
        group_id: Number(form.group_id),
        student_ticket: form.student_ticket.trim(),
      });
      showNotification('Регистрация выполнена. Войдите в систему.', 'success');
      navigate('/login');
    } catch (err) {
      setError(formatApiError(err, 'Ошибка регистрации'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Регистрация студента" subtitle="Создайте аккаунт для доступа к журналу посещаемости">
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Укажите фамилию, имя и отчество полностью
      </Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <TextField fullWidth label="Фамилия" margin="normal" value={form.lastName} onChange={handleChange('lastName')} required />
        <TextField fullWidth label="Имя" margin="normal" value={form.firstName} onChange={handleChange('firstName')} required />
        <TextField fullWidth label="Отчество" margin="normal" value={form.patronymic} onChange={handleChange('patronymic')} required />
        <TextField fullWidth label="Email" type="email" margin="normal" value={form.email} onChange={handleChange('email')} required />
        <TextField fullWidth label="Номер студенческого билета" margin="normal" value={form.student_ticket} onChange={handleChange('student_ticket')} required />
        <FormControl fullWidth margin="normal" required>
          <InputLabel>Учебная группа</InputLabel>
          <Select value={form.group_id} label="Учебная группа" onChange={handleChange('group_id')}>
            {groups.map((g) => (
              <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          fullWidth
          label="Пароль"
          type={showPassword ? 'text' : 'password'}
          margin="normal"
          value={form.password}
          onChange={handleChange('password')}
          required
          inputProps={{ minLength: 6 }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPassword((v) => !v)} edge="end">
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
        <TextField
          fullWidth
          label="Подтверждение пароля"
          type="password"
          margin="normal"
          value={form.confirm}
          onChange={handleChange('confirm')}
          required
        />
        <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 3 }} disabled={loading}>
          {loading ? 'Регистрация...' : 'Зарегистрироваться'}
        </Button>
      </Box>
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Link component={RouterLink} to="/login">
          Уже есть аккаунт? Войти
        </Link>
      </Box>
    </AuthLayout>
  );
}
