import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Button, IconButton, Chip, CircularProgress, Tooltip
} from '@mui/material';
import { Add, Edit, ContentCopy, Delete, Security } from '@mui/icons-material';
import { fetchRoles } from '../../../redux/slices/roleSlice';
import RoleModal from './RoleModal';

export default function RolesPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { items, loading } = useSelector(s => s.roles);

  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);

  useEffect(() => {
    if (user?.companyId) {
      dispatch(fetchRoles(user.companyId));
    }
  }, [dispatch, user]);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Roles & Permissions</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Manage access control for your company.</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button variant="outlined" startIcon={<Security />} sx={{ borderRadius: 999, textTransform: 'none' }} onClick={() => navigate('/ca/roles/menus')}>
            Role Menu Access
          </Button>
          <Button variant="contained" startIcon={<Add />} sx={{ borderRadius: 1 }} onClick={() => { setEditData(null); setModalOpen(true); }}>
            Create Role
          </Button>
        </Box>
      </Box>

      <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: '#fafafa' }}>
              <TableRow>
                <TableCell>Role Name</TableCell>
                <TableCell>Description</TableCell>
                <TableCell align="center">Users</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5 }}><CircularProgress /></TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5 }}>No roles found</TableCell></TableRow>
              ) : (
                items.map((role) => (
                  <TableRow key={role.id} hover>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 600 }}>{role.roleName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" sx={{ color: 'text.secondary' }}>{role.description}</Typography></TableCell>
                    <TableCell align="center">
                      <Chip label={role.userCount} size="small" />
                    </TableCell>
                    <TableCell>
                      {role.isSystemRole 
                        ? <Chip label="System Default" size="small" color="primary" variant="outlined" /> 
                        : <Chip label="Custom" size="small" color="secondary" variant="outlined" />}
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit Role">
                        <IconButton size="small" color="primary" onClick={() => { setEditData(role); setModalOpen(true); }}>
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Clone Role">
                        <IconButton size="small"><ContentCopy fontSize="small" /></IconButton>
                      </Tooltip>
                      {!role.isSystemRole && (
                        <Tooltip title="Delete">
                          <IconButton size="small" color="error"><Delete fontSize="small" /></IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <RoleModal 
        open={modalOpen} 
        onClose={() => setModalOpen(false)} 
        editData={editData} 
      />
    </Box>
  );
}
