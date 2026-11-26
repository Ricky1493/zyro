import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Tabs, Tab, Button, Chip, IconButton,
  Divider, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, alpha, Card, CardMedia, CardContent, Select, MenuItem, FormControl, InputLabel, LinearProgress
} from '@mui/material';
import { ArrowBack, LocationOn, NoteAdd, Receipt, PhotoCamera, CloudUpload, Image, Delete } from '@mui/icons-material';
import { fetchVisitDetails, clearCurrentVisit, checkInVisit, checkOutVisit, saveVisitNotes, saveVisitOutcome } from '../../redux/slices/visitSlice';
import { toast } from 'react-hot-toast';
import { fieldSalesService } from '../../services/fieldSalesServices';

export default function VisitDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { currentVisit, detailsLoading, actionLoading } = useSelector(s => s.visits);

  const [tabIndex, setTabIndex] = useState(0);
  
  // Photo upload state
  const [photoType, setPhotoType] = useState('Store Photo');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const fileInputRef = useRef(null);
  
  // Dialog States
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [outcomeDialogOpen, setOutcomeDialogOpen] = useState(false);
  
  // Form States
  const [noteData, setNoteData] = useState({ discussionSummary: '', nextAction: '' });
  const [outcomeData, setOutcomeData] = useState({ outcome: 'Completed', notes: '' });

  useEffect(() => {
    if (user?.companyId && id) {
      dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
    }
    return () => { dispatch(clearCurrentVisit()); };
  }, [dispatch, id, user?.companyId]);

  if (detailsLoading || !currentVisit) return <Box sx={{ p: 3, textAlign: 'center' }}><CircularProgress /></Box>;

  const handleCheckIn = async () => {
    try {
      // In a real app, get geolocation here using navigator.geolocation
      await dispatch(checkInVisit({ companyId: user.companyId, id, data: { lat: 0, lng: 0, address: 'Simulated Location', deviceInfo: navigator.userAgent } })).unwrap();
      toast.success('Checked in successfully');
      dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
    } catch (err) { toast.error(err || 'Check-in failed'); }
  };

  const handleCheckOut = async () => {
    try {
      await dispatch(checkOutVisit({ companyId: user.companyId, id, data: { lat: 0, lng: 0, address: 'Simulated Location' } })).unwrap();
      toast.success('Checked out successfully');
      dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
    } catch (err) { toast.error(err || 'Check-out failed'); }
  };

  const handleSaveNote = async () => {
    try {
      await dispatch(saveVisitNotes({ companyId: user.companyId, id, data: noteData })).unwrap();
      toast.success('Notes saved successfully');
      setNoteDialogOpen(false);
      dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
    } catch (err) { toast.error(err || 'Failed to save notes'); }
  };

  const handleSaveOutcome = async () => {
    try {
      await dispatch(saveVisitOutcome({ companyId: user.companyId, id, data: outcomeData })).unwrap();
      toast.success('Outcome saved successfully');
      setOutcomeDialogOpen(false);
      dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
    } catch (err) { toast.error(err || 'Failed to save outcome'); }
  };

  const handlePhotoFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Photo must be under 5MB'); return; }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleUploadPhoto = async () => {
    if (!photoFile) { toast.error('Please select a photo first'); return; }
    setPhotoUploading(true);
    try {
      // Convert to base64 and save as URL (simple approach for now)
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const base64Url = ev.target.result; // Use as photo_url
        await fieldSalesService.saveVisitPhoto(user.companyId, id, photoType, base64Url, '');
        toast.success('Photo uploaded successfully!');
        setPhotoFile(null);
        setPhotoPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
        setPhotoUploading(false);
      };
      reader.readAsDataURL(photoFile);
    } catch (err) {
      toast.error('Failed to upload photo');
      setPhotoUploading(false);
    }
  };

  const renderTabContent = () => {
    switch (tabIndex) {
      case 0: // General
        return (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="textSecondary">Target Outlet / Client</Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {currentVisit.shopOrCompanyName || currentVisit.visitCustomerName || currentVisit.dealerName || currentVisit.customerName || `${currentVisit.leadFirstName || ''} ${currentVisit.leadLastName || ''}`.trim() || 'N/A'}
              </Typography>
              {currentVisit.shopOrCompanyName && currentVisit.visitCustomerName && (
                <Typography variant="caption" color="textSecondary" display="block">
                  Contact: {currentVisit.visitCustomerName} {currentVisit.visitCustomerMobile ? `(${currentVisit.visitCustomerMobile})` : ''}
                </Typography>
              )}
              {currentVisit.routeName && (
                <Typography variant="caption" color="primary.main" display="block" sx={{ mt: 0.5 }}>
                  Route Corridor: {currentVisit.routeName}
                </Typography>
              )}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="textSecondary">Employee</Typography>
              <Typography variant="body1">{currentVisit.employeeName}</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="textSecondary">Purpose</Typography>
              <Typography variant="body1">{currentVisit.purpose}</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="textSecondary">Priority</Typography>
              <Typography variant="body1">{currentVisit.priority}</Typography>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="caption" color="textSecondary">Remarks</Typography>
              <Typography variant="body2">{currentVisit.remarks || 'No remarks provided.'}</Typography>
            </Grid>
          </Grid>
        );
      case 1: // Check-In/Out
        return (
          <Box>
            {currentVisit.checkInOutDetails ? (
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}><LocationOn fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />Check-In Details</Typography>
                    <Typography variant="body2"><strong>Time:</strong> {currentVisit.checkInOutDetails.checkinTime ? new Date(currentVisit.checkInOutDetails.checkinTime).toLocaleString() : 'N/A'}</Typography>
                    <Typography variant="body2"><strong>Address:</strong> {currentVisit.checkInOutDetails.checkinAddress || 'N/A'}</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle2" color="secondary" sx={{ mb: 1 }}><LocationOn fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />Check-Out Details</Typography>
                    <Typography variant="body2"><strong>Time:</strong> {currentVisit.checkInOutDetails.checkoutTime ? new Date(currentVisit.checkInOutDetails.checkoutTime).toLocaleString() : 'N/A'}</Typography>
                    <Typography variant="body2"><strong>Address:</strong> {currentVisit.checkInOutDetails.checkoutAddress || 'N/A'}</Typography>
                    <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}><strong>Duration:</strong> {currentVisit.checkInOutDetails.durationMinutes || 0} mins</Typography>
                  </Paper>
                </Grid>
              </Grid>
            ) : (
              <Typography variant="body2" color="textSecondary">No check-in details recorded yet. Use the Check In button above to start the visit.</Typography>
            )}
          </Box>
        );
      case 2: // Notes
        return (
          <Box>
            {currentVisit.notes?.length > 0 ? (
              currentVisit.notes.map(note => (
                <Paper key={note.id} variant="outlined" sx={{ p: 2, mb: 2 }}>
                  <Typography variant="subtitle2" color="primary">Discussion Summary</Typography>
                  <Typography variant="body2" sx={{ mb: 2 }}>{note.discussionSummary}</Typography>
                  <Typography variant="subtitle2" color="primary">Next Action</Typography>
                  <Typography variant="body2">{note.nextAction}</Typography>
                </Paper>
              ))
            ) : (
              <Typography variant="body2" color="textSecondary">No notes added yet.</Typography>
            )}
            {currentVisit.status === 'In Progress' && (
              <Button variant="outlined" startIcon={<NoteAdd />} onClick={() => setNoteDialogOpen(true)} sx={{ mt: 2 }}>Add Note</Button>
            )}
          </Box>
        );
      case 3: // Photos
        return (
          <Box>
            {/* Upload Control */}
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 1, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                <PhotoCamera sx={{ verticalAlign: 'middle', mr: 1, color: '#6366f1' }} />
                Upload Visit Photo
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 4 }}>
                  <FormControl fullWidth size="small" sx={{ minWidth: 160 }}>
                    <InputLabel id="photo-type-label">Photo Type</InputLabel>
                    <Select labelId="photo-type-label" value={photoType} onChange={e => setPhotoType(e.target.value)} label="Photo Type" sx={{ borderRadius: 1 }}>
                      {['Store Photo', 'Product Display', 'Delivery Photo', 'Meeting Photo', 'Other'].map(t => (
                        <MenuItem key={t} value={t}>{t}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 5 }}>
                  <input
                    type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }}
                    onChange={handlePhotoFileChange}
                  />
                  <Button
                    fullWidth variant="outlined" startIcon={<CloudUpload />}
                    onClick={() => fileInputRef.current?.click()}
                    sx={{ borderRadius: 1, borderStyle: 'dashed', borderWidth: 2, py: 1.5,
                      bgcolor: photoPreview ? alpha('#6366f1', 0.04) : 'transparent' }}
                  >
                    {photoFile ? photoFile.name : 'Choose Photo (max 5MB)'}
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <Button
                    fullWidth variant="contained" onClick={handleUploadPhoto}
                    disabled={!photoFile || photoUploading}
                    startIcon={photoUploading ? <CircularProgress size={16} /> : <CloudUpload />}
                    sx={{ borderRadius: 1, py: 1.5 }}
                  >
                    {photoUploading ? 'Uploading...' : 'Upload'}
                  </Button>
                </Grid>
                {photoUploading && <Grid size={{ xs: 12 }}><LinearProgress /></Grid>}
              </Grid>

              {/* Preview */}
              {photoPreview && (
                <Box sx={{ mt: 2, position: 'relative', display: 'inline-block' }}>
                  <img src={photoPreview} alt="Preview" style={{ maxHeight: 200, maxWidth: '100%', borderRadius: 8, border: '2px solid #e5e7eb' }} />
                  <IconButton size="small" onClick={() => { setPhotoPreview(null); setPhotoFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                    sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'background.paper', boxShadow: 1 }}>
                    <Delete fontSize="small" color="error" />
                  </IconButton>
                </Box>
              )}
            </Paper>

            {/* Existing Photos */}
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              <Image sx={{ verticalAlign: 'middle', mr: 1, color: '#8b5cf6' }} />
              Visit Photos ({currentVisit.photos?.length || 0})
            </Typography>
            {currentVisit.photos?.length > 0 ? (
              <Grid container spacing={2}>
                {currentVisit.photos.map((photo, idx) => (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={idx}>
                    <Card sx={{ borderRadius: 1, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                      <CardMedia
                        component="img"
                        height={160}
                        image={photo.photoUrl}
                        alt={photo.photoType}
                        sx={{ objectFit: 'cover', bgcolor: 'action.hover' }}
                        onError={e => { e.target.style.display = 'none'; }}
                      />
                      <CardContent sx={{ p: 1.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>{photo.photoType}</Typography>
                        {photo.description && <Typography variant="caption" display="block" color="text.secondary">{photo.description}</Typography>}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4, border: '2px dashed', borderColor: 'divider', borderRadius: 1 }}>
                <PhotoCamera sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">No photos uploaded yet. Use the upload control above to add photos.</Typography>
              </Box>
            )}
          </Box>
        );
      case 4: // Outcome & Orders
        return (
          <Box>
            {currentVisit.outcome ? (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="subtitle2" color="primary">Outcome</Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, mb: 1 }}>{currentVisit.outcome.outcome}</Typography>
                <Typography variant="subtitle2" color="primary">Notes</Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>{currentVisit.outcome.notes}</Typography>
                {currentVisit.outcome.orderId && (
                  <Chip icon={<Receipt />} label={`Order Created: ${currentVisit.outcome.orderNumber}`} color="success" onClick={() => navigate(`/ca/commerce/orders/${currentVisit.outcome.orderId}`)} />
                )}
              </Paper>
            ) : (
              <Box>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>No outcome recorded yet.</Typography>
                {currentVisit.status === 'In Progress' && (
                  <Button variant="contained" color="success" onClick={() => setOutcomeDialogOpen(true)}>Record Outcome & Complete</Button>
                )}
              </Box>
            )}
          </Box>
        );
      default: return null;
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton onClick={() => navigate('/ca/field-sales/visits')} sx={{ mr: 2 }}><ArrowBack /></IconButton>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Visit #{currentVisit.visitNumber}</Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 0.5 }}>
            <Chip label={currentVisit.status} size="small" color={currentVisit.status === 'Completed' ? 'success' : currentVisit.status === 'In Progress' ? 'warning' : 'primary'} />
            <Typography variant="body2" color="textSecondary">{new Date(currentVisit.visitDate).toLocaleDateString()} {currentVisit.visitTime}</Typography>
            <Chip label={currentVisit.visitType} size="small" variant="outlined" />
          </Box>
        </Box>

        {/* Action Buttons based on Status */}
        <Box sx={{ display: 'flex', gap: 2 }}>
          {currentVisit.status === 'Planned' && (
            <Button variant="contained" color="primary" onClick={handleCheckIn} disabled={actionLoading}>Check In</Button>
          )}
          {currentVisit.status === 'In Progress' && (
            <Button variant="outlined" color="error" onClick={handleCheckOut} disabled={actionLoading}>Check Out</Button>
          )}
        </Box>
      </Box>

      <Paper sx={{ borderRadius: 1, overflow: 'hidden' }}>
        <Tabs value={tabIndex} onChange={(e, v) => setTabIndex(v)} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'rgba(0,0,0,0.02)' }}>
          <Tab label="General Info" />
          <Tab label="Check-In/Out" />
          <Tab label="Notes" />
          <Tab label="Photos" />
          <Tab label="Outcome & Orders" />
        </Tabs>
        <Box sx={{ p: 4, minHeight: 400 }}>
          {renderTabContent()}
        </Box>
      </Paper>

      {/* Add Note Dialog */}
      <Dialog open={noteDialogOpen} onClose={() => setNoteDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Visit Note</DialogTitle>
        <DialogContent dividers>
          <TextField fullWidth label="Discussion Summary" multiline rows={3} value={noteData.discussionSummary} onChange={e => setNoteData({...noteData, discussionSummary: e.target.value})} sx={{ mb: 2, mt: 1 }} />
          <TextField fullWidth label="Next Action" value={noteData.nextAction} onChange={e => setNoteData({...noteData, nextAction: e.target.value})} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNoteDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveNote} disabled={actionLoading}>Save Note</Button>
        </DialogActions>
      </Dialog>

      {/* Record Outcome Dialog */}
      <Dialog open={outcomeDialogOpen} onClose={() => setOutcomeDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Record Visit Outcome</DialogTitle>
        <DialogContent dividers>
          <TextField fullWidth label="Outcome" value={outcomeData.outcome} onChange={e => setOutcomeData({...outcomeData, outcome: e.target.value})} sx={{ mb: 2, mt: 1 }} helperText="e.g. Order Collected, Follow Up Required" />
          <TextField fullWidth label="Detailed Notes" multiline rows={3} value={outcomeData.notes} onChange={e => setOutcomeData({...outcomeData, notes: e.target.value})} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOutcomeDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleSaveOutcome} disabled={actionLoading}>Complete Visit</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
