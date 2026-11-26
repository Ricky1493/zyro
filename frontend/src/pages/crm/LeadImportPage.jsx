import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Tab, Tabs, alpha, useTheme, LinearProgress, Chip,
  IconButton, Tooltip
} from '@mui/material';
import {
  CloudUpload, CheckCircle, Cancel, ArrowBack, Download, FileUpload,
  Error as ErrorIcon, TaskAlt
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { crmService } from '../../services/crmServices';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';

// ── Validation constants ──────────────────────────────────────────────────────
const VALID_SOURCES = [
  'Website Enquiry', 'Product Enquiry', 'Dealer Enquiry',
  'Manual', 'Excel Import', 'Referral', 'Social Media', 'Cold Call', 'Exhibition'
];
const VALID_STATUSES = [
  'New', 'Contacted', 'Interested', 'Follow-Up',
  'Quotation Sent', 'Convert to Deal', 'Lost', 'Closed'
];
const VALID_PRIORITIES = ['High', 'Medium', 'Low'];

// ── Row validator ─────────────────────────────────────────────────────────────
function validateRow(row, index) {
  const errors = [];
  const leadName = row['Lead Name']?.toString().trim();
  const mobile   = row['Mobile']?.toString().trim();
  const source   = row['Source']?.toString().trim();
  const status   = row['Status']?.toString().trim();
  const priority = row['Priority']?.toString().trim();

  if (!leadName) errors.push('Lead Name is required');
  if (!mobile)   errors.push('Mobile is required');

  if (source && !VALID_SOURCES.includes(source))
    errors.push(`Invalid Source "${source}". Must be one of: ${VALID_SOURCES.join(', ')}`);

  if (status && !VALID_STATUSES.includes(status))
    errors.push(`Invalid Status "${status}". Must be one of: ${VALID_STATUSES.join(', ')}`);

  if (priority && !VALID_PRIORITIES.includes(priority))
    errors.push(`Invalid Priority "${priority}". Must be High, Medium, or Low`);

  return {
    rowNum: index + 2, // +2 for header row and 1-based
    data: row,
    errors,
    isValid: errors.length === 0,
  };
}

// ── KPI Counter card ──────────────────────────────────────────────────────────
function KpiCard({ label, value, color }) {
  const theme = useTheme();
  return (
    <Card sx={{
      p: 2.5, borderRadius: 1, flex: 1,
      border: `1px solid ${alpha(color, 0.3)}`,
      background: alpha(color, 0.05), boxShadow: 'none'
    }}>
      <Typography variant="body2" color="text.secondary" fontWeight={600}>{label}</Typography>
      <Typography variant="h4" fontWeight="bold" sx={{ color }}>{value}</Typography>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function LeadImportPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const fileInputRef = useRef();

  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [validRows, setValidRows]   = useState([]);
  const [failedRows, setFailedRows] = useState([]);
  const [activeTab, setActiveTab]   = useState(0);
  const [importing, setImporting]   = useState(false);

  // ── File parsing ────────────────────────────────────────────────────────────
  const parseFile = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      toast.error('Please upload an Excel (.xlsx, .xls) or CSV file.');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const wb   = XLSX.read(data, { type: 'array' });
      const ws   = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

      const results = rows.map((row, i) => validateRow(row, i));
      setValidRows(results.filter(r => r.isValid));
      setFailedRows(results.filter(r => !r.isValid));
      setActiveTab(0);

      // Reset input value so the same file can be re-selected after clearing
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    parseFile(e.dataTransfer.files[0]);
  };
  const handleFileChange = (e) => parseFile(e.target.files[0]);

  // ── Confirm Import ──────────────────────────────────────────────────────────
  const handleConfirm = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      const payload = validRows.map(r => ({
        leadName:       r.data['Lead Name']?.toString().trim() || '',
        designation:    r.data['Designation']?.toString().trim() || '',
        companyName:    r.data['Company Name']?.toString().trim() || '',
        contactPerson:  r.data['Contact Person']?.toString().trim() || '',
        mobile:         r.data['Mobile']?.toString().trim() || '',
        alternateMobile:r.data['Alternate Mobile']?.toString().trim() || '',
        email:          r.data['Email']?.toString().trim() || '',
        industry:       r.data['Industry']?.toString().trim() || '',
        website:        r.data['Website']?.toString().trim() || '',
        address:        r.data['Address']?.toString().trim() || '',
        city:           r.data['City']?.toString().trim() || '',
        state:          r.data['State']?.toString().trim() || '',
        source:         r.data['Source']?.toString().trim() || 'Excel Import',
        status:         r.data['Status']?.toString().trim() || 'New',
        priority:       r.data['Priority']?.toString().trim() || '',
        requirement:    r.data['Requirement']?.toString().trim() || '',
        remarks:        r.data['Remarks']?.toString().trim() || '',
        leadDate:       r.data['Lead Date']?.toString().trim() || '',
      }));

      const res = await crmService.importLeadsJson(user.companyId, payload);
      const msg = res?.data?.message || `${validRows.length} lead(s) imported successfully!`;
      toast.success(msg);
      navigate('/ca/crm/leads');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  // ── Sample download ─────────────────────────────────────────────────────────
  const handleDownloadSample = () => {
    const sample = [{
      'Lead Name': 'Aarav Patel', 'Designation': 'Manager', 'Company Name': 'Reliance Industries',
      'Contact Person': 'Diya Sharma', 'Mobile': '9876543210', 'Alternate Mobile': '',
      'Email': 'aarav@reliance.com', 'Industry': 'Technology', 'Website': 'www.reliance.com',
      'Address': '123 MG Road', 'City': 'Mumbai', 'State': 'Maharashtra',
      'Source': 'Website Enquiry', 'Status': 'New', 'Priority': 'High',
      'Requirement': 'CRM Software', 'Remarks': 'Urgent requirement', 'Lead Date': '2023-10-15 14:30'
    }];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sample Leads');
    XLSX.writeFile(wb, 'Sample_Leads_Template.xlsx');
  };

  const hasData = validRows.length > 0 || failedRows.length > 0;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, margin: '0 auto' }}>
      <PageHeader
        title="Import Leads from Excel"
        description="Upload your Excel file and preview valid entries before importing."
        actions={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" startIcon={<Download />} onClick={handleDownloadSample} sx={{ borderRadius: 999, textTransform: 'none' }}>
              Download Template
            </Button>
            <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => navigate('/ca/crm/leads')} sx={{ borderRadius: 999, textTransform: 'none' }}>
              Back to Leads
            </Button>
          </Box>
        }
      />

      {/* ── Step 1: Upload Zone ─────────────────────────────────────────────── */}
      <Card
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleFileDrop}
        sx={{
          mb: 3, p: 5, borderRadius: 4, textAlign: 'center', cursor: 'pointer',
          border: `2px dashed ${isDragging ? theme.palette.primary.main : theme.palette.divider}`,
          background: isDragging ? alpha(theme.palette.primary.main, 0.04) : '#fff',
          boxShadow: 'none', transition: 'all 0.2s ease',
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <CloudUpload sx={{ fontSize: 56, color: isDragging ? 'primary.main' : 'text.disabled', mb: 2 }} />
        <Typography variant="h6" fontWeight={700} color={isDragging ? 'primary.main' : 'text.primary'}>
          {fileName ? `📄 ${fileName}` : 'Drag & Drop your Excel file here'}
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={1}>
          or <span style={{ color: theme.palette.primary.main, fontWeight: 600 }}>click to browse</span> · Accepts .xlsx, .xls, .csv
        </Typography>
      </Card>

      {/* ── Step 2: Preview ─────────────────────────────────────────────────── */}
      {hasData && (
        <>
          {/* KPI Counters */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <KpiCard label="Total Rows" value={validRows.length + failedRows.length} color={theme.palette.primary.main} />
            <KpiCard label="✅ Valid Entries" value={validRows.length} color={theme.palette.success.main} />
            <KpiCard label="❌ Failed Entries" value={failedRows.length} color={theme.palette.error.main} />
          </Box>

          <Card sx={{ borderRadius: 4, boxShadow: 'none', border: `1px solid ${theme.palette.divider}`, overflow: 'hidden' }}>
            {/* Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f8fafc' }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ '& .MuiTab-root': { fontWeight: 600, textTransform: 'none', minHeight: 56 } }}>
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TaskAlt fontSize="small" sx={{ color: 'success.main' }} />
                      Valid Entries
                      <Chip label={validRows.length} size="small" color="success" sx={{ fontWeight: 700, height: 20, fontSize: '0.7rem' }} />
                    </Box>
                  }
                />
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ErrorIcon fontSize="small" sx={{ color: 'error.main' }} />
                      Failed Entries
                      <Chip label={failedRows.length} size="small" color="error" sx={{ fontWeight: 700, height: 20, fontSize: '0.7rem' }} />
                    </Box>
                  }
                />
              </Tabs>
            </Box>

            {/* Valid Rows Table */}
            {activeTab === 0 && (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#f8fafc' }}>
                      {['#', 'Lead Name', 'Mobile', 'Company', 'Source', 'Status', 'Priority', 'State', 'City'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {validRows.length === 0 ? (
                      <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6, color: 'text.secondary' }}>No valid rows found.</TableCell></TableRow>
                    ) : validRows.map((r, i) => (
                      <TableRow key={i} hover>
                        <TableCell sx={{ color: 'text.disabled', fontWeight: 600 }}>{r.rowNum}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{r.data['Lead Name']}</TableCell>
                        <TableCell>{r.data['Mobile']}</TableCell>
                        <TableCell>{r.data['Company Name']}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'inline-block', px: 1.2, py: 0.4, borderRadius: 1, bgcolor: alpha(theme.palette.info.main, 0.1), color: 'info.main', fontSize: '0.75rem', fontWeight: 600 }}>
                            {r.data['Source'] || 'Excel Import'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'inline-block', px: 1.2, py: 0.4, borderRadius: 1, bgcolor: alpha(theme.palette.success.main, 0.1), color: 'success.main', fontSize: '0.75rem', fontWeight: 600 }}>
                            {r.data['Status'] || 'New'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          {r.data['Priority'] && (
                            <Box sx={{
                              display: 'inline-block', px: 1.2, py: 0.4, borderRadius: 1, fontSize: '0.75rem', fontWeight: 600,
                              bgcolor: r.data['Priority'] === 'High' ? alpha(theme.palette.error.main, 0.1) : r.data['Priority'] === 'Medium' ? alpha(theme.palette.warning.main, 0.1) : alpha(theme.palette.success.main, 0.1),
                              color: r.data['Priority'] === 'High' ? 'error.main' : r.data['Priority'] === 'Medium' ? 'warning.main' : 'success.main',
                            }}>
                              {r.data['Priority']}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>{r.data['State']}</TableCell>
                        <TableCell>{r.data['City']}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Failed Rows Table */}
            {activeTab === 1 && (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#fff5f5' }}>
                      {['#', 'Lead Name', 'Mobile', 'Company', 'Failure Reason(s)'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {failedRows.length === 0 ? (
                      <TableRow><TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>No failed rows. 🎉</TableCell></TableRow>
                    ) : failedRows.map((r, i) => (
                      <TableRow key={i} sx={{ bgcolor: alpha(theme.palette.error.main, 0.03) }}>
                        <TableCell sx={{ color: 'error.main', fontWeight: 700 }}>{r.rowNum}</TableCell>
                        <TableCell>{r.data['Lead Name'] || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>missing</span>}</TableCell>
                        <TableCell>{r.data['Mobile'] || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>missing</span>}</TableCell>
                        <TableCell>{r.data['Company Name']}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                            {r.errors.map((e, ei) => (
                              <Box key={ei} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.8 }}>
                                <ErrorIcon sx={{ fontSize: 14, color: 'error.main', mt: 0.2, flexShrink: 0 }} />
                                <Typography variant="caption" sx={{ color: 'error.main', lineHeight: 1.5 }}>{e}</Typography>
                              </Box>
                            ))}
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>

          {/* ── Step 3: Confirm ──────────────────────────────────────────────── */}
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button
              variant="outlined"
              onClick={() => { setValidRows([]); setFailedRows([]); setFileName(''); }}
              sx={{ borderRadius: 999, textTransform: 'none', px: 3 }}
            >
              Clear & Re-upload
            </Button>
            <Button
              variant="contained"
              size="large"
              startIcon={importing ? null : <FileUpload />}
              disabled={validRows.length === 0 || importing}
              onClick={handleConfirm}
              sx={{ borderRadius: 999, textTransform: 'none', px: 4, minWidth: 200 }}
            >
              {importing ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress sx={{ width: 80, borderRadius: 1 }} />
                  Importing...
                </Box>
              ) : `Confirm Import (${validRows.length} leads)`}
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}
