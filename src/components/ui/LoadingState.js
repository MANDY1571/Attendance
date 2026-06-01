import React from 'react';
import { Box, Skeleton } from '@mui/material';

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <Box>
      <Skeleton height={48} sx={{ mb: 1 }} />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={40} sx={{ mb: 0.5 }} />
      ))}
    </Box>
  );
}

export function StatCardsSkeleton({ count = 4 }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          sm: '1fr 1fr',
          md: 'repeat(3, 1fr)',
          lg: `repeat(${Math.min(count, 5)}, 1fr)`,
        },
        gap: 2,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} variant="rounded" height={100} />
      ))}
    </Box>
  );
}

export default function LoadingState({ variant = 'table' }) {
  if (variant === 'stats') return <StatCardsSkeleton />;
  return <TableSkeleton />;
}
