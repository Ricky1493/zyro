import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Tab, Tabs, alpha, useTheme, LinearProgress, Chip
} from '@mui/material';
import {
  CloudUpload, ArrowBack, Download, FileUpload,
  Error as ErrorIcon, TaskAlt
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { caEmployeeService, caRoleService } from '../../../services/companyAdminServices';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';

// ── Validation constants ──────────────────────────────────────────────────────
const VALID_DEPARTMENTS = [
  'Sales', 'Marketing', 'IT', 'Finance', 'HR', 'Operations',
  'Customer Support', 'Admin', 'Logistics', 'Legal'
];

const KNOWN_ROLES = [
  'Company Admin', 'Inventory Manager', 'Order Executive',
  'Product Manager', 'Sales Executive', 'Sales Manager', 'Website Manager'
];

// ── Row validator ─────────────────────────────────────────────────────────────
function validateRow(row, index) {
  const errors = [];
  const firstName = row['First Name']?.toString().trim();
  const lastName  = row['Last Name']?.toString().trim();
  const mobile    = row['Mobile']?.toString().trim();
  const email     = row['Email']?.toString().trim();
  const password  = row['Password']?.toString().trim();
  const roleName  = row['Role Name']?.toString().trim();
  const dept      = row['Department']?.toString().trim();

  if (!firstName)  errors.push('First Name is required');
  if (!lastName)   errors.push('Last Name is required');
  if (!mobile)     errors.push('Mobile is required');
  if (!email)      errors.push('Email is required');
  if (!password)   errors.push('Password is required');
  if (!roleName)   errors.push('Role Name is required');

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.push('Invalid email format');

  if (mobile && !/^\d{10}$/.test(mobile.replace(/\D/g, '')))
    errors.push('Mobile must be a 10-digit number');

  if (dept && !VALID_DEPARTMENTS.includes(dept))
    errors.push(`Invalid Department "${dept}". Valid values: ${VALID_DEPARTMENTS.join(', ')}`);

  if (roleName && !KNOWN_ROLES.includes(roleName))
    errors.push(`Invalid Role "${roleName}". Valid values: ${KNOWN_ROLES.join(', ')}`);

  return { rowNum: index + 2, data: row, errors, isValid: errors.length === 0 };
}

// ── KPI Card ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, color }) {
  return (
    <Card sx={{
      p: 2.5, borderRadius: 3, flex: 1, boxShadow: 'none',
      border: `1px solid ${alpha(color, 0.3)}`,
      background: alpha(color, 0.05),
    }}>
      <Typography variant="body2" color="text.secondary" fontWeight={600}>{label}</Typography>
      <Typography variant="h4" fontWeight="bold" sx={{ color }}>{value}</Typography>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function EmployeeImportPage() {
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
  const [roles, setRoles] = useState([]);

  // Load roles to resolve name → id on import
  useEffect(() => {
    if (user?.companyId) {
      caRoleService.getAll(user.companyId)
        .then(res => setRoles(res.data?.data || []))
        .catch(console.error);
    }
  }, [user]);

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
    let success = 0, failed = 0;
    try {
      for (const r of validRows) {
        try {
          const mobile = r.data['Mobile']?.toString().replace(/\D/g, '');
          const roleName = r.data['Role Name']?.toString().trim();
          const role = roles.find(ro => ro.roleName?.toLowerCase() === roleName?.toLowerCase());
          await caEmployeeService.save(user.companyId, {
            id: 0,
            employeeCode:       r.data['Employee Code']?.toString().trim() || '',
            firstName:          r.data['First Name']?.toString().trim() || '',
            lastName:           r.data['Last Name']?.toString().trim() || '',
            mobile,
            email:              r.data['Email']?.toString().trim() || '',
            password:           r.data['Password']?.toString().trim() || '',
            department:         r.data['Department']?.toString().trim() || '',
            designation:        r.data['Designation']?.toString().trim() || '',
            reportingManagerId: null,
            roleId:             role?.id || null,
            isActive:           true,
          });
          success++;
        } catch { failed++; }
      }
      const msg = `Import complete: ${success} imported${failed > 0 ? `, ${failed} failed` : ''}.`;
      toast.success(msg);
      navigate('/ca/employees');
    } catch (err) {
      toast.error('Import failed. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  // ── Sample download ─────────────────────────────────────────────────────────
  const handleDownloadSample = () => {
    const sample = [
      { 'Employee Code': 'EMP001', 'First Name': 'Aarav', 'Last Name': 'Patel', 'Mobile': '9876543210', 'Email': 'aarav.patel@company.com', 'Password': 'Welcome@123', 'Department': 'Sales', 'Designation': 'Sales Executive', 'Role Name': 'Sales Executive' },
      { 'Employee Code': 'EMP002', 'First Name': 'Diya', 'Last Name': 'Sharma', 'Mobile': '9876543211', 'Email': 'diya.sharma@company.com', 'Password': 'Welcome@123', 'Department': 'Sales', 'Designation': 'Area Sales Manager', 'Role Name': 'Sales Manager' },
      { 'Employee Code': 'EMP003', 'First Name': 'Vihaan', 'Last Name': 'Singh', 'Mobile': '9876543212', 'Email': 'vihaan.singh@company.com', 'Password': 'Welcome@123', 'Department': 'IT', 'Designation': 'IT Manager', 'Role Name': 'Company Admin' },
      { 'Employee Code': 'EMP004', 'First Name': 'Ananya', 'Last Name': 'Gupta', 'Mobile': '9876543213', 'Email': 'ananya.gupta@company.com', 'Password': 'Welcome@123', 'Department': 'Operations', 'Designation': 'Inventory In-charge', 'Role Name': 'Inventory Manager' },
      { 'Employee Code': 'EMP005', 'First Name': 'Aditya', 'Last Name': 'Reddy', 'Mobile': '9876543214', 'Email': 'aditya.reddy@company.com', 'Password': 'Welcome@123', 'Department': 'Operations', 'Designation': 'Dispatch Executive', 'Role Name': 'Order Executive' },
      { 'Employee Code': 'EMP006', 'First Name': 'Kavya', 'Last Name': 'Iyer', 'Mobile': '9876543215', 'Email': 'kavya.iyer@company.com', 'Password': 'Welcome@123', 'Department': 'Marketing', 'Designation': 'Product Specialist', 'Role Name': 'Product Manager' },
      { 'Employee Code': 'EMP007', 'First Name': 'Rohan', 'Last Name': 'Desai', 'Mobile': '9876543216', 'Email': 'rohan.desai@company.com', 'Password': 'Welcome@123', 'Department': 'Marketing', 'Designation': 'Digital Marketing Lead', 'Role Name': 'Website Manager' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sample Employees');
    XLSX.writeFile(wb, 'Sample_Employees_Template.xlsx');
  };

  const hasData = validRows.length > 0 || failedRows.length > 0;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, margin: '0 auto' }}>
      <PageHeader
        title="Bulk Import Employees"
        description="Upload your Excel file, preview entries, and confirm before importing."
        actions={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" startIcon={<Download />} onClick={handleDownloadSample} sx={{ borderRadius: 999, textTransform: 'none' }}>
              Download Template
            </Button>
            <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => navigate('/ca/employees')} sx={{ borderRadius: 999, textTransform: 'none' }}>
              Back to Employees
            </Button>
          </Box>
        }
      />

      {/* ── Upload Zone ─────────────────────────────────────────────────────── */}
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
        <Typography variant="caption" color="text.disabled" mt={2} display="block">
          Required columns: First Name, Last Name, Mobile, Email, Password
        </Typography>
      </Card>

      {/* ── Preview ─────────────────────────────────────────────────────────── */}
      {hasData && (
        <>
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <KpiCard label="Total Rows" value={validRows.length + failedRows.length} color={theme.palette.primary.main} />
            <KpiCard label="✅ Valid Entries" value={validRows.length} color={theme.palette.success.main} />
            <KpiCard label="❌ Failed Entries" value={failedRows.length} color={theme.palette.error.main} />
          </Box>

          <Card sx={{ borderRadius: 4, boxShadow: 'none', border: `1px solid ${theme.palette.divider}`, overflow: 'hidden' }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f8fafc' }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ '& .MuiTab-root': { fontWeight: 600, textTransform: 'none', minHeight: 56 } }}>
                <Tab label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TaskAlt fontSize="small" sx={{ color: 'success.main' }} />
                    Valid Entries
                    <Chip label={validRows.length} size="small" color="success" sx={{ fontWeight: 700, height: 20, fontSize: '0.7rem' }} />
                  </Box>
                } />
                <Tab label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ErrorIcon fontSize="small" sx={{ color: 'error.main' }} />
                    Failed Entries
                    <Chip label={failedRows.length} size="small" color="error" sx={{ fontWeight: 700, height: 20, fontSize: '0.7rem' }} />
                  </Box>
                } />
              </Tabs>
            </Box>

            {/* Valid Table */}
            {activeTab === 0 && (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#f8fafc' }}>
                      {['#', 'Emp Code', 'First Name', 'Last Name', 'Mobile', 'Email', 'Role Name', 'Department', 'Designation'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {validRows.length === 0 ? (
                      <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>No valid rows found.</TableCell></TableRow>
                    ) : validRows.map((r, i) => (
                      <TableRow key={i} hover>
                        <TableCell sx={{ color: 'text.disabled', fontWeight: 600 }}>{r.rowNum}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'inline-block', px: 1.2, py: 0.4, borderRadius: 1, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', fontSize: '0.75rem', fontWeight: 600 }}>
                            {r.data['Employee Code'] || '—'}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{r.data['First Name']}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{r.data['Last Name']}</TableCell>
                        <TableCell>{r.data['Mobile']}</TableCell>
                        <TableCell>{r.data['Email']}</TableCell>
                        <TableCell>
                          {r.data['Role Name'] && (
                            <Box sx={{ display: 'inline-block', px: 1.2, py: 0.4, borderRadius: 1, bgcolor: alpha(theme.palette.secondary.main, 0.1), color: 'secondary.main', fontSize: '0.75rem', fontWeight: 600 }}>
                              {r.data['Role Name']}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>
                          {r.data['Department'] && (
                            <Box sx={{ display: 'inline-block', px: 1.2, py: 0.4, borderRadius: 1, bgcolor: alpha(theme.palette.info.main, 0.1), color: 'info.main', fontSize: '0.75rem', fontWeight: 600 }}>
                              {r.data['Department']}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>{r.data['Designation']}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* Failed Table */}
            {activeTab === 1 && (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#fff5f5' }}>
                      {['#', 'First Name', 'Last Name', 'Mobile', 'Email', 'Failure Reason(s)'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {failedRows.length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>No failed rows. 🎉</TableCell></TableRow>
                    ) : failedRows.map((r, i) => (
                      <TableRow key={i} sx={{ bgcolor: alpha(theme.palette.error.main, 0.03) }}>
                        <TableCell sx={{ color: 'error.main', fontWeight: 700 }}>{r.rowNum}</TableCell>
                        <TableCell>{r.data['First Name'] || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>missing</span>}</TableCell>
                        <TableCell>{r.data['Last Name'] || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>missing</span>}</TableCell>
                        <TableCell>{r.data['Mobile'] || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>missing</span>}</TableCell>
                        <TableCell>{r.data['Email'] || <span style={{ color: '#ef4444', fontStyle: 'italic' }}>missing</span>}</TableCell>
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

          {/* ── Confirm ──────────────────────────────────────────────────────── */}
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
              sx={{ borderRadius: 999, textTransform: 'none', px: 4, minWidth: 220 }}
            >
              {importing ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress sx={{ width: 80, borderRadius: 1 }} />
                  Importing...
                </Box>
              ) : `Confirm Import (${validRows.length} employees)`}
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}
