import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Link,
  TextField,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import client from '../../api/client';
import { useNotification } from '../../context/NotificationContext';
import AuthLayout from '../layout/AuthLayout';
import { formatApiError } from '../../utils/apiError';

export default function ForgotPassword() {
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const [studentTicket, setStudentTicket] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!studentTicket.trim()) {
      setError('Укажите номер студенческого билета');
      return;
    }
    if (newPassword.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    setLoading(true);
    try {
      await client.post('/auth/forgot-password', {
        student_ticket: studentTicket.trim(),
        new_password: newPassword,
      });
      showNotification('Пароль изменён. Войдите с новым паролем', 'success');
      navigate('/login');
    } catch (err) {
      setError(formatApiError(err, 'Не удалось сменить пароль'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Восстановление пароля"
      subtitle="Введите номер студенческого билета и новый пароль"
    >
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          label="Номер студенческого билета"
          margin="normal"
          value={studentTicket}
          onChange={(e) => setStudentTicket(e.target.value)}
          required
          autoComplete="off"
        />
        <TextField
          fullWidth
          label="Новый пароль"
          type={showPassword ? 'text' : 'password'}
          margin="normal"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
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
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 3 }} disabled={loading}>
          {loading ? 'Сохранение...' : 'Сменить пароль'}
        </Button>
      </Box>
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Link component={RouterLink} to="/login">
          Вернуться ко входу
        </Link>
      </Box>
    </AuthLayout>
  );
}
