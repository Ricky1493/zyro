import React, { useState } from 'react';
import { Box, TextField, InputAdornment, MenuItem, Button, IconButton, Select, useTheme, Collapse } from '@mui/material';
import { Search, FilterList, Settings, CalendarToday, Clear } from '@mui/icons-material';

export default function LeadFilters({ 
  searchTerm, setSearchTerm, 
  statusFilter, setStatusFilter, 
  employeeFilter, setEmployeeFilter,
  sourceFilter, setSourceFilter,
  fromDate, setFromDate,
  toDate, setToDate,
  employees, isSalesExec, onFilterChange
}) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [fromDateFocused, setFromDateFocused] = useState(false);
  const [toDateFocused, setToDateFocused] = useState(false);

  const handleClear = () => {
    setSearchTerm(''); setStatusFilter(''); setEmployeeFilter(''); setSourceFilter(''); setFromDate(''); setToDate('');
    onFilterChange();
  };

  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
        <TextField
          size="small"
          placeholder="Search leads by name, phone, email..."
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); onFilterChange(); }}
          InputProps={{ 
            startAdornment: <InputAdornment position="start"><Search fontSize="small" sx={{ color: 'text.disabled' }} /></InputAdornment>,
            sx: { borderRadius: '999px', bgcolor: '#fff', '& fieldset': { borderColor: theme.palette.divider } }
          }}
          sx={{ minWidth: 320 }}
        />

        <Select
          size="small"
          displayEmpty
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); onFilterChange(); }}
          sx={{ borderRadius: '999px', bgcolor: '#fff', minWidth: 140, '& fieldset': { borderColor: theme.palette.divider } }}
        >
          <MenuItem value="">All Statuses</MenuItem>
          {['New', 'Contacted', 'Interested', 'Follow-Up', 'Quotation Sent', 'Convert to Deal', 'Won', 'Closed', 'Lost'].map(s => (
            <MenuItem key={s} value={s}>{s}</MenuItem>
          ))}
        </Select>

        <Select
          size="small"
          displayEmpty
          value={sourceFilter}
          onChange={(e) => { setSourceFilter(e.target.value); onFilterChange(); }}
          sx={{ borderRadius: '999px', bgcolor: '#fff', minWidth: 140, '& fieldset': { borderColor: theme.palette.divider } }}
        >
          <MenuItem value="">All Sources</MenuItem>
          {['Website Enquiry', 'Product Enquiry', 'Dealer Enquiry', 'Manual', 'Excel Import', 'Referral', 'Social Media', 'Cold Call', 'Exhibition'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </Select>

        {!isSalesExec && (
          <Select
            size="small"
            displayEmpty
            value={employeeFilter}
            onChange={(e) => { setEmployeeFilter(e.target.value); onFilterChange(); }}
            sx={{ borderRadius: '999px', bgcolor: '#fff', minWidth: 140, '& fieldset': { borderColor: theme.palette.divider } }}
          >
            <MenuItem value="">All Owners</MenuItem>
            {employees.map(e => <MenuItem key={e.id} value={e.id}>{e.firstName} {e.lastName}</MenuItem>)}
          </Select>
        )}
      </Box>

      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <Button 
          variant={expanded ? "contained" : "outlined"}
          startIcon={<FilterList />}
          onClick={() => setExpanded(!expanded)}
          sx={{ borderRadius: '999px', bgcolor: expanded ? 'primary.main' : '#fff', borderColor: theme.palette.divider, color: expanded ? '#fff' : 'text.primary', textTransform: 'none', fontWeight: 600 }}
        >
          Filters
        </Button>
      </Box>
    </Box>

      <Collapse in={expanded} sx={{ mt: 2 }}>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', p: 2, bgcolor: '#fff', borderRadius: '12px', border: `1px solid ${theme.palette.divider}`, boxShadow: theme.shadows[1] }}>
        <TextField 
          size="small" 
          type={fromDateFocused || fromDate ? "date" : "text"}
          placeholder="From Date"
          value={fromDate}
          onChange={(e) => { setFromDate(e.target.value); onFilterChange(); }}
          onFocus={() => setFromDateFocused(true)}
          onBlur={() => setFromDateFocused(false)}
          sx={{ minWidth: 200, '& fieldset': { borderRadius: '8px' } }}
        />
        <TextField 
          size="small" 
          type={toDateFocused || toDate ? "date" : "text"}
          placeholder="To Date"
          value={toDate}
          onChange={(e) => { setToDate(e.target.value); onFilterChange(); }}
          onFocus={() => setToDateFocused(true)}
          onBlur={() => setToDateFocused(false)}
          sx={{ minWidth: 200, '& fieldset': { borderRadius: '8px' } }}
        />
        <Box sx={{ flex: 1 }} />
        <Button variant="text" color="error" startIcon={<Clear />} onClick={handleClear} sx={{ textTransform: 'none' }}>
          Clear All Filters
        </Button>
      </Box>
    </Collapse>
  </Box>
  );
}
