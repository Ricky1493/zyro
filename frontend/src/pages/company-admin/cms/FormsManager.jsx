import React, { useState } from 'react';
import { 
  Box, Typography, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Chip, IconButton,
  Tooltip, Tabs, Tab
} from '@mui/material';
import { Visibility, Delete, Download } from '@mui/icons-material';

export default function FormsManager() {
  const [tabValue, setTabValue] = useState(0);
  
  const mockSubmissions = [
    { id: 1, form: 'Contact Us', name: 'John Doe', email: 'john@example.com', date: '2026-06-25', status: 'New' },
    { id: 2, form: 'Dealer Inquiry', name: 'Acme Corp', email: 'sales@acme.com', date: '2026-06-24', status: 'Reviewed' },
    { id: 3, form: 'Contact Us', name: 'Jane Smith', email: 'jane@smith.net', date: '2026-06-22', status: 'Responded' },
  ];

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Forms & Submissions</Typography>
      </Box>

      <Paper sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }} elevation={0}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
            <Tab label="Recent Submissions" sx={{ fontWeight: 600 }} />
            <Tab label="Form Settings" sx={{ fontWeight: 600 }} />
          </Tabs>
        </Box>

        {tabValue === 0 && (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: 'background.default' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Form Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mockSubmissions.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{row.date}</TableCell>
                    <TableCell>
                      <Chip label={row.form} size="small" variant="outlined" color="primary" />
                    </TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>
                      <Chip 
                        label={row.status} 
                        size="small" 
                        color={row.status === 'New' ? 'error' : row.status === 'Reviewed' ? 'warning' : 'success'} 
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="View Details">
                        <IconButton size="small" color="primary"><Visibility fontSize="small" /></IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error"><Delete fontSize="small" /></IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {tabValue === 1 && (
          <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Form Builder Coming Soon</Typography>
            <Typography variant="body2">You will be able to customize fields for your Contact Us and custom forms here.</Typography>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
