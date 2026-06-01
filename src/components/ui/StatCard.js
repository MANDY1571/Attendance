import React from 'react';
import { Card, CardActionArea, CardContent, Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function StatCard({
  label,
  value,
  icon: Icon,
  colorKey = 'primary',
  delay = 0,
  onClick,
  to,
}) {
  const clickable = Boolean(onClick || to);

  const cardSx = {
    alignSelf: 'flex-start',
    position: 'relative',
    overflow: 'hidden',
    height: '100%',
    cursor: clickable ? 'pointer' : 'default',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 3,
      background: (t) =>
        `linear-gradient(90deg, ${t.palette[colorKey]?.main || t.palette.primary.main}, ${t.palette[colorKey]?.light || t.palette.primary.light})`,
    },
    ...(clickable && {
      '&:hover': {
        boxShadow: (t) =>
          t.palette.mode === 'dark'
            ? '0 8px 24px rgba(0,0,0,0.4)'
            : '0 12px 32px rgba(21,101,192,0.18)',
      },
    }),
  };

  const content = (
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography color="text.secondary" variant="body2" gutterBottom>
            {label}
          </Typography>
          <Typography variant="h4" component="div" sx={{ fontWeight: 700, color: `${colorKey}.dark` }}>
            {value ?? '—'}
          </Typography>
        </Box>
        {Icon && (
          <Box
            sx={{
              p: 1.25,
              borderRadius: 2.5,
              background: (t) =>
                `linear-gradient(135deg, ${t.palette[colorKey]?.light || t.palette.primary.light}33, ${t.palette[colorKey]?.main || t.palette.primary.main}22)`,
              color: `${colorKey}.main`,
              display: 'flex',
            }}
          >
            <Icon fontSize="small" />
          </Box>
        )}
      </Box>
    </CardContent>
  );

  if (to) {
    return (
      <Card
        component={motion.div}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay }}
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        sx={cardSx}
      >
        <CardActionArea component={RouterLink} to={to} sx={{ height: '100%' }}>
          {content}
        </CardActionArea>
      </Card>
    );
  }

  return (
    <Card
      component={motion.div}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      whileHover={clickable ? { y: -4, transition: { duration: 0.2 } } : undefined}
      onClick={onClick}
      sx={cardSx}
    >
      {content}
    </Card>
  );
}
