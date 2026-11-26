import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Grid, LinearProgress, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip, Button, IconButton,
  Tooltip, alpha, useTheme, Alert, CircularProgress
} from '@mui/material';
import {
  Speed, LocalFireDepartment, Whatshot, AcUnit, CheckCircle,
  TrendingUp, Refresh, ArrowForward, Phone, WhatsApp, Add
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import CrmSubNav, { LEAD_SUB_NAV_ITEMS } from '../../components/crm/CrmSubNav';
import { crmService } from '../../services/crmServices';

export default function LeadScoringPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState([]);

  const loadLeads = async () => {
    setLoading(true);
    try {
      const res = await crmService.getAllLeads(companyId, { page: 1, pageSize: 50 });
      const items = res.data?.data?.items || res.data?.items || [];
      // Sort leads by score descending
      items.sort((a, b) => (b.leadScore || 0) - (a.leadScore || 0));
      setLeads(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, [companyId]);

  const hotCount = leads.filter(l => (l.leadScore || 0) >= 70).length;
  const warmCount = leads.filter(l => (l.leadScore || 0) >= 45 && (l.leadScore || 0) < 70).length;
  const coldCount = leads.filter(l => (l.leadScore || 0) < 45).length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Lead Scoring Engine"
        subtitle="AI & heuristic probability scoring (0-100) based on profile completeness, engagement & activity"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/crm/leads')}
              size="small"
            >
              Add New Lead
            </Button>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadLeads} size="small">
              Recalculate
            </Button>
          </Box>
        }
      />

      <CrmSubNav items={LEAD_SUB_NAV_ITEMS} />

      {/* Grade Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid xs={12} sm={4}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#dc2626', 0.05), border: '1px solid', borderColor: alpha('#dc2626', 0.2) }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#dc2626', fontWeight: 800, letterSpacing: 0.5 }}>
                  HOT LEADS (SCORE 70 - 100)
                </Typography>
                <Typography variant="h3" fontWeight={800} sx={{ color: '#dc2626', mt: 0.5 }}>
                  {hotCount}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  High buying intent & immediate close potential
                </Typography>
              </Box>
              <LocalFireDepartment sx={{ fontSize: 48, color: '#dc2626' }} />
            </Box>
          </Card>
        </Grid>

        <Grid xs={12} sm={4}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#d97706', 0.05), border: '1px solid', borderColor: alpha('#d97706', 0.2) }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#d97706', fontWeight: 800, letterSpacing: 0.5 }}>
                  WARM LEADS (SCORE 45 - 69)
                </Typography>
                <Typography variant="h3" fontWeight={800} sx={{ color: '#d97706', mt: 0.5 }}>
                  {warmCount}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Active interest requiring follow-up nurture
                </Typography>
              </Box>
              <Whatshot sx={{ fontSize: 48, color: '#d97706' }} />
            </Box>
          </Card>
        </Grid>

        <Grid xs={12} sm={4}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#6b7280', 0.05), border: '1px solid', borderColor: alpha('#6b7280', 0.2) }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#4b5563', fontWeight: 800, letterSpacing: 0.5 }}>
                  COLD LEADS (SCORE 0 - 44)
                </Typography>
                <Typography variant="h3" fontWeight={800} sx={{ color: '#4b5563', mt: 0.5 }}>
                  {coldCount}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Early stage, missing details, or low engagement
                </Typography>
              </Box>
              <AcUnit sx={{ fontSize: 48, color: '#6b7280' }} />
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Scoring Weight Breakdown Banner */}
      <Card sx={{ mb: 3, p: 2, bgcolor: alpha(theme.palette.primary.main, 0.03), border: `1px dashed ${theme.palette.primary.main}` }}>
        <Typography variant="subtitle2" fontWeight={800} color="primary.main" sx={{ mb: 1 }}>
          ⚙️ How Lead Scoring Works
        </Typography>
        <Grid container spacing={2}>
          <Grid xs={12} sm={4}>
            <Typography variant="caption" fontWeight={700} display="block">Profile Completeness (+50 pts max)</Typography>
            <Typography variant="caption" color="text.secondary">Verified mobile (+15), email (+15), company (+10), requirement details (+10)</Typography>
          </Grid>
          <Grid xs={12} sm={4}>
            <Typography variant="caption" fontWeight={700} display="block">Pipeline Progression (+30 pts max)</Typography>
            <Typography variant="caption" color="text.secondary">Interested (+10), Follow-Up (+15), Quotation Sent (+20), Won (+30)</Typography>
          </Grid>
          <Grid xs={12} sm={4}>
            <Typography variant="caption" fontWeight={700} display="block">Active Touchpoints (+20 pts max)</Typography>
            <Typography variant="caption" color="text.secondary">Active next follow-up date (+10), recent timeline activity (+10)</Typography>
          </Grid>
        </Grid>
      </Card>

      {/* Ranked Leads Table */}
      <Card sx={{ borderRadius: 1 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" fontWeight={800}>
            Prioritized Leads by Buying Intent
          </Typography>
          <Button
            variant="outlined"
            size="small"
            onClick={() => navigate('/ca/crm/leads')}
          >
            View All in Lead Management
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Evaluating and scoring leads...</Typography>
          </Box>
        ) : leads.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">No leads recorded yet.</Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/crm/leads')}
              sx={{ mt: 2 }}
            >
              Add First Lead
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Rank & Score</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Grade</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Lead Name & Company</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Source</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Assigned Rep</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Quick Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {leads.map((lead, index) => {
                  const score = lead.leadScore || 50;
                  const isHot = score >= 70;
                  const isWarm = score >= 45 && score < 70;
                  const barColor = isHot ? '#dc2626' : isWarm ? '#d97706' : '#9ca3af';

                  return (
                    <TableRow key={lead.id} hover>
                      <TableCell sx={{ width: 180 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Typography variant="body2" fontWeight={800} sx={{ width: 24, color: 'text.secondary' }}>
                            #{index + 1}
                          </Typography>
                          <Box sx={{ flex: 1 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
                              <Typography variant="caption" fontWeight={800} sx={{ color: barColor }}>
                                {score}/100
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={score}
                              sx={{
                                height: 6,
                                borderRadius: 1,
                                bgcolor: alpha(barColor, 0.2),
                                '& .MuiLinearProgress-bar': { bgcolor: barColor, borderRadius: 1 }
                              }}
                            />
                          </Box>
                        </Box>
                      </TableCell>

                      <TableCell>
                        {isHot ? (
                          <Chip icon={<LocalFireDepartment sx={{ fontSize: '14px !important', color: '#dc2626' }} />} label="Hot" size="small" sx={{ bgcolor: '#fef2f2', color: '#dc2626', fontWeight: 800 }} />
                        ) : isWarm ? (
                          <Chip icon={<Whatshot sx={{ fontSize: '14px !important', color: '#d97706' }} />} label="Warm" size="small" sx={{ bgcolor: '#fffbeb', color: '#d97706', fontWeight: 800 }} />
                        ) : (
                          <Chip icon={<AcUnit sx={{ fontSize: '14px !important', color: '#6b7280' }} />} label="Cold" size="small" sx={{ bgcolor: '#f3f4f6', color: '#6b7280', fontWeight: 800 }} />
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {lead.leadName}
                        </Typography>
                        {lead.companyName && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {lead.companyName}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Chip label={lead.status || 'New'} size="small" variant="outlined" sx={{ fontSize: '0.72rem' }} />
                      </TableCell>

                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {lead.source || 'Direct'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                          {lead.assignedEmployeeName || 'Unassigned'}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => navigate(`/ca/crm/leads/${lead.id}`)}
                          sx={{ fontSize: '0.72rem', py: 0.3 }}
                        >
                          Open Lead
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}
