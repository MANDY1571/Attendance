import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import client from '../api/client';
import PageHeader from '../components/ui/PageHeader';
import UserAvatar from '../components/ui/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { ROLE_LABELS } from '../utils/format';
import { formatApiError } from '../utils/apiError';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showNotification } = useNotification();
  const fileRef = useRef(null);
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);

  useEffect(() => {
    if (user?.email) setEmail(user.email);
  }, [user]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarLoading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      await client.post('/me/avatar', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshUser();
      showNotification('Аватар обновлён', 'success');
    } catch (err) {
      showNotification(formatApiError(err, 'Не удалось загрузить аватар'), 'error');
    } finally {
      setAvatarLoading(false);
      e.target.value = '';
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarLoading(true);
    try {
      await client.delete('/me/avatar');
      await refreshUser();
      showNotification('Аватар удалён', 'info');
    } catch (err) {
      showNotification(formatApiError(err, 'Ошибка'), 'error');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword && newPassword !== confirmPassword) {
      setError('Новые пароли не совпадают');
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setError('Новый пароль должен быть не менее 6 символов');
      return;
    }
    if (email === user.email && !newPassword) {
      setError('Измените email или пароль');
      return;
    }

    setLoading(true);
    try {
      const payload = { email };
      if (newPassword) {
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      await client.patch('/me', payload);
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showNotification('Профиль обновлён', 'success');
    } catch (err) {
      setError(formatApiError(err, 'Ошибка сохранения'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="Личный кабинет" subtitle="Аватар и учётная запись" />
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, maxWidth: 560 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ sm: 'center' }} sx={{ mb: 3 }}>
          <Box sx={{ position: 'relative', alignSelf: { xs: 'center', sm: 'flex-start' } }}>
            <UserAvatar user={user} size={96} />
            <IconButton
              size="small"
              color="primary"
              onClick={() => fileRef.current?.click()}
              disabled={avatarLoading}
              sx={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                bgcolor: 'background.paper',
                boxShadow: 2,
                '&:hover': { bgcolor: 'background.paper' },
              }}
            >
              <PhotoCameraIcon fontSize="small" />
            </IconButton>
            <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleAvatarChange} />
          </Box>
          <Box sx={{ flex: 1, textAlign: { xs: 'center', sm: 'left' } }}>
            <Typography variant="h6">{user?.full_name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {ROLE_LABELS[user?.role] || user?.role}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {user?.email}
            </Typography>
            {user?.avatar_url && (
              <Button
                size="small"
                color="inherit"
                startIcon={<DeleteOutlineIcon />}
                onClick={handleAvatarRemove}
                disabled={avatarLoading}
                sx={{ mt: 1 }}
              >
                Удалить фото
              </Button>
            )}
          </Box>
        </Stack>

        <Divider sx={{ mb: 3 }} />
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSave}>
          <TextField
            fullWidth
            label="Email"
            type="email"
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
            Смена пароля
          </Typography>
          <TextField
            fullWidth
            label="Текущий пароль"
            type={showCurrent ? 'text' : 'password'}
            margin="normal"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowCurrent((v) => !v)} edge="end">
                    {showCurrent ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            fullWidth
            label="Новый пароль"
            type={showNew ? 'text' : 'password'}
            margin="normal"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowNew((v) => !v)} edge="end">
                    {showNew ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            fullWidth
            label="Подтверждение нового пароля"
            type="password"
            margin="normal"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 3 }} disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить изменения'}
          </Button>
        </Box>
      </Paper>
    </>
  );
}
