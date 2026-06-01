import React from 'react';
import { Box, Typography } from '@mui/material';

export default function PageHeader({ title, subtitle, actions }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 2,
        mb: 3,
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        background: (t) =>
          t.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(21,101,192,0.15) 0%, rgba(13,71,161,0.08) 100%)'
            : 'linear-gradient(135deg, rgba(21,101,192,0.1) 0%, rgba(255,255,255,0.95) 60%, rgba(66,165,245,0.08) 100%)',
        border: 1,
        borderColor: (t) => (t.palette.mode === 'dark' ? 'divider' : 'rgba(21,101,192,0.12)'),
        boxShadow: (t) =>
          t.palette.mode === 'dark' ? 'none' : '0 4px 24px rgba(21,101,192,0.08)',
      }}
    >
      <Box sx={{ borderLeft: 4, borderColor: 'primary.main', pl: 2 }}>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
    </Box>
  );
}
