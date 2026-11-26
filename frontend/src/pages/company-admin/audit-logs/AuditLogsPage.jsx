import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Chip, Pagination, CircularProgress, TextField, Button, InputAdornment, MenuItem
} from '@mui/material';
import { Search, FilterList } from '@mui/icons-material';
import { fetchAuditLogs } from '../../../redux/slices/auditLogSlice';
import dayjs from 'dayjs';

export default function AuditLogsPage() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { items, totalCount, page, loading } = useSelector(s => s.auditLogs);
  const [currentPage, setCurrentPage] = useState(1);
  const today = new Date().toISOString().split('T')[0];
  const [filters, setFilters] = useState({
    fromDate: today,
    toDate: today,
    action: ''
  });
  const pageSize = 20;

  useEffect(() => {
    if (user?.companyId) {
      const params = { page: currentPage, pageSize };
      if (filters.action) params.action = filters.action;
      if (filters.fromDate) params.fromDate = filters.fromDate;
      if (filters.toDate) params.toDate = filters.toDate;
      
      dispatch(fetchAuditLogs({
        companyId: user.companyId,
        params
      }));
    }
  }, [dispatch, user, currentPage, filters.action, filters.fromDate, filters.toDate]);

  const getActionColor = (action) => {
    if (action.includes('CREATE') || action.includes('LOGIN')) return 'success';
    if (action.includes('UPDATE')) return 'info';
    if (action.includes('DELETE') || action.includes('FAIL')) return 'error';
    return 'default';
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Audit Logs</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Track system activity and user actions.</Typography>
        </Box>
      </Box>

      <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <Box sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center', borderBottom: '1px solid #eee', flexWrap: 'wrap' }}>
          <TextField
            select
            label="Action Type"
            size="small"
            value={filters.action}
            onChange={(e) => { setFilters({ ...filters, action: e.target.value }); setCurrentPage(1); }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">All Actions</MenuItem>
            <MenuItem value="LOGIN">Login</MenuItem>
            <MenuItem value="LEAD_CREATE">Lead Created</MenuItem>
            <MenuItem value="LEAD_UPDATE">Lead Updated</MenuItem>
            <MenuItem value="LEAD_IMPORT">Lead Imported</MenuItem>
            <MenuItem value="FOLLOWUP_CREATE">Follow-up Added</MenuItem>
            <MenuItem value="NOTE_CREATE">Note Added</MenuItem>
            <MenuItem value="DOCUMENT_UPLOAD">Document Uploaded</MenuItem>
          </TextField>
          
          <TextField
            label="From Date"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={filters.fromDate}
            onChange={(e) => { setFilters({ ...filters, fromDate: e.target.value }); setCurrentPage(1); }}
            sx={{ minWidth: 140 }}
          />
          <TextField
            label="To Date"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={filters.toDate}
            onChange={(e) => { setFilters({ ...filters, toDate: e.target.value }); setCurrentPage(1); }}
            sx={{ minWidth: 140 }}
          />

          <Button 
            variant="text" 
            size="small" 
            onClick={() => { setFilters({ action: '', fromDate: '', toDate: '' }); setCurrentPage(1); }}
            disabled={!filters.action && !filters.fromDate && !filters.toDate}
          >
            Clear Filters
          </Button>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#fafafa' }}>
              <TableRow>
                <TableCell>Date & Time</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>IP Address</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5 }}><CircularProgress /></TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5 }}>No logs found</TableCell></TableRow>
              ) : (
                items.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2">{dayjs(log.createdAt).format('DD MMM YYYY')}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{dayjs(log.createdAt).format('hh:mm A')}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{log.userName || 'System'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={log.action} size="small" color={getActionColor(log.action)} variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{log.description}</Typography>
                      {log.entityType && (
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {log.entityType} #{log.entityId}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell><Typography variant="body2" sx={{ fontFamily: 'monospace' }}>{log.ipAddress || '-'}</Typography></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {totalCount > 0 && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
            <Pagination
              count={Math.ceil(totalCount / pageSize)}
              page={currentPage}
              onChange={(e, v) => setCurrentPage(v)}
              color="primary"
            />
          </Box>
        )}
      </Card>
    </Box>
  );
}
