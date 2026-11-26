import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Chip, CircularProgress, Tooltip, Pagination, Button, alpha, useTheme
} from '@mui/material';
import { ArrowBack, CheckCircle, Block } from '@mui/icons-material';
import api from '../../services/api';
import { companyService } from '../../services/apiServices';

export default function CompanyUsersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();

  const [company, setCompany] = useState(null);
  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, uRes] = await Promise.all([
        companyService.getById(id),
        api.get(`/ca/${id}/employees`, { params: { page, pageSize } })
      ]);
      setCompany(cRes.data.data);
      setUsers(uRes.data.data.items);
      setTotalCount(uRes.data.data.totalCount);
    } catch (err) {
      console.error('Failed to load company users', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, page]);

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Tooltip title="Back to Companies">
          <IconButton onClick={() => navigate('/companies')} sx={{ bgcolor: alpha(theme.palette.primary.main, 0.08) }}>
            <ArrowBack />
          </IconButton>
        </Tooltip>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Users List</Typography>
          {company && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Showing all registered users for <strong>{company.companyName}</strong> ({company.companyCode})
            </Typography>
          )}
        </Box>
      </Box>

      <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: '#fafafa' }}>
              <TableRow>
                <TableCell>User</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && users.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5 }}><CircularProgress /></TableCell></TableRow>
              ) : users.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5 }}>No users found</TableCell></TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{user.fullName}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{user.employeeCode}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{user.email}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{user.mobile}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={user.roleName || 'N/A'} size="small" color="primary" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{user.department || '-'}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{user.designation || '-'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={user.isActive ? 'Active' : 'Inactive'} 
                        size="small" 
                        color={user.isActive ? 'success' : 'default'} 
                        variant="outlined" 
                        icon={user.isActive ? <CheckCircle sx={{ fontSize: 14 }} /> : <Block sx={{ fontSize: 14 }} />}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        {totalCount > pageSize && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
            <Pagination
              count={Math.ceil(totalCount / pageSize)}
              page={page}
              onChange={(e, v) => setPage(v)}
              color="primary"
            />
          </Box>
        )}
      </Card>
    </Box>
  );
}
