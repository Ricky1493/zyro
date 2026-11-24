import React from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Box, Typography, LinearProgress, Chip, alpha, useTheme
} from '@mui/material';

export default function DashboardProgressTable({
  columns = ['Project / Task', 'Status', 'Progress', 'Assigned / Date'],
  rows = [],
  emptyText = 'No active tasks or projects.'
}) {
  const theme = useTheme();

  if (!rows || rows.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center', color: '#94a3b8' }}>
        <Typography variant="body2">{emptyText}</Typography>
      </Box>
    );
  }

  return (
    <TableContainer sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 380 }}>
        <TableHead>
          <TableRow sx={{ '& th': { borderBottom: '1px solid #f1f5f9', py: 1.2 } }}>
            {columns.map((col, idx) => (
              <TableCell
                key={idx}
                align={idx === 1 ? 'center' : (idx === 2 ? 'left' : (idx === 3 ? 'right' : 'left'))}
                sx={{
                  color: '#64748b',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  p: 1,
                }}
              >
                {col}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, idx) => {
            const statusColor = row.statusColor || '#10b981';
            const progress = Math.min(100, Math.max(0, row.progress || 0));
            const progressColor = row.progressColor || theme.palette.primary.main;

            return (
              <TableRow
                key={row.id || idx}
                sx={{
                  '& td': { borderBottom: '1px solid #f8fafc', py: 1.4, px: 1 },
                  '&:last-child td': { borderBottom: 'none' },
                  '&:hover': { bgcolor: '#fbfcfe' },
                }}
              >
                {/* Column 1: Name / Title */}
                <TableCell>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      color: '#1e293b',
                    }}
                  >
                    {row.name}
                  </Typography>
                  {row.subtitle && (
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{
                        color: '#94a3b8',
                        fontSize: '0.72rem',
                        display: 'block',
                      }}
                    >
                      {row.subtitle}
                    </Typography>
                  )}
                </TableCell>

                {/* Column 2: Status */}
                <TableCell align="center">
                  <Chip
                    label={row.status}
                    size="small"
                    sx={{
                      bgcolor: alpha(statusColor, 0.1),
                      color: statusColor,
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      borderRadius: 20,
                      height: 22,
                      border: `1px solid ${alpha(statusColor, 0.2)}`,
                    }}
                  />
                </TableCell>

                {/* Column 3: Progress Bar */}
                <TableCell sx={{ minWidth: 100 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: '100%', mr: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={progress}
                        sx={{
                          height: 7,
                          borderRadius: 4,
                          bgcolor: '#f1f5f9',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: progressColor,
                            borderRadius: 4,
                          },
                        }}
                      />
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        color: '#64748b',
                        minWidth: 28,
                      }}
                    >
                      {progress}%
                    </Typography>
                  </Box>
                </TableCell>

                {/* Column 4: Assigned / Date */}
                <TableCell align="right">
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 600,
                      fontSize: '0.75rem',
                      color: '#475569',
                    }}
                  >
                    {row.assigned || row.date || '—'}
                  </Typography>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
