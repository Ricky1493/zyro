import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { crmService } from '../../services/crmServices';

// Async Thunks
export const fetchDashboardMetrics = createAsyncThunk(
  'crm/fetchDashboardMetrics',
  async ({ companyId, employeeId = 0 }, { rejectWithValue }) => {
    try {
      const response = await crmService.getDashboardMetrics(companyId, employeeId);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch metrics');
    }
  }
);

export const fetchLeads = createAsyncThunk(
  'crm/fetchLeads',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await crmService.getAllLeads(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch leads');
    }
  }
);

export const fetchLeadDetails = createAsyncThunk(
  'crm/fetchLeadDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const response = await crmService.getLeadById(companyId, id);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch lead details');
    }
  }
);

// ── Notes ──────────────────────────────────────────────────────────────────
export const addLeadNote = createAsyncThunk(
  'crm/addLeadNote',
  async ({ companyId, leadId, note }, { dispatch, rejectWithValue }) => {
    try {
      await crmService.addLeadNote(companyId, leadId, { note });
      dispatch(fetchLeadDetails({ companyId, id: leadId }));
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to add note');
    }
  }
);

export const deleteLeadNote = createAsyncThunk(
  'crm/deleteLeadNote',
  async ({ companyId, leadId, noteId }, { dispatch, rejectWithValue }) => {
    try {
      await crmService.deleteLeadNote(companyId, leadId, noteId);
      dispatch(fetchLeadDetails({ companyId, id: leadId }));
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete note');
    }
  }
);

// ── Documents ──────────────────────────────────────────────────────────────
export const uploadLeadDocument = createAsyncThunk(
  'crm/uploadLeadDocument',
  async ({ companyId, leadId, formData }, { dispatch, rejectWithValue }) => {
    try {
      await crmService.uploadLeadDocument(companyId, leadId, formData);
      dispatch(fetchLeadDetails({ companyId, id: leadId }));
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to upload document');
    }
  }
);

export const deleteLeadDocument = createAsyncThunk(
  'crm/deleteLeadDocument',
  async ({ companyId, leadId, docId }, { dispatch, rejectWithValue }) => {
    try {
      await crmService.deleteLeadDocument(companyId, leadId, docId);
      dispatch(fetchLeadDetails({ companyId, id: leadId }));
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete document');
    }
  }
);

const initialState = {
  metrics: {
    totalLeads: 0, newLeads: 0, pendingLeads: 0, convertedLeads: 0, lostLeads: 0,
    funnel: [], sourceDistribution: []
  },
  metricsLoading: false,
  metricsError: null,
  
  leads: [],
  totalCount: 0,
  leadsLoading: false,
  leadsError: null,
  
  leadDetails: null,
  leadDetailsLoading: false,
  leadDetailsError: null,

  // Notes / Documents mutation loading states
  noteLoading: false,
  noteError: null,
  docLoading: false,
  docError: null,
};

const crmSlice = createSlice({
  name: 'crm',
  initialState,
  reducers: {
    clearCrmErrors: (state) => {
      state.metricsError = null;
      state.leadsError = null;
      state.leadDetailsError = null;
      state.noteError = null;
      state.docError = null;
    },
    clearLeadDetails: (state) => {
      state.leadDetails = null;
    }
  },
  extraReducers: (builder) => {
    // Metrics
    builder.addCase(fetchDashboardMetrics.pending, (state) => {
      state.metricsLoading = true;
      state.metricsError = null;
    });
    builder.addCase(fetchDashboardMetrics.fulfilled, (state, action) => {
      state.metricsLoading = false;
      state.metrics = action.payload;
    });
    builder.addCase(fetchDashboardMetrics.rejected, (state, action) => {
      state.metricsLoading = false;
      state.metricsError = action.payload;
    });

    // Leads List
    builder.addCase(fetchLeads.pending, (state) => {
      state.leadsLoading = true;
      state.leadsError = null;
    });
    builder.addCase(fetchLeads.fulfilled, (state, action) => {
      state.leadsLoading = false;
      state.leads = action.payload.items;
      state.totalCount = action.payload.totalCount;
    });
    builder.addCase(fetchLeads.rejected, (state, action) => {
      state.leadsLoading = false;
      state.leadsError = action.payload;
    });

    // Lead Details
    builder.addCase(fetchLeadDetails.pending, (state) => {
      state.leadDetailsLoading = true;
      state.leadDetailsError = null;
    });
    builder.addCase(fetchLeadDetails.fulfilled, (state, action) => {
      state.leadDetailsLoading = false;
      state.leadDetails = action.payload;
    });
    builder.addCase(fetchLeadDetails.rejected, (state, action) => {
      state.leadDetailsLoading = false;
      state.leadDetailsError = action.payload;
    });

    // Notes
    builder.addCase(addLeadNote.pending, (state) => { state.noteLoading = true; state.noteError = null; });
    builder.addCase(addLeadNote.fulfilled, (state) => { state.noteLoading = false; });
    builder.addCase(addLeadNote.rejected, (state, action) => { state.noteLoading = false; state.noteError = action.payload; });

    builder.addCase(deleteLeadNote.pending, (state) => { state.noteLoading = true; });
    builder.addCase(deleteLeadNote.fulfilled, (state) => { state.noteLoading = false; });
    builder.addCase(deleteLeadNote.rejected, (state, action) => { state.noteLoading = false; state.noteError = action.payload; });

    // Documents
    builder.addCase(uploadLeadDocument.pending, (state) => { state.docLoading = true; state.docError = null; });
    builder.addCase(uploadLeadDocument.fulfilled, (state) => { state.docLoading = false; });
    builder.addCase(uploadLeadDocument.rejected, (state, action) => { state.docLoading = false; state.docError = action.payload; });

    builder.addCase(deleteLeadDocument.pending, (state) => { state.docLoading = true; });
    builder.addCase(deleteLeadDocument.fulfilled, (state) => { state.docLoading = false; });
    builder.addCase(deleteLeadDocument.rejected, (state, action) => { state.docLoading = false; state.docError = action.payload; });
  }
});

export const { clearCrmErrors, clearLeadDetails } = crmSlice.actions;
export default crmSlice.reducer;
