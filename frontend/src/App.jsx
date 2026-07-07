import React, { useState, useEffect } from 'react';
import { 
  createTheme, 
  ThemeProvider, 
  CssBaseline, 
  AppBar, 
  Toolbar, 
  Typography, 
  Button, 
  Box, 
  Container,
  Chip,
  IconButton
} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ListAltIcon from '@mui/icons-material/ListAlt';
import Login from './components/Login.jsx';
import ReportForm from './components/ReportForm.jsx';
import Dashboard from './components/Dashboard.jsx';
import { AuthContext } from './context/AuthContext.js';

// Premium MUI Theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#0284c7', // Sky 600
      light: '#38bdf8',
      dark: '#0369a1',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0f172a', // Slate 900
      light: '#334155',
      dark: '#020617',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
    text: {
      primary: '#0f172a',
      secondary: '#475569',
    },
  },
  typography: {
    fontFamily: '"Outfit", "Inter", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 16px',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
        },
      },
    },
  },
});

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user data on startup if token exists
  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    localStorage.setItem('token', token);

    fetch('/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(res => {
        if (!res.ok) {
          throw new Error('Session invalid');
        }
        return res.json();
      })
      .then(data => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(err => {
        console.error('Session restore failed:', err);
        setToken(null);
        localStorage.removeItem('token');
        setLoading(false);
      });
  }, [token]);

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  const login = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
          <Typography variant="h6" color="text.secondary">Loading Application Session...</Typography>
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          
          {user && (
            <AppBar position="sticky" elevation={0} sx={{ borderBottom: '1px solid #e2e8f0', bgcolor: 'background.paper', color: 'text.primary' }}>
              <Container maxWidth="xl">
                <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <ListAltIcon color="primary" fontSize="medium" />
                    <Typography
                      variant="h6"
                      noWrap
                      component="a"
                      href="#"
                      sx={{
                        fontFamily: 'Outfit, sans-serif',
                        fontWeight: 700,
                        color: 'inherit',
                        textDecoration: 'none',
                      }}
                    >
                      WeeklyReport
                    </Typography>
                  </Box>

                  <Box display="flex" alignItems="center" gap={2}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <AccountCircleIcon fontSize="small" color="action" />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {user.fullName}
                      </Typography>
                      <Chip 
                        label={user.role === 'manager' ? 'Manager' : 'Team Member'} 
                        size="small" 
                        color={user.role === 'manager' ? 'secondary' : 'primary'}
                        sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                      />
                    </Box>

                    <Button 
                      variant="outlined" 
                      color="error" 
                      size="small"
                      startIcon={<LogoutIcon />}
                      onClick={logout}
                    >
                      Logout
                    </Button>
                  </Box>
                </Toolbar>
              </Container>
            </AppBar>
          )}

          <Box sx={{ flexGrow: 1, py: 4 }}>
            {!user ? (
              <Login />
            ) : user.role === 'manager' ? (
              <Dashboard />
            ) : (
              <ReportForm />
            )}
          </Box>
        </Box>
      </ThemeProvider>
    </AuthContext.Provider>
  );
}
