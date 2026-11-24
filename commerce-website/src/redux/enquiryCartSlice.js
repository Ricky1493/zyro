import { createSlice } from '@reduxjs/toolkit';

const enquiryCartSlice = createSlice({
  name: 'enquiryCart',
  initialState: {
    items: [],         // [{ id, productName, sku, slug }]
    drawerOpen: false, // floating cart drawer
    modalOpen: false,  // final enquiry submission modal
  },
  reducers: {
    addItem: (state, action) => {
      const exists = state.items.find(i => i.id === action.payload.id);
      if (!exists) {
        state.items.push(action.payload);
      }
    },
    removeItem: (state, action) => {
      state.items = state.items.filter(i => i.id !== action.payload);
    },
    clearCart: (state) => {
      state.items = [];
      state.drawerOpen = false;
      state.modalOpen = false;
    },
    openDrawer: (state) => { state.drawerOpen = true; },
    closeDrawer: (state) => { state.drawerOpen = false; },
    openModal: (state) => { state.modalOpen = true; state.drawerOpen = false; },
    closeModal: (state) => { state.modalOpen = false; },
  },
});

export const { addItem, removeItem, clearCart, openDrawer, closeDrawer, openModal, closeModal } = enquiryCartSlice.actions;
export default enquiryCartSlice.reducer;
