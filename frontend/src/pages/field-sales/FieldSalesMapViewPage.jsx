import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, TextField, MenuItem, Button,
  Chip, IconButton, Tooltip, Stack, Avatar, Card, CardContent,
  Tab, Tabs, InputAdornment, CircularProgress, Divider, Badge,
  useTheme, alpha
} from '@mui/material';
import {
  Map as MapIcon, LocationOn, Person, DirectionsCar, CheckCircle,
  Schedule, Error as ErrorIcon, Refresh, AddCircle, Phone, Email,
  Search, MyLocation, Store, Layers, FilterList, Navigation,
  TrendingUp, AttachMoney, AltRoute as RouteIcon
} from '@mui/icons-material';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { toast } from 'react-hot-toast';

import { fieldSalesService } from '../../services/fieldSalesServices';
import BulkVisitPlannerModal from './BulkVisitPlannerModal';

// Fix Leaflet Default Marker icon path issues in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG Icons for Leaflet Pins
const createCustomPin = (color, text, iconType = 'store') => {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `
      <div style="
        position: relative;
        width: 34px;
        height: 34px;
        background-color: ${color};
        border: 2.5px solid #ffffff;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        font-weight: 700;
        font-size: 11px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        transform: translate(-50%, -50%);
      ">
        ${text || (iconType === 'check' ? '✓' : iconType === 'rep' ? '👤' : '🏪')}
        <div style="
          position: absolute;
          bottom: -6px;
          left: 50%;
          transform: translateX(-50%);
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid ${color};
        "></div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });
};

export default function FieldSalesMapViewPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;

  // Filters
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PLANNED' | 'COMPLETED' | 'IN_PROGRESS'
  const [searchEmployeeQuery, setSearchEmployeeQuery] = useState('');

  // Attendance Tab: 0 = All, 1 = Absent, 2 = Active, 3 = Shift Ended
  const [attendanceTab, setAttendanceTab] = useState(1);

  // Lookups & Data
  const [teamEmployees, setTeamEmployees] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [visits, setVisits] = useState([]);
  const [telemetry, setTelemetry] = useState([]);
  const [loading, setLoading] = useState(true);

  // Bulk Planner Modal
  const [bulkPlannerOpen, setBulkPlannerOpen] = useState(false);

  // Map reference
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const polylineLayerRef = useRef(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Default center: India (Delhi: 28.6139, 77.2090)
    const map = L.map(mapContainerRef.current, {
      center: [28.6139, 77.2090],
      zoom: 11,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    polylineLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Force map to adapt to parent container width/height after initial render
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Fetch Lookups
  useEffect(() => {
    if (!companyId) return;
    Promise.allSettled([
      fieldSalesService.getTeamEmployees(companyId),
      fieldSalesService.getRoutes(companyId, { page: 1, pageSize: 200, status: 'Active' })
    ]).then(([empRes, routeRes]) => {
      if (empRes.status === 'fulfilled') setTeamEmployees(empRes.value.data?.data || []);
      if (routeRes.status === 'fulfilled') setRoutes(routeRes.value.data?.data?.items || []);
    });
  }, [companyId]);

  // Fetch Visits & Telemetry
  const loadMapData = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const [visitRes, telemRes] = await Promise.allSettled([
        fieldSalesService.getVisits(companyId, {
          fromDate: selectedDate,
          toDate: selectedDate,
          employeeId: selectedEmployeeId ? parseInt(selectedEmployeeId) : undefined,
          routeId: selectedRouteId ? parseInt(selectedRouteId) : undefined,
          page: 1,
          pageSize: 500,
        }),
        fieldSalesService.getManagerTelemetry(companyId, {
          date: selectedDate,
        })
      ]);

      if (visitRes.status === 'fulfilled') {
        const raw = visitRes.value.data?.data;
        setVisits(raw?.items || raw || []);
      }
      if (telemRes.status === 'fulfilled') {
        setTelemetry(telemRes.value.data?.data || []);
      }
    } catch {
      toast.error('Failed to load live map data');
    } finally {
      setLoading(false);
    }
  }, [companyId, selectedDate, selectedEmployeeId, selectedRouteId]);

  useEffect(() => {
    loadMapData();
  }, [loadMapData]);

  // Categorize Employees Telemetry: Absent vs Active vs Done
  const telemetrySummary = useMemo(() => {
    const absent = [];
    const active = [];
    const shiftEnded = [];

    telemetry.forEach(rep => {
      if (!rep.punchInTime) {
        absent.push(rep);
      } else if (!rep.punchOutTime) {
        active.push(rep);
      } else {
        shiftEnded.push(rep);
      }
    });

    return { absent, active, shiftEnded, total: telemetry.length };
  }, [telemetry]);

  // Filtered Telemetry based on Tab & Search
  const filteredReps = useMemo(() => {
    let list = [];
    if (attendanceTab === 0) list = telemetry;
    else if (attendanceTab === 1) list = telemetrySummary.absent;
    else if (attendanceTab === 2) list = telemetrySummary.active;
    else if (attendanceTab === 3) list = telemetrySummary.shiftEnded;

    if (!searchEmployeeQuery) return list;
    const q = searchEmployeeQuery.toLowerCase();
    return list.filter(r =>
      r.fullName?.toLowerCase().includes(q) ||
      r.mobile?.includes(q) ||
      r.email?.toLowerCase().includes(q)
    );
  }, [attendanceTab, telemetry, telemetrySummary, searchEmployeeQuery]);

  // Filtered Visits on Map
  const filteredVisits = useMemo(() => {
    return visits.filter(v => {
      if (statusFilter === 'PLANNED') return v.status === 'Planned';
      if (statusFilter === 'COMPLETED') return v.status === 'Completed';
      if (statusFilter === 'IN_PROGRESS') return v.status === 'In Progress';
      return true;
    });
  }, [visits, statusFilter]);

  // Update Leaflet Map Markers & Polylines
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();
    if (polylineLayerRef.current) polylineLayerRef.current.clearLayers();

    const bounds = [];
    const routeCoords = [];

    // 1. Add Visit Markers
    filteredVisits.forEach((visit, index) => {
      // Coordinate priority: customer geo-tag, then checkin coords
      const lat = parseFloat(visit.customerLatitude || visit.checkinLat);
      const lng = parseFloat(visit.customerLongitude || visit.checkinLng);

      if (!lat || !lng || isNaN(lat) || isNaN(lng)) return;

      bounds.push([lat, lng]);
      if (selectedEmployeeId) {
        routeCoords.push([lat, lng]);
      }

      const isCompleted = visit.status === 'Completed';
      const isInProgress = visit.status === 'In Progress';
      const isPlanned = visit.status === 'Planned';

      const pinColor = isCompleted ? '#10b981' : isInProgress ? '#f59e0b' : '#3b82f6';
      const pinIcon = createCustomPin(
        pinColor,
        `${index + 1}`,
        isCompleted ? 'check' : 'store'
      );

      const marker = L.marker([lat, lng], { icon: pinIcon });

      // Rich popup content
      const popupHtml = `
        <div style="font-family: inherit; font-size: 13px; line-height: 1.5; min-width: 220px; padding: 2px;">
          <div style="font-weight: 800; font-size: 14px; margin-bottom: 4px; color: #1e293b;">
            ${visit.visitCustomerName || visit.shopOrCompanyName || 'Customer Outlet'}
          </div>
          <div style="font-size: 11px; color: #64748b; margin-bottom: 8px;">
            ${visit.visitCustomerAddress || 'Address on file'}
          </div>
          <div style="display: flex; gap: 6px; margin-bottom: 8px;">
            <span style="
              background: ${isCompleted ? '#dcfce7' : isInProgress ? '#fef3c7' : '#dbeafe'};
              color: ${isCompleted ? '#166534' : isInProgress ? '#92400e' : '#1e40af'};
              padding: 2px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;
            ">
              ${visit.status}
            </span>
            <span style="background: #f1f5f9; color: #475569; padding: 2px 8px; border-radius: 12px; font-size: 11px;">
              ${visit.purpose || 'Visit'}
            </span>
          </div>
          <div style="border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 12px;">
            <strong>Officer:</strong> ${visit.employeeName || 'Assigned FSO'}<br/>
            <strong>Scheduled:</strong> ${visit.visitTime ? visit.visitTime.substring(0, 5) : 'All Day'}<br/>
            ${visit.checkinTime ? `<strong>Check-in:</strong> ${new Date(visit.checkinTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}<br/>` : ''}
            ${visit.durationMinutes ? `<strong>Duration:</strong> ${visit.durationMinutes} mins<br/>` : ''}
          </div>
          <div style="margin-top: 8px;">
            <a href="https://maps.google.com/?q=${lat},${lng}" target="_blank" rel="noreferrer" style="
              display: inline-block; background: #2563eb; color: #fff; padding: 4px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;
            ">
              Navigate Google Maps ↗
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      markersLayerRef.current.addLayer(marker);
    });

    // 2. Add Live Officers Location Pins (for Active reps who punched in)
    telemetrySummary.active.forEach((rep) => {
      const lat = parseFloat(rep.lastCheckinLat || rep.punchInLat);
      const lng = parseFloat(rep.lastCheckinLng || rep.punchInLng);

      if (!lat || !lng || isNaN(lat) || isNaN(lng)) return;

      bounds.push([lat, lng]);

      const repIcon = createCustomPin('#8b5cf6', '👤', 'rep');
      const repMarker = L.marker([lat, lng], { icon: repIcon });

      const repPopupHtml = `
        <div style="font-family: inherit; font-size: 13px; line-height: 1.5; min-width: 200px;">
          <div style="font-weight: 800; font-size: 14px; color: #7c3aed; margin-bottom: 2px;">
            👤 ${rep.fullName}
          </div>
          <div style="font-size: 11px; color: #16a34a; font-weight: 700; margin-bottom: 6px;">
            🟢 Active On Field
          </div>
          <div style="font-size: 12px; border-top: 1px solid #e2e8f0; padding-top: 6px;">
            <strong>Punched In:</strong> ${new Date(rep.punchInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}<br/>
            <strong>Distance:</strong> ${rep.totalKmTraveled ? `${rep.totalKmTraveled} KM` : '0 KM'}<br/>
            <strong>Visits Done:</strong> ${rep.completedVisits} / ${rep.plannedVisits}<br/>
            ${rep.currentActiveOutlet ? `<strong>At Store:</strong> ${rep.currentActiveOutlet}<br/>` : ''}
          </div>
        </div>
      `;

      repMarker.bindPopup(repPopupHtml);
      markersLayerRef.current.addLayer(repMarker);
    });

    // 3. Connect visits with a Polyline if specific employee or route selected
    if (routeCoords.length > 1 && polylineLayerRef.current) {
      const polyline = L.polyline(routeCoords, {
        color: '#6366f1',
        weight: 3.5,
        opacity: 0.75,
        dashArray: '6, 8',
      });
      polylineLayerRef.current.addLayer(polyline);
    }

    // Auto-fit bounds
    if (bounds.length > 0) {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    } else {
      map.invalidateSize();
    }
  }, [filteredVisits, telemetrySummary, selectedEmployeeId]);

  // Center Map on a specific representative
  const handleLocateRep = (rep) => {
    const lat = parseFloat(rep.lastCheckinLat || rep.punchInLat);
    const lng = parseFloat(rep.lastCheckinLng || rep.punchInLng);

    if (lat && lng && mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 15, { animate: true });
      toast.success(`Centered map on ${rep.fullName}`);
    } else {
      toast.error(`No live GPS coordinates available for ${rep.fullName}`);
    }
  };

  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 84px)', overflow: 'hidden' }}>
      {/* Top Header & Filter Bar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ p: 1, bgcolor: '#eff6ff', borderRadius: 1, color: '#2563eb', display: 'flex' }}>
            <MapIcon />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>Field Sales Live Operations & Map View</Typography>
            <Typography variant="body2" color="text.secondary">
              Real-time monitoring of planned vs completed visits, active field officers, and shift absenteeism
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddCircle />}
            onClick={() => setBulkPlannerOpen(true)}
            sx={{ borderRadius: 1, fontWeight: 700, textTransform: 'none' }}
          >
            Bulk Schedule Visits
          </Button>
          <Tooltip title="Refresh Map Data">
            <IconButton onClick={loadMapData} sx={{ border: '1px solid #e2e8f0', borderRadius: 1 }}>
              <Refresh />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Filter Row & KPI Metrics Strip */}
      <Paper variant="outlined" sx={{ p: 1.5, mb: 2, borderRadius: 1, bgcolor: '#ffffff' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="Visit Date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Field Sales Officer"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">All Field Officers ({teamEmployees.length})</MenuItem>
              {teamEmployees.map(emp => (
                <MenuItem key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName || ''}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Route / Beat"
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="">All Routes ({routes.length})</MenuItem>
              {routes.map(r => (
                <MenuItem key={r.id} value={r.id}>{r.routeName}</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Status Quick Filter Pills */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', md: 'flex-end' }, flexWrap: 'wrap' }}>
              <Chip
                label={`All (${visits.length})`}
                clickable
                color={statusFilter === 'ALL' ? 'primary' : 'default'}
                onClick={() => setStatusFilter('ALL')}
                size="small"
                sx={{ fontWeight: 600 }}
              />
              <Chip
                label={`Planned (${visits.filter(v => v.status === 'Planned').length})`}
                clickable
                color={statusFilter === 'PLANNED' ? 'info' : 'default'}
                onClick={() => setStatusFilter('PLANNED')}
                size="small"
                sx={{ fontWeight: 600 }}
              />
              <Chip
                label={`Visited (${visits.filter(v => v.status === 'Completed').length})`}
                clickable
                color={statusFilter === 'COMPLETED' ? 'success' : 'default'}
                onClick={() => setStatusFilter('COMPLETED')}
                size="small"
                sx={{ fontWeight: 600 }}
              />
              <Chip
                label={`In Progress (${visits.filter(v => v.status === 'In Progress').length})`}
                clickable
                color={statusFilter === 'IN_PROGRESS' ? 'warning' : 'default'}
                onClick={() => setStatusFilter('IN_PROGRESS')}
                size="small"
                sx={{ fontWeight: 600 }}
              />
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Main Content Area: Split View (Left: Telemetry & Absenteeism, Right: Leaflet Map) */}
      <Grid container spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        {/* Left Side: Team Attendance & Absenteeism Drawer */}
        <Grid size={{ xs: 12, md: 4, lg: 3.5 }} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Paper variant="outlined" sx={{ height: '100%', borderRadius: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Header Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f8fafc' }}>
              <Tabs
                value={attendanceTab}
                onChange={(_, val) => setAttendanceTab(val)}
                variant="fullWidth"
                textColor="primary"
                indicatorColor="primary"
                sx={{ minHeight: 44 }}
              >
                <Tab
                  label={<Badge badgeContent={telemetrySummary.absent.length} color="error" sx={{ '& .MuiBadge-badge': { right: -10 } }}>Absent</Badge>}
                  sx={{ minHeight: 44, textTransform: 'none', fontWeight: 700, fontSize: 13 }}
                />
                <Tab
                  label={<Badge badgeContent={telemetrySummary.active.length} color="success" sx={{ '& .MuiBadge-badge': { right: -10 } }}>Active</Badge>}
                  sx={{ minHeight: 44, textTransform: 'none', fontWeight: 700, fontSize: 13 }}
                />
                <Tab
                  label={<Badge badgeContent={telemetrySummary.shiftEnded.length} color="default" sx={{ '& .MuiBadge-badge': { right: -10 } }}>Ended</Badge>}
                  sx={{ minHeight: 44, textTransform: 'none', fontWeight: 700, fontSize: 13 }}
                />
              </Tabs>
            </Box>

            {/* Rep Search Box */}
            <Box sx={{ p: 1.5, borderBottom: '1px solid #f1f5f9' }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search field officer..."
                value={searchEmployeeQuery}
                onChange={(e) => setSearchEmployeeQuery(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" color="action" />
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Box>

            {/* Rep Cards Scrollable List */}
            <Box sx={{ flex: 1, overflowY: 'auto', p: 1.5 }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress size={28} />
                </Box>
              ) : filteredReps.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                  <Typography variant="body2">No officers found in this category.</Typography>
                </Box>
              ) : (
                <Stack spacing={1.5}>
                  {filteredReps.map((rep) => {
                    const isAbsent = !rep.punchInTime;
                    const isActive = rep.punchInTime && !rep.punchOutTime;
                    const isEnded = Boolean(rep.punchOutTime);

                    return (
                      <Card
                        key={rep.employeeId}
                        variant="outlined"
                        sx={{
                          borderRadius: 1,
                          borderColor: isAbsent ? '#fca5a5' : isActive ? '#86efac' : '#e2e8f0',
                          bgcolor: isAbsent ? '#fff5f5' : isActive ? '#f0fdf4' : '#ffffff',
                          transition: 'all 0.2s',
                          '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }
                        }}
                      >
                        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <Box sx={{ display: 'flex', gap: 1.2, alignItems: 'center' }}>
                              <Avatar sx={{ width: 34, height: 34, bgcolor: isAbsent ? '#ef4444' : isActive ? '#10b981' : '#64748b', fontSize: 13, fontWeight: 700 }}>
                                {rep.fullName?.charAt(0) || 'U'}
                              </Avatar>
                              <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                  {rep.fullName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {rep.mobile || rep.email}
                                </Typography>
                              </Box>
                            </Box>

                            <Chip
                              label={isAbsent ? 'Absent' : isActive ? 'On Field' : 'Shift Done'}
                              size="small"
                              color={isAbsent ? 'error' : isActive ? 'success' : 'default'}
                              sx={{ fontWeight: 700, fontSize: 10, height: 20 }}
                            />
                          </Box>

                          <Divider sx={{ my: 1 }} />

                          {/* Detail metrics based on status */}
                          {isAbsent ? (
                            <Box sx={{ bgcolor: 'rgba(239,68,68,0.08)', p: 1, borderRadius: 1.5 }}>
                              <Typography variant="caption" color="error.main" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <ErrorIcon fontSize="inherit" /> Not Punched In Today
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
                                Assigned Planned Visits: <strong>{rep.plannedVisits} visits</strong> at risk
                              </Typography>
                              {rep.mobile && (
                                <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    href={`tel:${rep.mobile}`}
                                    startIcon={<Phone fontSize="inherit" />}
                                    sx={{ fontSize: 11, py: 0.3, textTransform: 'none', borderRadius: 1.5 }}
                                  >
                                    Call Officer
                                  </Button>
                                </Box>
                              )}
                            </Box>
                          ) : (
                            <Grid container spacing={1} sx={{ fontSize: 12 }}>
                              <Grid size={{ xs: 6 }}>
                                <Typography variant="caption" color="text.secondary">Punch In:</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {rep.punchInTime ? new Date(rep.punchInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                                </Typography>
                              </Grid>
                              <Grid size={{ xs: 6 }}>
                                <Typography variant="caption" color="text.secondary">Distance:</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {rep.totalKmTraveled ? `${rep.totalKmTraveled} KM` : '0 KM'}
                                </Typography>
                              </Grid>
                              <Grid size={{ xs: 6 }}>
                                <Typography variant="caption" color="text.secondary">Visits Done:</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#16a34a' }}>
                                  {rep.completedVisits} / {rep.plannedVisits}
                                </Typography>
                              </Grid>
                              <Grid size={{ xs: 6 }}>
                                <Typography variant="caption" color="text.secondary">Booked Vol:</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#2563eb' }}>
                                  ₹{Number(rep.bookedVolume || 0).toLocaleString('en-IN')}
                                </Typography>
                              </Grid>

                              {rep.currentActiveOutlet && (
                                <Grid size={{ xs: 12 }}>
                                  <Chip
                                    icon={<Store sx={{ fontSize: 14 }} />}
                                    label={`At: ${rep.currentActiveOutlet}`}
                                    size="small"
                                    color="warning"
                                    variant="outlined"
                                    sx={{ width: '100%', justifyContent: 'flex-start', fontSize: 11 }}
                                  />
                                </Grid>
                              )}

                              {isActive && (rep.lastCheckinLat || rep.punchInLat) && (
                                <Grid size={{ xs: 12 }}>
                                  <Button
                                    fullWidth
                                    size="small"
                                    variant="text"
                                    color="secondary"
                                    startIcon={<MyLocation fontSize="small" />}
                                    onClick={() => handleLocateRep(rep)}
                                    sx={{ fontSize: 11, py: 0.4, textTransform: 'none', fontWeight: 700 }}
                                  >
                                    Locate On Map
                                  </Button>
                                </Grid>
                              )}
                            </Grid>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </Stack>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Right Side: Interactive Leaflet Map */}
        <Grid size={{ xs: 12, md: 8, lg: 8.5 }} sx={{ height: '100%', minHeight: 450, display: 'flex', flexDirection: 'column' }}>
          <Paper
            variant="outlined"
            sx={{
              flex: 1,
              height: '100%',
              minHeight: 450,
              borderRadius: 1,
              overflow: 'hidden',
              position: 'relative',
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Map Canvas */}
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%', minHeight: 450, flex: 1 }} />

            {/* Map Legend Overlay */}
            <Paper
              sx={{
                position: 'absolute',
                top: 14,
                right: 14,
                zIndex: 1000,
                p: 1.5,
                borderRadius: 1,
                bgcolor: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(4px)',
                boxShadow: '0 4px 14px rgba(0,0,0,0.12)'
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 1, color: '#334155' }}>
                MAP LEGEND
              </Typography>
              <Stack spacing={0.6} sx={{ fontSize: 11 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: '#3b82f6' }} />
                  <span>Planned Visit ({visits.filter(v => v.status === 'Planned').length})</span>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: '#10b981' }} />
                  <span>Visited / Done ({visits.filter(v => v.status === 'Completed').length})</span>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: '#f59e0b' }} />
                  <span>In Progress ({visits.filter(v => v.status === 'In Progress').length})</span>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: '#8b5cf6' }} />
                  <span>Active Rep Pin ({telemetrySummary.active.length})</span>
                </Box>
              </Stack>
            </Paper>
          </Paper>
        </Grid>
      </Grid>

      {/* Bulk Visit Planner Dialog */}
      <BulkVisitPlannerModal
        open={bulkPlannerOpen}
        onClose={() => setBulkPlannerOpen(false)}
        companyId={companyId}
        onSuccess={() => {
          loadMapData();
        }}
      />
    </Box>
  );
}
