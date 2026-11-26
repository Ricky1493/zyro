import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Button, Chip, IconButton, Tooltip, Stack
} from '@mui/material';
import { Add, Visibility, Edit, Delete, EventNote, Map as MapIcon } from '@mui/icons-material';
import { fetchBeatPlans, deleteBeatPlan } from '../../redux/slices/beatPlanSlice';
import { toast } from 'react-hot-toast';
import BulkVisitPlannerModal from './BulkVisitPlannerModal';

export default function BeatPlanListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { items, totalCount, loading } = useSelector(s => s.beatPlans);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [selectedPlanForBulk, setSelectedPlanForBulk] = useState(null);

  const loadData = () => {
    if (user?.companyId) {
      dispatch(fetchBeatPlans({
        companyId: user.companyId,
        params: { page: page + 1, pageSize: rowsPerPage }
      }));
    }
  };

  useEffect(() => {
    loadData();
  }, [dispatch, user?.companyId, page, rowsPerPage]);

  const handleDelete = async (id) => {
    if(window.confirm('Are you sure you want to delete this beat plan?')) {
      try {
        await dispatch(deleteBeatPlan({ companyId: user.companyId, id })).unwrap();
        toast.success('Beat plan deleted');
        loadData();
      } catch (err) { toast.error(err || 'Failed to delete'); }
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Beat Plans</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage recurring dealer circuits and schedule bulk field visits
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<MapIcon />}
            onClick={() => navigate('/ca/field-sales/map-view')}
            sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 600 }}
          >
            Live Operations Map
          </Button>
          <Button
            variant="contained"
            color="secondary"
            startIcon={<EventNote />}
            onClick={() => {
              setSelectedPlanForBulk(null);
              setBulkModalOpen(true);
            }}
            sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 700 }}
          >
            Bulk Schedule Visits
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/ca/field-sales/beat-plans/new')}
            sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 700 }}
          >
            Create Beat Plan
          </Button>
        </Stack>
      </Box>

      <Paper sx={{ borderRadius: 1, overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                <TableCell sx={{ fontWeight: 'bold' }}>Beat Name</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Employee</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Area / Route</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Day</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 'bold', textAlign: 'right' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} align="center">Loading...</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center">No beat plans found.</TableCell></TableRow>
              ) : (
                items.map(plan => (
                  <TableRow key={plan.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{plan.beatName}</TableCell>
                    <TableCell>{plan.salesExecutiveName}</TableCell>
                    <TableCell>
                      {plan.area} <br/> <Typography variant="caption" color="textSecondary">{plan.route}</Typography>
                    </TableCell>
                    <TableCell>{plan.dayOfWeek}</TableCell>
                    <TableCell>
                      <Chip label={plan.status} size="small" color={plan.status === 'Active' ? 'success' : 'default'} />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Bulk Schedule Visits from this Beat">
                        <IconButton
                          color="secondary"
                          onClick={() => {
                            setSelectedPlanForBulk(plan);
                            setBulkModalOpen(true);
                          }}
                        >
                          <EventNote fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Plan">
                        <IconButton onClick={() => navigate(`/ca/field-sales/beat-plans/${plan.id}/edit`)}>
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Plan">
                        <IconButton onClick={() => handleDelete(plan.id)} color="error">
                          <Delete fontSize="small" />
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
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
        />
      </Paper>

      {/* Bulk Visit Planner Dialog */}
      <BulkVisitPlannerModal
        open={bulkModalOpen}
        onClose={() => {
          setBulkModalOpen(false);
          setSelectedPlanForBulk(null);
        }}
        companyId={user?.companyId}
        initialBeatPlan={selectedPlanForBulk}
        onSuccess={() => {
          loadData();
        }}
      />
    </Box>
  );
}
