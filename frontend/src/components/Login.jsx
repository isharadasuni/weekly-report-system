import React, { useState, useContext } from 'react';
import { 
  Box, 
  Card, 
  CardContent, 
  TextField, 
  Button, 
  Typography, 
  Container, 
  FormControl, 
  FormLabel, 
  RadioGroup, 
  FormControlLabel, 
  Radio, 
  Alert,
  Tabs,
  Tab
} from '@mui/material';
import { AuthContext } from '../context/AuthContext.js';
import ListAltIcon from '@mui/icons-material/ListAlt';

export default function Login() {
  const { login } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState(0); // 0 = Login, 1 = Register

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (activeTab === 1 && !fullName) {
      setError('Please enter your full name.');
      return;
    }

    const endpoint = activeTab === 0 ? '/api/auth/login' : '/api/auth/register';
    const payload = activeTab === 0 
      ? { username, password }
      : { username, password, fullName, role };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }

      if (activeTab === 0) {
        login(data.token, data.user);
      } else {
        setSuccess('Registration successful! Please log in on the Login tab.');
        setUsername('');
        setPassword('');
        setFullName('');
        setRole('member');
        setActiveTab(0);
      }
    } catch (err) {
      console.error('Auth request error:', err);
      setError('Connection refused. Is the backend running?');
    }
  };

  return (
    <Container maxWidth="xs" sx={{ mt: 8 }}>
      <Box display="flex" flexDirection="column" alignItems="center" mb={4}>
        <Box 
          display="flex" 
          justifyContent="center" 
          alignItems="center" 
          bgcolor="primary.main" 
          color="white" 
          borderRadius="50%" 
          width={56} 
          height={56} 
          mb={2}
        >
          <ListAltIcon fontSize="large" />
        </Box>
        <Typography variant="h4" component="h1" align="center" sx={{ fontFamily: 'Outfit', fontWeight: 800 }}>
          WeeklyReport
        </Typography>
        <Typography variant="body2" color="text.secondary" align="center" mt={1}>
          Submit and analyze team progress seamlessly
        </Typography>
      </Box>

      <Card sx={{ border: '1px solid #e2e8f0' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={handleTabChange} variant="fullWidth">
            <Tab label="Login" />
            <Tab label="Register" />
          </Tabs>
        </Box>

        <CardContent sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

            {activeTab === 1 && (
              <TextField
                label="Full Name"
                fullWidth
                margin="normal"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                required
              />
            )}

            <TextField
              label="Username"
              fullWidth
              margin="normal"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. alex.member"
              required
            />

            <TextField
              label="Password"
              type="password"
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {activeTab === 1 && (
              <FormControl component="fieldset" margin="normal" sx={{ mt: 2, display: 'block' }}>
                <FormLabel component="legend" sx={{ fontSize: '0.875rem' }}>Select Account Role</FormLabel>
                <RadioGroup row value={role} onChange={(e) => setRole(e.target.value)}>
                  <FormControlLabel value="member" control={<Radio size="small" />} label="Team Member" />
                  <FormControlLabel value="manager" control={<Radio size="small" />} label="Manager / Admin" />
                </RadioGroup>
              </FormControl>
            )}

            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              size="large"
              sx={{ mt: 3, py: 1.2, fontWeight: 600 }}
            >
              {activeTab === 0 ? 'Log In' : 'Sign Up'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
}
