import React from 'react';
import { Paper } from '@mui/material';

export default function FilterBar({ children }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        mb: 2,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 2,
        alignItems: 'flex-end',
      }}
    >
      {children}
    </Paper>
  );
}
