import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, CircularProgress, Tooltip, alpha, useTheme
} from '@mui/material';
import {
  Add, CloudUpload, Visibility, RateReview, Download, InsertDriveFile, DeleteOutlined
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { crmService } from '../../services/crmServices';
import api, { getFullAssetUrl } from '../../services/api';

export const DOCUMENT_CATEGORIES = [
  'Customer Profile',
  'Company Registration',
  'GST Certificate',
  'PAN Document',
  'Purchase Requirement',
  'Technical Specification',
  'Product Catalogue',
  'Quotation',
  'Purchase Order',
  'Agreement',
  'Contract',
  'Delivery Document',
  'Invoice',
  'Payment Proof',
  'Other Supporting Documents'
];

const STATUS_COLORS = {
  Required: 'default',
  Pending: 'warning',
  Received: 'info',
  'Under Review': 'secondary',
  Approved: 'success',
  Rejected: 'error',
  Expired: 'error'
};

export default function DocumentChecklistPanel({ companyId, entityType, entityId, customerId = null }) {
  const theme = useTheme();
  const currentUserId = useSelector(
    s => s.caAuth?.user?.id || s.caAuth?.user?.userId || s.auth?.user?.id || s.auth?.user?.userId
  );
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Add / Upload New Version Dialog
  const [uploadOpen, setUploadOpen] = useState(false);
  const [parentDoc, setParentDoc] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [form, setForm] = useState({
    documentName: '',
    category: 'Purchase Requirement',
    fileUrl: '',
    fileType: '',
    fileSize: 0,
    documentStatus: 'Received',
    expiryDate: '',
    remarks: ''
  });

  // Review Dialog
  const [reviewDoc, setReviewDoc] = useState(null);
  const [reviewForm, setReviewForm] = useState({ reviewStatus: 'Approved', reviewRemarks: '' });
  const [reviewHistory, setReviewHistory] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Preview Dialog
  const [previewDoc, setPreviewDoc] = useState(null);

  // Delete Confirm Dialog
  const [deleteDoc, setDeleteDoc] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDocs = async () => {
    if (!companyId || !entityType || !entityId) return;
    setLoading(true);
    try {
      const res = await crmService.getCentralDocuments(companyId, entityType, entityId);
      setDocs(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load documents', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, [companyId, entityType, entityId]);

  const openAdd = (existingDoc = null) => {
    setParentDoc(existingDoc);
    setForm({
      documentName: existingDoc ? existingDoc.documentName : '',
      category: existingDoc ? existingDoc.category : 'Purchase Requirement',
      fileUrl: '',
      fileType: '',
      fileSize: 0,
      documentStatus: 'Received',
      expiryDate: existingDoc?.expiryDate ? existingDoc.expiryDate.slice(0, 10) : '',
      remarks: ''
    });
    setUploadOpen(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(`/companies/${companyId}/cms/media`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const url = res.data?.data?.fileUrl || res.data?.data?.FileUrl || res.data?.data?.url || res.data?.fileUrl || res.data?.url || '';
      setForm(p => ({
        ...p,
        documentName: p.documentName || file.name,
        fileUrl: url,
        fileType: file.name.split('.').pop() || 'file',
        fileSize: file.size || 0,
        documentStatus: 'Received'
      }));
      toast.success('File uploaded');
    } catch (err) {
      toast.error('File upload failed');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSaveDoc = async () => {
    if (!form.documentName.trim()) {
      toast.error('Document Name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        entityType,
        entityId: Number(entityId),
        customerId: customerId ? Number(customerId) : null,
        documentName: form.documentName.trim(),
        category: form.category,
        fileUrl: form.fileUrl || null,
        fileType: form.fileType || null,
        fileSize: form.fileSize || 0,
        documentStatus: form.fileUrl ? form.documentStatus : 'Required',
        expiryDate: form.expiryDate || null,
        remarks: form.remarks || null
      };
      if (parentDoc) {
        await crmService.uploadDocumentVersion(companyId, parentDoc.id, payload);
        toast.success(`New version (v${(parentDoc.version || 1) + 1}) saved`);
      } else {
        await crmService.saveCentralDocument(companyId, payload);
        toast.success('Document added to checklist');
      }
      setUploadOpen(false);
      loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const openReview = async (doc) => {
    setReviewDoc(doc);
    setReviewForm({ reviewStatus: 'Approved', reviewRemarks: '' });
    try {
      const res = await crmService.getDocumentReviews(companyId, doc.id);
      setReviewHistory(res.data?.data || res.data || []);
    } catch {
      setReviewHistory([]);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewDoc) return;
    setSubmittingReview(true);
    try {
      await crmService.reviewCentralDocument(companyId, reviewDoc.id, reviewForm);
      toast.success(`Document marked ${reviewForm.reviewStatus}`);
      setReviewDoc(null);
      loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteDoc) return;
    setDeleting(true);
    try {
      await crmService.deleteCentralDocument(companyId, deleteDoc.id);
      toast.success('Document deleted');
      setDeleteDoc(null);
      loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete document');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={800}>
            Document Checklist & Versioned Files ({docs.length})
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Track required commercial/KYC documents, upload new versions, and record approval reviews
          </Typography>
        </Box>
        <Button size="small" variant="contained" startIcon={<Add />} onClick={() => openAdd(null)} sx={{ borderRadius: 999 }}>
          Add / Upload Document
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={26} /></Box>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Doc #</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Document Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Ver</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Expiry</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {docs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No documents added to this {entityType.toLowerCase()} yet.
                  </TableCell>
                </TableRow>
              ) : docs.map(d => (
                <TableRow key={d.id} hover>
                  <TableCell sx={{ fontWeight: 700 }}>{d.documentNumber}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{d.documentName}</Typography>
                    {d.remarks && <Typography variant="caption" color="text.secondary" display="block">{d.remarks}</Typography>}
                    {d.uploadedByName && (
                      <Typography variant="caption" color="text.disabled" display="block">
                        Uploaded by {d.uploadedByName}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{d.category}</TableCell>
                  <TableCell><Chip label={`v${d.version || 1}`} size="small" variant="outlined" /></TableCell>
                  <TableCell>
                    <Chip label={d.documentStatus} size="small" color={STATUS_COLORS[d.documentStatus] || 'default'} sx={{ fontWeight: 700 }} />
                  </TableCell>
                  <TableCell>{d.expiryDate ? new Date(d.expiryDate).toLocaleDateString() : '—'}</TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                      {d.fileUrl ? (
                        <>
                          <Tooltip title="View / Preview Document">
                            <IconButton size="small" color="primary" onClick={() => setPreviewDoc(d)}>
                              <Visibility fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Download / Open in New Tab">
                            <IconButton
                              size="small"
                              component="a"
                              href={getFullAssetUrl(d.fileUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Download fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      ) : (
                        <Tooltip title="No file attached yet — click Upload New Version to attach a file">
                          <span>
                            <IconButton size="small" disabled>
                              <Visibility fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                      <Tooltip title="Upload New Version">
                        <IconButton size="small" color="primary" onClick={() => openAdd(d)}>
                          <CloudUpload fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Review / Approve">
                        <IconButton size="small" color="secondary" onClick={() => openReview(d)}>
                          <RateReview fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {Number(d.uploadedBy) === Number(currentUserId) && (
                        <Tooltip title="Delete Document">
                          <IconButton size="small" color="error" onClick={() => setDeleteDoc(d)}>
                            <DeleteOutlined fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Upload / Add Document Dialog */}
      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          {parentDoc ? `Upload New Version (${parentDoc.documentNumber} v${(parentDoc.version || 1) + 1})` : 'Add / Upload Document'}
        </DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2.5 }}>
          <TextField
            label="Document Name *"
            size="small"
            fullWidth
            value={form.documentName}
            onChange={e => setForm(p => ({ ...p, documentName: e.target.value }))}
          />
          <FormControl fullWidth size="small">
            <InputLabel>Document Category</InputLabel>
            <Select value={form.category} label="Document Category" onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
              {DOCUMENT_CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </Select>
          </FormControl>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Button variant="outlined" component="label" startIcon={uploadingFile ? <CircularProgress size={16} /> : <CloudUpload />} disabled={uploadingFile}>
              {uploadingFile ? 'Uploading...' : 'Choose File'}
              <input type="file" hidden onChange={handleFileChange} />
            </Button>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ flex: 1 }}>
              {form.fileUrl ? `Uploaded: ${form.fileUrl}` : 'Leave empty to mark as "Required" checklist item'}
            </Typography>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select value={form.documentStatus} label="Status" onChange={e => setForm(p => ({ ...p, documentStatus: e.target.value }))}>
                {['Required', 'Pending', 'Received', 'Under Review', 'Approved', 'Rejected', 'Expired'].map(s => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Expiry Date"
              type="date"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={form.expiryDate}
              onChange={e => setForm(p => ({ ...p, expiryDate: e.target.value }))}
            />
          </Box>
          <TextField
            label="Remarks"
            size="small"
            multiline
            rows={2}
            fullWidth
            value={form.remarks}
            onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setUploadOpen(false)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveDoc} disabled={saving || uploadingFile}>
            {saving ? 'Saving...' : 'Save Document'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Review Document Dialog */}
      <Dialog open={Boolean(reviewDoc)} onClose={() => setReviewDoc(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          Review Document: {reviewDoc?.documentName}
        </DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2.5 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Review Decision</InputLabel>
            <Select value={reviewForm.reviewStatus} label="Review Decision" onChange={e => setReviewForm(p => ({ ...p, reviewStatus: e.target.value }))}>
              <MenuItem value="Approved">Approved</MenuItem>
              <MenuItem value="Under Review">Under Review</MenuItem>
              <MenuItem value="Rejected">Rejected</MenuItem>
              <MenuItem value="Expired">Expired</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Review Remarks"
            size="small"
            multiline
            rows={2}
            fullWidth
            value={reviewForm.reviewRemarks}
            onChange={e => setReviewForm(p => ({ ...p, reviewRemarks: e.target.value }))}
          />
          {reviewHistory.length > 0 && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="caption" fontWeight={800} color="text.secondary">PREVIOUS REVIEWS</Typography>
              {reviewHistory.map(r => (
                <Paper key={r.id} variant="outlined" sx={{ p: 1.5, mt: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Chip label={r.reviewStatus} size="small" color={STATUS_COLORS[r.reviewStatus] || 'default'} />
                    <Typography variant="caption" color="text.secondary">
                      {r.reviewedByName || 'Reviewer'} • {new Date(r.reviewedAt).toLocaleString()}
                    </Typography>
                  </Box>
                  {r.reviewRemarks && <Typography variant="body2" sx={{ mt: 0.5 }}>{r.reviewRemarks}</Typography>}
                </Paper>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setReviewDoc(null)} disabled={submittingReview}>Close</Button>
          <Button variant="contained" onClick={handleSubmitReview} disabled={submittingReview}>
            {submittingReview ? 'Submitting...' : 'Submit Review'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Document Dialog */}
      <Dialog open={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>
              {previewDoc?.documentName} ({previewDoc?.documentNumber} v{previewDoc?.version || 1})
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {previewDoc?.category} • {previewDoc?.documentStatus}
            </Typography>
          </Box>
          {previewDoc?.fileUrl && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<Download />}
              component="a"
              href={getFullAssetUrl(previewDoc.fileUrl)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open / Download
            </Button>
          )}
        </DialogTitle>
        <DialogContent dividers sx={{ p: 2 }}>
          {(() => {
            if (!previewDoc?.fileUrl) return null;
            const url = getFullAssetUrl(previewDoc.fileUrl);
            const ext = (previewDoc.fileType || previewDoc.fileUrl.split('.').pop() || '').toLowerCase();
            if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) {
              return (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 280 }}>
                  <img src={url} alt={previewDoc.documentName} style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 8 }} />
                </Box>
              );
            }
            if (ext === 'pdf') {
              return (
                <Box sx={{ height: '70vh' }}>
                  <iframe src={url} title={previewDoc.documentName} width="100%" height="100%" style={{ border: 'none', borderRadius: 8 }} />
                </Box>
              );
            }
            return (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <InsertDriveFile sx={{ fontSize: 64, color: 'text.disabled', mb: 1.5 }} />
                <Typography variant="body1" fontWeight={700} gutterBottom>
                  Preview not available inline for .{ext || 'file'}
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Download />}
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ mt: 1 }}
                >
                  Download File
                </Button>
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ p: 1.5 }}>
          <Button onClick={() => setPreviewDoc(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteDoc)} onClose={() => !deleting && setDeleteDoc(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Delete Document?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete <strong>{deleteDoc?.documentName}</strong> ({deleteDoc?.documentNumber} v{deleteDoc?.version || 1})? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteDoc(null)} disabled={deleting}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleConfirmDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
