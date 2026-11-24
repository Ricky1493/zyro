import { Box, Typography, Paper } from '@mui/material';
import { DirectionsCar } from '@mui/icons-material';

export default function VisitManagementPage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 3 }}>
        Visit Management
      </Typography>
      <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 3, border: '1px dashed grey' }}>
        <DirectionsCar sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
        <Typography variant="h6" color="text.secondary">
          Visit Management Module is under construction.
        </Typography>
      </Paper>
    </Box>
  );
}
