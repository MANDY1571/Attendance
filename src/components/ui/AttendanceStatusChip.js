import React from 'react';
import { Chip } from '@mui/material';
import { STATUS_LABELS } from '../../utils/format';

const STATUS_COLORS = {
  present: 'success',
  late: 'warning',
  excused_absence: 'info',
  unexcused_absence: 'error',
};

export default function AttendanceStatusChip({ status, size = 'small' }) {
  return (
    <Chip
      label={STATUS_LABELS[status] || status}
      color={STATUS_COLORS[status] || 'default'}
      size={size}
      variant="filled"
    />
  );
}
