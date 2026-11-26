import React, { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box, Card, Typography, Button, TextField, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TablePagination, Chip, IconButton, Tooltip,
  InputAdornment, Alert, Snackbar, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogContentText,
  DialogActions, Stack
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AltRoute as RouteIcon,
  DirectionsRun as RunIcon,
  Store as StoreIcon,
  LocationOn as LocationIcon,
  AccessTime as TimeIcon
} from '@mui/icons-material';
import { fetchRoutes, createRoute, updateRoute, deleteRoute } from '../../../redux/slices/visitRouteSlice';
import { crmService } from '../../../services/crmServices';
import RouteModal from './RouteModal';

export default function RouteListPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.caAuth);
  const companyId = user?.companyId;

  const { items: routes, totalCount, loading, error } = useSelector((state) => state.visitRoutes);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [states, setStates] = useState([]);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [routeToDelete, setRouteToDelete] = useState(null);

  // Notification snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const loadData = useCallback(() => {
    if (!companyId) return;
    dispatch(
      fetchRoutes({
        companyId,
        params: {
          search: searchTerm || undefined,
          status: statusFilter || undefined,
          stateId: stateFilter || undefined,
          page: page + 1,
          pageSize: rowsPerPage,
        },
      })
    );
  }, [dispatch, companyId, searchTerm, statusFilter, stateFilter, page, rowsPerPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (companyId) {
      crmService.getStates(companyId).then((res) => {
        setStates(res.data?.data || []);
      }).catch(() => {});
    }
  }, [companyId]);

  const handleOpenAdd = () => {
    setEditingRoute(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (route) => {
    setEditingRoute(route);
    setModalOpen(true);
  };

  const handleModalSubmit = async (payload) => {
    if (editingRoute) {
      const res = await dispatch(updateRoute({ companyId, id: editingRoute.id, data: payload }));
      if (res.error) throw new Error(res.error.message || 'Failed to update route');
      setSnackbar({ open: true, message: 'Route updated successfully!', severity: 'success' });
    } else {
      const res = await dispatch(createRoute({ companyId, data: payload }));
      if (res.error) throw new Error(res.error.message || 'Failed to create route');
      setSnackbar({ open: true, message: 'Route created successfully!', severity: 'success' });
    }
    loadData();
  };

  const handleDeleteConfirm = async () => {
    if (!routeToDelete) return;
    const res = await dispatch(deleteRoute({ companyId, id: routeToDelete.id }));
    if (res.error) {
      setSnackbar({ open: true, message: res.error.message || 'Failed to delete route', severity: 'error' });
    } else {
      setSnackbar({ open: true, message: 'Route deleted successfully!', severity: 'success' });
      loadData();
    }
    setDeleteDialogOpen(false);
    setRouteToDelete(null);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <RouteIcon color="primary" /> Route Master
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Define standard field sales routes, corridors, and primary representative assignments
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{ borderRadius: 1, px: 2.5 }}
        >
          Add Route
        </Button>
      </Stack>

      {/* Filters Card */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 1 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <TextField
            size="small"
            placeholder="Search route name or code..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            sx={{ flex: 1, minWidth: 220 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            select
            size="small"
            label="State"
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All States</MenuItem>
            {states.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.stateName}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Inactive">Inactive</MenuItem>
          </TextField>
        </Stack>
      </Card>

      {/* Table Card */}
      <Card sx={{ borderRadius: 1, overflow: 'hidden' }}>
        {error && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        )}

        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'action.hover' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Route Code</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Route Name & Path</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Territory</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Distance & Time</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Assigned Rep</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Outlets / Visits</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={32} />
                    <Typography variant="body2" sx={{ mt: 1 }} color="text.secondary">
                      Loading routes...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : routes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <RouteIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                      No routes found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Create your first route corridor to map visit customers and beat plans.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                routes.map((route) => (
                  <TableRow key={route.id} hover>
                    <TableCell>
                      <Chip
                        label={route.routeCode}
                        size="small"
                        variant="outlined"
                        sx={{ fontFamily: 'monospace', fontWeight: 700, borderRadius: 1 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {route.routeName}
                      </Typography>
                      {(route.startLocation || route.endLocation) && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          {route.startLocation || 'Start'} ➔ {route.endLocation || 'End'}
                        </Typography>
                      )}
                      {route.description && (
                        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', maxWidth: 260 }} noWrap>
                          {route.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {route.cityName || route.stateName ? (
                        <Typography variant="body2">
                          {route.cityName ? `${route.cityName}, ` : ''}
                          {route.stateName || ''}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.disabled">
                          —
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.5}>
                        {route.distanceKm ? (
                          <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <RunIcon fontSize="inherit" color="action" /> {route.distanceKm} km
                          </Typography>
                        ) : null}
                        {route.estimatedDurationHours ? (
                          <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <TimeIcon fontSize="inherit" color="action" /> {route.estimatedDurationHours} hrs
                          </Typography>
                        ) : null}
                        {!route.distanceKm && !route.estimatedDurationHours && (
                          <Typography variant="caption" color="text.disabled">—</Typography>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {route.assignedEmployeeName ? (
                        <Chip
                          label={route.assignedEmployeeName}
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                      ) : (
                        <Typography variant="caption" color="text.disabled">
                          Unassigned
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Tooltip title="Visit Customers on this route">
                          <Chip
                            icon={<StoreIcon fontSize="small" />}
                            label={route.totalCustomers || 0}
                            size="small"
                            variant="filled"
                            sx={{ bgcolor: 'action.selected', fontWeight: 600 }}
                          />
                        </Tooltip>
                        <Tooltip title="Total Visits logged">
                          <Chip
                            icon={<LocationIcon fontSize="small" />}
                            label={route.totalVisits || 0}
                            size="small"
                            color="info"
                            variant="outlined"
                          />
                        </Tooltip>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={route.status}
                        size="small"
                        color={route.status === 'Active' ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit Route">
                        <IconButton size="small" onClick={() => handleOpenEdit(route)} color="primary">
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Route">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setRouteToDelete(route);
                            setDeleteDialogOpen(true);
                          }}
                          color="error"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      {/* Add / Edit Modal */}
      <RouteModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        editingRoute={editingRoute}
        companyId={companyId}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete Route</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete route <strong>{routeToDelete?.routeName}</strong> ({routeToDelete?.routeCode})?
            This will unlink the route from visits and beat plans.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
