import React, { Component } from 'react';
import { Provider } from 'react-redux';
import { store } from './redux/store';
import AppRouter from './routes/AppRouter';
import { AppThemeProvider } from './contexts/ThemeContext';
import { Toaster } from 'react-hot-toast';
import { Box, Typography, Button, Paper } from '@mui/material';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, bgcolor: '#f8fafc' }}>
          <Paper sx={{ p: 4, maxWidth: 480, textAlign: 'center', borderRadius: 1, boxShadow: '0 12px 32px rgba(0,0,0,0.08)' }}>
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: '#1e293b' }}>
              Something went wrong
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
              An unexpected error occurred while loading this page.
            </Typography>
            {this.state.error && (
              <Box sx={{ p: 2, mb: 3, bgcolor: '#fee2e2', borderRadius: 1, textAlign: 'left', overflow: 'auto', maxHeight: 200 }}>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', color: '#991b1b', fontWeight: 700, display: 'block' }}>
                  {this.state.error.toString()}
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', color: '#b91c1c', whiteSpace: 'pre-wrap', fontSize: '0.7rem' }}>
                  {this.state.error.stack}
                </Typography>
              </Box>
            )}
            <Button
              variant="contained"
              onClick={() => {
                localStorage.removeItem('caUser');
                window.location.href = '/ca/login';
              }}
              sx={{ textTransform: 'none', fontWeight: 600, px: 3 }}
            >
              Reload & Sign In
            </Button>
          </Paper>
        </Box>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <AppThemeProvider>
          <Toaster position="top-right" />
          <AppRouter />
        </AppThemeProvider>
      </Provider>
    </ErrorBoundary>
  );
}
