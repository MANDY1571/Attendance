import React from 'react';
import { Avatar } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { mediaUrl, userInitials } from '../../utils/media';

export default function UserAvatar({ user, size = 40, sx, ...props }) {
  const { avatarVersion } = useAuth();
  const src = mediaUrl(user?.avatar_url, avatarVersion);

  return (
    <Avatar
      key={`${user?.id}-${avatarVersion}-${user?.avatar_url || ''}`}
      src={src || undefined}
      alt={user?.full_name || 'User'}
      imgProps={{ referrerPolicy: 'no-referrer' }}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        bgcolor: 'primary.main',
        border: 2,
        borderColor: 'background.paper',
        boxShadow: '0 2px 12px rgba(21,101,192,0.25)',
        ...sx,
      }}
      {...props}
    >
      {userInitials(user?.full_name)}
    </Avatar>
  );
}
