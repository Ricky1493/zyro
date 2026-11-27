import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Typography, Button, IconButton, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, InputAdornment, MenuItem,
  Select, FormControl, InputLabel, CircularProgress, Tooltip, alpha, useTheme,
  LinearProgress
} from '@mui/material';
import {
  Add, Search, Receipt, Visibility, ContentCopy, Download, Send,
  EditNote, EmojiEvents, Cancel, CollectionsBookmark, ArrowForward
} from '@mui/icons-material';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { crmService } from '../../../services/crmServices';
import { useAppTheme } from '../../../contexts/ThemeContext';

const STATUS_META = {
  Draft: { label: 'Draft', toneIdx: 2 },
  PendingApproval: { label: 'Pending Approval', toneIdx: 2 },
  Approved: { label: 'Approved', toneIdx: 4 },
  Sent: { label: 'Sent to Client', toneIdx: 1 },
  Accepted: { label: 'Accepted (Won)', toneIdx: 3 },
  Rejected: { label: 'Rejected', toneIdx: 0 },
  Expired: { label: 'Expired', toneIdx: 0 },
};

export default function QuotationListPage() {
  const theme = useTheme();
  const { chartSeries } = useAppTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [quotes, setQuotes] = useState([]);
  const [stageTab, setStageTab] = useState('open'); // 'open' | 'draft' | 'won' | 'lost' | 'all'
  const [search, setSearch] = useState('');
  const [repFilter, setRepFilter] = useState('all');

  const palette = chartSeries?.length ? chartSeries : ['#dc2b3f', '#e8772e', '#f0a63a', '#1ca878', '#3b82f6', '#8b5cf6'];

  const loadQuotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmService.getQuotations(companyId, {});
      const data = res.data?.data || res.data || {};
      const list = Array.isArray(data) ? data : (data?.items || []);
      setQuotes(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load quotations');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadQuotes();
  }, [loadQuotes]);

  const copyPublicLink = (token, e) => {
    e?.stopPropagation();
    const url = `${window.location.origin}/quote/${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Public Proposal link copied to clipboard!');
  };

  const stageGroups = useMemo(() => {
    const open = quotes.filter(q => ['Sent', 'Approved', 'PendingApproval'].includes(q.status));
    const draft = quotes.filter(q => q.status === 'Draft');
    const won = quotes.filter(q => q.status === 'Accepted');
    const lost = quotes.filter(q => ['Rejected', 'Expired'].includes(q.status));
    const sum = (arr) => arr.reduce((a, q) => a + Number(q.grandTotal || 0), 0);
    return {
      open: { list: open, total: sum(open) },
      draft: { list: draft, total: sum(draft) },
      won: { list: won, total: sum(won) },
      lost: { list: lost, total: sum(lost) },
      all: { list: quotes, total: sum(quotes) },
    };
  }, [quotes]);

  const reps = useMemo(() => {
    const set = new Set();
    quotes.forEach(q => {
      const name = q.preparedByName || q.createdByName || q.ownerName;
      if (name) set.add(name);
    });
    return Array.from(set).sort();
  }, [quotes]);

  const activeStageMeta = {
    open: { title: 'Awaiting reply', sub: 'Waiting on the buyer, soonest to lapse first.' },
    draft: { title: 'Drafts', sub: 'Proposals being prepared before sending.' },
    won: { title: 'Won', sub: 'Accepted commercial quotations.' },
    lost: { title: 'Lost', sub: 'Rejected or expired proposals.' },
    all: { title: 'All quotes', sub: 'Complete history across every stage.' },
  }[stageTab];

  const filteredQuotes = useMemo(() => {
    const base = stageGroups[stageTab]?.list || [];
    const s = search.trim().toLowerCase();
    return base
      .filter(q => {
        if (repFilter !== 'all') {
          const name = q.preparedByName || q.createdByName || q.ownerName || '';
          if (name !== repFilter) return false;
        }
        if (s) {
          const hay = `${q.quoteNumber || ''} ${q.customerName || ''} ${q.dealName || ''}`.toLowerCase();
          if (!hay.includes(s)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (stageTab === 'open') {
          const va = a.validUntil ? new Date(a.validUntil).getTime() : Number.MAX_SAFE_INTEGER;
          const vb = b.validUntil ? new Date(b.validUntil).getTime() : Number.MAX_SAFE_INTEGER;
          return va - vb;
        }
        return (b.id || 0) - (a.id || 0);
      });
  }, [stageGroups, stageTab, repFilter, search]);

  const chaseNext = useMemo(() => {
    if (stageTab !== 'open') return [];
    return stageGroups.open.list
      .slice()
      .sort((a, b) => {
        const va = a.validUntil ? new Date(a.validUntil).getTime() : Number.MAX_SAFE_INTEGER;
        const vb = b.validUntil ? new Date(b.validUntil).getTime() : Number.MAX_SAFE_INTEGER;
        return va - vb;
      })
      .slice(0, 3);
  }, [stageTab, stageGroups]);

  // Insights: Won & lost summary + Win rate by salesperson
  const insights = useMemo(() => {
    const wonCount = stageGroups.won.list.length;
    const declinedCount = quotes.filter(q => q.status === 'Rejected').length;
    const lapsedCount = quotes.filter(q => q.status === 'Expired').length;
    const totalDecided = Math.max(1, wonCount + declinedCount + lapsedCount);

    const byRep = {};
    quotes.forEach(q => {
      const rep = q.preparedByName || q.createdByName || q.ownerName || 'Sales Team';
      if (!byRep[rep]) byRep[rep] = { name: rep, won: 0, total: 0, value: 0 };
      byRep[rep].total += 1;
      if (q.status === 'Accepted') {
        byRep[rep].won += 1;
        byRep[rep].value += Number(q.grandTotal || 0);
      }
    });
    const repList = Object.values(byRep)
      .map(r => ({ ...r, rate: r.total > 0 ? Math.round((r.won / r.total) * 100) : 0 }))
      .sort((a, b) => b.rate - a.rate || b.total - a.total)
      .slice(0, 6);

    return { wonCount, declinedCount, lapsedCount, totalDecided, repList };
  }, [quotes, stageGroups]);

  const handleExportCsv = () => {
    const headers = ['Quote #', 'Revision', 'Account', 'Deal', 'Valid Until', 'Status', 'Grand Total'];
    const rows = filteredQuotes.map(q => [
      q.quoteNumber || '',
      q.revisionNumber || 1,
      `"${(q.customerName || '').replace(/"/g, '""')}"`,
      `"${(q.dealName || '').replace(/"/g, '""')}"`,
      q.validUntil ? dayjs(q.validUntil).format('YYYY-MM-DD') : '',
      q.status || '',
      q.grandTotal || 0,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quotes-${stageTab}-${dayjs().format('YYYY-MM-DD')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tiles = [
    { key: 'open', label: 'Awaiting reply', Icon: Send, color: palette[1] || '#e8772e' },
    { key: 'draft', label: 'Drafts', Icon: EditNote, color: palette[2] || '#f0a63a' },
    { key: 'won', label: 'Won', Icon: EmojiEvents, color: palette[3] || '#1ca878' },
    { key: 'lost', label: 'Lost', Icon: Cancel, color: palette[0] || '#dc2b3f' },
    { key: 'all', label: 'All quotes', Icon: CollectionsBookmark, color: palette[4] || theme.palette.primary.main },
  ];

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2.5, md: 3 } }}>
      {/* ── Basalt Page Header ── */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
            Quotes
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
            Plans, products and proposals priced for a customer: who to chase next and what each could bring in.
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="small"
          startIcon={<Add />}
          onClick={() => navigate('/ca/crm/quotes/new')}
          sx={{ borderRadius: '10px', fontWeight: 700, px: 2, py: 0.85 }}
        >
          New quote
        </Button>
      </Box>

      {/* ── 5 Interactive Stage Tiles (.qt-stages) ── */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' },
          gap: 1.5,
          mb: 3,
        }}
      >
        {tiles.map(({ key, label, Icon, color }) => {
          const isSelected = stageTab === key;
          const grp = stageGroups[key];
          return (
            <Card
              key={key}
              onClick={() => setStageTab(key)}
              sx={{
                p: 2,
                cursor: 'pointer',
                borderRadius: '16px',
                border: '1.5px solid',
                borderColor: isSelected ? color : theme.palette.divider,
                bgcolor: isSelected ? alpha(color, 0.06) : 'background.paper',
                boxShadow: isSelected ? `0 0 0 3px ${alpha(color, 0.14)}` : 'none',
                transition: 'all 0.18s ease',
                '&:hover': { borderColor: color },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25 }}>
                <Box
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: '8px',
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: alpha(color, 0.14),
                    color,
                  }}
                >
                  <Icon sx={{ fontSize: 16 }} />
                </Box>
                <Typography variant="body2" fontWeight={700} color="text.primary">
                  {label}
                </Typography>
              </Box>
              <Typography sx={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                {grp.list.length}
              </Typography>
              <Typography variant="caption" className="basalt-mono" color="text.secondary" sx={{ display: 'block', mt: 0.4 }}>
                ₹{grp.total.toLocaleString('en-IN')}
              </Typography>
            </Card>
          );
        })}
      </Box>

      {/* ── Main Quotes Card (.qt-card) ── */}
      <Card sx={{ borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ p: 3, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>{activeStageMeta.title}</Typography>
            <Typography variant="body2" color="text.secondary">{activeStageMeta.sub}</Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Download />}
            onClick={handleExportCsv}
            sx={{ borderRadius: '10px' }}
          >
            Export CSV
          </Button>
        </Box>

        {/* Toolbar */}
        <Box sx={{ px: 3, pb: 2, display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', flex: 1 }}>
            <TextField
              size="small"
              placeholder="Quote, account or deal"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>,
              }}
              sx={{ minWidth: 240, flex: { xs: '1 1 100%', sm: '0 1 280px' } }}
            />
            <FormControl size="small" sx={{ minWidth: 165 }}>
              <InputLabel>Prepared by</InputLabel>
              <Select value={repFilter} label="Prepared by" onChange={(e) => setRepFilter(e.target.value)}>
                <MenuItem value="all">Anyone</MenuItem>
                {reps.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <Typography variant="caption" className="basalt-mono" color="text.secondary" fontWeight={600}>
            {filteredQuotes.length} quote{filteredQuotes.length === 1 ? '' : 's'}
          </Typography>
        </Box>

        {/* Chase Next Strip (.qt-chase) */}
        {chaseNext.length > 0 && (
          <Box sx={{ mx: 3, mb: 2.5, p: 2, borderRadius: '12px', bgcolor: alpha(palette[1] || '#e8772e', 0.06), border: `1px solid ${alpha(palette[1] || '#e8772e', 0.22)}` }}>
            <Typography variant="caption" fontWeight={800} sx={{ textTransform: 'uppercase', letterSpacing: 0.6, color: palette[1] || '#e8772e', display: 'block', mb: 1 }}>
              Chase next
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
              {chaseNext.map(q => (
                <Box
                  key={q.id}
                  onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}
                  sx={{
                    p: 1.5,
                    borderRadius: '10px',
                    bgcolor: 'background.paper',
                    border: `1px solid ${theme.palette.divider}`,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1,
                    '&:hover': { borderColor: palette[1] || theme.palette.primary.main },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={700} noWrap>
                      {q.customerName || q.dealName || q.quoteNumber}
                    </Typography>
                    <Typography variant="caption" className="basalt-mono" color="text.secondary" noWrap display="block">
                      {q.quoteNumber} • ₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                  <ArrowForward fontSize="small" color="action" />
                </Box>
              ))}
            </Box>
          </Box>
        )}

        {/* Table */}
        <TableContainer>
          <Table size="medium">
            <TableHead>
              <TableRow sx={{ bgcolor: alpha(theme.palette.text.primary, 0.025) }}>
                <TableCell sx={{ fontWeight: 700 }}>Quote</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Account / Deal</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Valid until</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Total</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                  </TableCell>
                </TableRow>
              ) : filteredQuotes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <Receipt sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="subtitle2" fontWeight={700}>No quotes in this view</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Try another stage tile or create a new quotation.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : filteredQuotes.map(q => {
                const st = STATUS_META[q.status] || { label: q.status || 'Draft', toneIdx: 2 };
                const col = palette[st.toneIdx % palette.length];
                return (
                  <TableRow key={q.id} hover onClick={() => navigate(`/ca/crm/quotes/${q.id}`)} sx={{ cursor: 'pointer' }}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={800} color="primary.main">
                        {q.quoteNumber}
                      </Typography>
                      <Typography variant="caption" className="basalt-mono" color="text.secondary">
                        Rev {q.revisionNumber || 1}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {q.customerName || 'Direct Account'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {q.dealName || `Deal #${q.dealId || '—'}`}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" className="basalt-mono">
                        {q.validUntil ? dayjs(q.validUntil).format('DD MMM YYYY') : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.7,
                          px: 1.25,
                          py: 0.35,
                          borderRadius: '999px',
                          bgcolor: alpha(col, 0.14),
                          color: col,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: col }} />
                        {st.label}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        ₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Box sx={{ display: 'inline-flex', gap: 0.5 }}>
                        {q.publicToken && (
                          <Tooltip title="Copy Public Link">
                            <IconButton size="small" onClick={(e) => copyPublicLink(q.publicToken, e)}>
                              <ContentCopy fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Create Revision">
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/ca/crm/quotes/new?dealId=${q.dealId || ''}&customerId=${q.customerId || ''}&quoteId=${q.id}&mode=revision`)}
                          >
                            <Add fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="View Proposal">
                          <IconButton size="small" color="primary" onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* ── Two Equal-Height Bottom Insight Cards (.qt-insights) ── */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.25fr 1fr' }, gap: 2.5 }}>
        <Card sx={{ p: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
          <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Won and lost</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            {insights.wonCount} won • {insights.declinedCount} declined • {insights.lapsedCount} lapsed
          </Typography>
          <Box sx={{ display: 'flex', height: 22, borderRadius: '999px', overflow: 'hidden', bgcolor: alpha(theme.palette.divider, 0.4), gap: '2px', mb: 2.5 }}>
            {insights.wonCount > 0 && (
              <Box sx={{ width: `${(insights.wonCount / insights.totalDecided) * 100}%`, bgcolor: palette[3] || '#1ca878' }} />
            )}
            {insights.declinedCount > 0 && (
              <Box sx={{ width: `${(insights.declinedCount / insights.totalDecided) * 100}%`, bgcolor: palette[0] || '#dc2b3f' }} />
            )}
            {insights.lapsedCount > 0 && (
              <Box sx={{ width: `${(insights.lapsedCount / insights.totalDecided) * 100}%`, bgcolor: palette[2] || '#f0a63a' }} />
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            {[
              { label: 'Won', count: insights.wonCount, col: palette[3] || '#1ca878' },
              { label: 'Declined', count: insights.declinedCount, col: palette[0] || '#dc2b3f' },
              { label: 'Lapsed', count: insights.lapsedCount, col: palette[2] || '#f0a63a' },
            ].map(item => (
              <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.85 }}>
                <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.col }} />
                <Typography variant="body2" color="text.secondary">
                  {item.label}: <strong style={{ color: theme.palette.text.primary }}>{item.count}</strong>
                </Typography>
              </Box>
            ))}
          </Box>
        </Card>

        <Card sx={{ p: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
          <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Win rate by salesperson</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Accepted proposals out of total issued.
          </Typography>
          {insights.repList.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No quote activity yet.</Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {insights.repList.map((r, i) => {
                const col = palette[i % palette.length];
                return (
                  <Box key={r.name}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
                      <Typography variant="caption" className="basalt-mono" fontWeight={700}>
                        {r.won}/{r.total} ({r.rate}%)
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={r.rate}
                      sx={{
                        height: 7,
                        borderRadius: 999,
                        bgcolor: alpha(col, 0.14),
                        '& .MuiLinearProgress-bar': { bgcolor: col, borderRadius: 999 },
                      }}
                    />
                  </Box>
                );
              })}
            </Box>
          )}
        </Card>
      </Box>
    </Box>
  );
}
