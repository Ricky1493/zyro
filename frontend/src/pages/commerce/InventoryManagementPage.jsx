import { Box, Typography, Paper } from '@mui/material';
import { Inventory2 } from '@mui/icons-material';

export default function InventoryManagementPage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 3 }}>
        Stock Management
      </Typography>
      <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 3, border: '1px dashed grey' }}>
        <Inventory2 sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
        <Typography variant="h6" color="text.secondary">
          Stock Management Module is under construction.
        </Typography>
      </Paper>
    </Box>
  );
}
