import { TextField, Box, Typography, Card, CardContent } from '@mui/material';
import { styled, alpha } from '@mui/material/styles';

export const ModernTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    height: '48px',
    borderRadius: '10px',
    fontSize: '15px',
    backgroundColor: theme.palette.mode === 'light' ? '#FFFFFF' : 'rgba(255,255,255,0.04)',
    transition: 'all 0.2s ease-in-out',
    '& fieldset': {
      borderColor: theme.palette.mode === 'light' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)',
    },
    '&:hover fieldset': {
      borderColor: theme.palette.mode === 'light' ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)',
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary.main,
      borderWidth: '1px',
      boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.15)}`,
    },
  },
  '& .MuiInputBase-input': {
    padding: '0 14px',
    height: '100%',
    boxSizing: 'border-box',
  },
  '& .MuiSelect-select': {
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    paddingTop: 0,
    paddingBottom: 0,
    boxSizing: 'border-box',
  }
}));

export const FieldLabel = ({ children, required }) => (
  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.75, display: 'block', textTransform: 'uppercase', fontSize: '13px', letterSpacing: '0.05em' }}>
    {children}{required && <Box component="span" sx={{ color: 'error.main', ml: 0.5 }}>*</Box>}
  </Typography>
);

export const SectionCard = ({ title, subtitle, children }) => (
  <Card sx={{ borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', mb: 4, border: '1px solid rgba(0,0,0,0.04)' }}>
    <Box sx={{ p: 3, borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
      <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '22px', color: 'text.primary', mb: 0.5 }}>{title}</Typography>
      {subtitle && <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '14px' }}>{subtitle}</Typography>}
    </Box>
    <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
      {children}
    </CardContent>
  </Card>
);
