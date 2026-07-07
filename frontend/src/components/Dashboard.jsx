import React, { useState, useEffect, useContext } from 'react';
import { 
  Box, 
  Container, 
  Grid, 
  Typography, 
  Card, 
  CardContent, 
  TextField, 
  Button, 
  MenuItem, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper, 
  Chip, 
  Divider, 
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Alert,
  IconButton
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import AssignmentIcon from '@mui/icons-material/Assignment';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SettingsIcon from '@mui/icons-material/Settings';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ChatIcon from '@mui/icons-material/Chat';
import { AuthContext } from '../context/AuthContext.js';
import ChatAssistant from './ChatAssistant.jsx';

export default function Dashboard() {
  const { token } = useContext(AuthContext);

  // States for filter select fields
  const [selectedWeek, setSelectedWeek] = useState('');
  const [selectedMember, setSelectedMember] = useState('all');
  const [selectedProject, setSelectedProject] = useState('all');

  // API Data
  const [metrics, setMetrics] = useState(null);
  const [teamReports, setTeamReports] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  
  // UI Dialog states
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [projectsListOpen, setProjectsListOpen] = useState(false);
  
  // Project Form states
  const [editingProject, setEditingProject] = useState(null); // null = new
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');

  // Notifications
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Default past weeks helper
  const [availableWeeks, setAvailableWeeks] = useState([]);

  useEffect(() => {
    // Generate last 4 weeks of Monday start dates
    const weeks = [];
    const today = new Date();
    
    // Find current Monday
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const currentMonday = new Date(today.setDate(diff));

    for (let i = 0; i < 4; i++) {
      const wk = new Date(currentMonday);
      wk.setDate(currentMonday.getDate() - (7 * i));
      const yyyy = wk.getFullYear();
      const mm = String(wk.getMonth() + 1).padStart(2, '0');
      const dd = String(wk.getDate()).padStart(2, '0');
      weeks.push(`${yyyy}-${mm}-${dd}`);
    }
    setAvailableWeeks(weeks);
    setSelectedWeek(weeks[0]); // default to latest week
  }, []);

  const loadBaseData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const pRes = await fetch('/api/projects', { headers });
      const pData = await pRes.json();
      if (pRes.ok && Array.isArray(pData)) {
        setAllProjects(pData);
      } else {
        setError(pData.error || 'Failed to load projects.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection error. Is the backend running?');
    }
  };

  const loadDashboardData = async () => {
    if (!selectedWeek) return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      // Load metrics for the week
      const mRes = await fetch(`/api/reports/metrics?weekStart=${selectedWeek}`, { headers });
      const mData = await mRes.json();
      if (mRes.ok && mData && mData.summary) {
        setMetrics(mData);
        if (mData.submissionStatus) {
          setAllMembers(mData.submissionStatus);
        }
      } else {
        setError(mData.error || 'Failed to load weekly metrics.');
      }

      // Load all individual reports for team
      let reportUrl = `/api/reports/team?weekStart=${selectedWeek}`;
      if (selectedMember !== 'all') reportUrl += `&userId=${selectedMember}`;
      if (selectedProject !== 'all') reportUrl += `&projectId=${selectedProject}`;
      
      const rRes = await fetch(reportUrl, { headers });
      const rData = await rRes.json();
      if (rRes.ok && Array.isArray(rData)) {
        setTeamReports(rData);
      } else {
        setError(rData.error || 'Failed to load team reports.');
      }
    } catch (err) {
      console.error('Load dashboard metrics failed:', err);
      setError('Could not fetch dashboard metrics.');
    }
  };

  useEffect(() => {
    loadBaseData();
  }, [token]);

  useEffect(() => {
    loadDashboardData();
  }, [selectedWeek, selectedMember, selectedProject]);

  // Project management
  const handleOpenProjectForm = (proj = null) => {
    if (proj) {
      setEditingProject(proj);
      setProjectName(proj.name);
      setProjectDesc(proj.description || '');
    } else {
      setEditingProject(null);
      setProjectName('');
      setProjectDesc('');
    }
    setProjectDialogOpen(true);
  };

  const handleSaveProject = async () => {
    if (!projectName.trim()) return;
    
    const url = editingProject ? `/api/projects/${editingProject.id}` : '/api/projects';
    const method = editingProject ? 'PUT' : 'POST';
    
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: projectName, description: projectDesc })
      });
      const data = await response.json();
      
      if (!response.ok) {
        setError(data.error || 'Failed to save project.');
        return;
      }
      
      setSuccess(editingProject ? 'Project updated successfully.' : 'Project created successfully.');
      setProjectDialogOpen(false);
      loadBaseData();
      loadDashboardData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
      setError('Server error.');
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project? Any weekly reports linked to it will also be deleted.')) return;
    try {
      const response = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        setError('Failed to delete project.');
        return;
      }
      
      setSuccess('Project deleted.');
      loadBaseData();
      loadDashboardData();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  // Render SVG Line Chart for Completed Tasks Trend
  const renderTrendChart = () => {
    if (!metrics || !metrics.trend || metrics.trend.length === 0) return null;
    
    const data = metrics.trend;
    const padding = 40;
    const chartWidth = 500;
    const chartHeight = 200;
    
    const maxVal = Math.max(...data.map(d => d.tasksCount), 5);
    
    // Generate coordinate pairs
    const points = data.map((d, index) => {
      const x = padding + (index * (chartWidth - padding * 2)) / Math.max(data.length - 1, 1);
      const y = chartHeight - padding - (d.tasksCount * (chartHeight - padding * 2)) / maxVal;
      return { x, y, label: d.weekStart.split('T')[0], val: d.tasksCount };
    });

    const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    return (
      <svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="overflow-visible">
        {/* Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padding + ratio * (chartHeight - padding * 2);
          const gridVal = Math.round(maxVal * (1 - ratio));
          return (
            <g key={idx}>
              <line x1={padding} y1={y} x2={chartWidth - padding} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={padding - 10} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">{gridVal}</text>
            </g>
          );
        })}

        {/* X Axis Labels */}
        {points.map((p, idx) => (
          <text key={idx} x={p.x} y={chartHeight - padding + 15} textAnchor="middle" fontSize="8" fill="#64748b">
            {p.label.substring(5)} {/* MM-DD */}
          </text>
        ))}

        {/* Trend line */}
        {points.length > 0 && (
          <path d={pathData} fill="none" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {/* Highlight Circles */}
        {points.map((p, idx) => (
          <g key={idx} className="cursor-pointer group">
            <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#0ea5e9" strokeWidth="2" />
            <circle cx={p.x} cy={p.y} r="8" fill="#0ea5e9" opacity="0" className="hover:opacity-20 transition-opacity" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0369a1" className="opacity-0 group-hover:opacity-100 transition-opacity">
              {p.val}
            </text>
          </g>
        ))}
      </svg>
    );
  };

  // Render SVG Horizontal Bar Chart for workload distribution by project
  const renderWorkloadChart = () => {
    if (!metrics || !metrics.workload || metrics.workload.length === 0) {
      return (
        <Box py={4} textAlign="center">
          <Typography color="text.secondary" variant="body2">No task workloads recorded for this period.</Typography>
        </Box>
      );
    }
    
    const data = metrics.workload;
    const chartHeight = 150;
    const chartWidth = 500;
    const barHeight = 16;
    const barSpacing = 28;
    const startX = 120;
    const maxVal = Math.max(...data.map(d => d.tasksCount), 2);

    return (
      <svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="overflow-visible">
        {data.map((d, idx) => {
          const y = 15 + idx * barSpacing;
          const barWidth = ((chartWidth - startX - 40) * d.tasksCount) / maxVal;
          
          return (
            <g key={idx}>
              {/* Project Label */}
              <text x={startX - 10} y={y + 12} textAnchor="end" fontSize="10" fontWeight="500" fill="#334155">
                {d.projectName}
              </text>
              
              {/* Background track */}
              <rect x={startX} y={y} width={chartWidth - startX - 40} height={barHeight} rx="3" fill="#f1f5f9" />
              
              {/* Filled bar with gradient */}
              <rect x={startX} y={y} width={Math.max(barWidth, 4)} height={barHeight} rx="3" fill="#38bdf8" />
              
              {/* Text indicator value */}
              <text x={startX + Math.max(barWidth, 4) + 8} y={y + 12} fontSize="9" fontWeight="bold" fill="#0369a1">
                {d.tasksCount} tasks ({d.totalHours}h)
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <Container maxWidth="xl">
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" sx={{ fontFamily: 'Outfit', fontWeight: 800 }}>
            Team dashboard
          </Typography>
          <Typography color="text.secondary" variant="body2" mt={0.5}>
            Cross-team compliance, blocker tracking, and productivities overview
          </Typography>
        </Box>

        <Box display="flex" gap={2}>
          <Button 
            variant="outlined" 
            color="secondary" 
            startIcon={<SettingsIcon />}
            onClick={() => setProjectsListOpen(true)}
          >
            Manage Projects
          </Button>

          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<ChatIcon />}
            onClick={() => setChatOpen(true)}
            sx={{ fontWeight: 600 }}
          >
            AI Assistant Chat
          </Button>
        </Box>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* FILTER CONTROL BAR */}
      <Card sx={{ mb: 4, border: '1px solid #e2e8f0' }}>
        <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} sm={1} display="flex" alignItems="center" gap={1}>
              <FilterListIcon color="action" />
              <Typography variant="body2" fontWeight="600">Filters</Typography>
            </Grid>
            
            {/* Week selection */}
            <Grid item xs={12} sm={3}>
              <TextField
                select
                label="Selected Week"
                fullWidth
                size="small"
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(e.target.value)}
              >
                {availableWeeks.map(wk => (
                  <MenuItem key={wk} value={wk}>
                    Week of {wk}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Team Member selection */}
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Filter by Team Member"
                fullWidth
                size="small"
                value={selectedMember}
                onChange={(e) => setSelectedMember(e.target.value)}
              >
                <MenuItem value="all">All Members</MenuItem>
                {allMembers.map(m => (
                  <MenuItem key={m.userId} value={m.userId}>
                    {m.fullName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Project selection */}
            <Grid item xs={12} sm={4}>
              <TextField
                select
                label="Filter by Project"
                fullWidth
                size="small"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
              >
                <MenuItem value="all">All Projects</MenuItem>
                {allProjects.map(p => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* METRICS SUMMARY CARDS */}
      {metrics && (
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={4}>
            <Card sx={{ border: '1px solid #e2e8f0', borderLeft: '5px solid #0ea5e9' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" fontWeight="500">
                    Reports Submitted
                  </Typography>
                  <Typography variant="h4" color="text.primary" sx={{ mt: 0.5, fontWeight: 700 }}>
                    {metrics.summary.submittedCount} / {metrics.summary.totalMembers}
                  </Typography>
                </Box>
                <AssignmentIcon color="primary" sx={{ fontSize: 35, opacity: 0.8 }} />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Card sx={{ border: '1px solid #e2e8f0', borderLeft: '5px solid #10b981' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" fontWeight="500">
                    Compliance Rate
                  </Typography>
                  <Typography variant="h4" color="text.primary" sx={{ mt: 0.5, fontWeight: 700 }}>
                    {metrics.summary.complianceRate}%
                  </Typography>
                </Box>
                <CheckCircleOutlineIcon color="success" sx={{ fontSize: 35, opacity: 0.8 }} />
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Card sx={{ border: '1px solid #e2e8f0', borderLeft: '5px solid #ef4444' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" fontWeight="500">
                    Open Blockers
                  </Typography>
                  <Typography variant="h4" color="text.primary" sx={{ mt: 0.5, fontWeight: 700 }}>
                    {metrics.summary.openBlockersCount}
                  </Typography>
                </Box>
                <WarningAmberIcon color="error" sx={{ fontSize: 35, opacity: 0.8 }} />
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* VISUAL CHARTS PANEL */}
      <Grid container spacing={4} mb={4}>
        {/* Tasks completed trend chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #e2e8f0', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                Tasks Completed Trend (Past 4 Weeks)
              </Typography>
              <Box display="flex" justifyContent="center" alignItems="center">
                {renderTrendChart()}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Workload distribution chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #e2e8f0', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                Tasks & Hours Distribution by Project
              </Typography>
              {renderWorkloadChart()}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* TEAM REPORTS TABLE & SUBMISSION COMPLIANCE DETAILED */}
      <Grid container spacing={4} mb={4}>
        
        {/* Submission Compliance details list */}
        <Grid item xs={12} md={4}>
          <Card sx={{ border: '1px solid #e2e8f0', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                Submission Compliance Details
              </Typography>
              {metrics && metrics.submissionStatus ? (
                <List dense>
                  {metrics.submissionStatus.map(status => {
                    const isLate = status.status === 'late';
                    const isPending = status.status === 'pending';
                    return (
                      <ListItem key={status.userId} sx={{ borderBottom: '1px solid #f1f5f9', py: 1 }}>
                        <ListItemText 
                          primary={status.fullName}
                          secondary={status.username}
                        />
                        <Chip 
                          label={isPending ? 'Pending' : isLate ? 'Submitted Late' : 'Submitted'}
                          color={isPending ? 'warning' : isLate ? 'error' : 'success'}
                          size="small"
                          sx={{ height: 22, fontSize: '0.65rem', fontWeight: 600 }}
                        />
                      </ListItem>
                    );
                  })}
                </List>
              ) : (
                <Typography color="text.secondary" variant="body2">No compliance metrics loaded.</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Detailed Submitted Reports Feed */}
        <Grid item xs={12} md={8}>
          <Card sx={{ border: '1px solid #e2e8f0', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                Submitted Weekly Reports
              </Typography>

              {teamReports.length === 0 ? (
                <Box py={6} textAlign="center">
                  <Typography color="text.secondary" variant="body2">
                    No submitted reports match the selected filters.
                  </Typography>
                </Box>
              ) : (
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0' }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: 'slate.100' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 'bold' }}>Team Member</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Project</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Tasks Completed</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Blockers</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Hours</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {teamReports.map((rep) => (
                        <TableRow key={rep.id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{rep.user_name}</TableCell>
                          <TableCell>
                            <Chip label={rep.project_name} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
                          </TableCell>
                          <TableCell sx={{ maxWidth: 220 }}>
                            <Box display="flex" flexDirection="column" gap={0.5}>
                              {rep.tasks_completed.map((t, i) => (
                                <Typography key={i} variant="body2" sx={{ fontSize: '0.75rem', lineBreak: 'anywhere' }}>
                                  • {t}
                                </Typography>
                              ))}
                            </Box>
                          </TableCell>
                          <TableCell sx={{ color: rep.blockers && rep.blockers !== 'None' ? 'error.main' : 'text.primary', fontStyle: 'italic', fontSize: '0.75rem' }}>
                            {rep.blockers || 'None'}
                          </TableCell>
                          <TableCell>{rep.hours_worked !== null ? `${rep.hours_worked}h` : 'N/A'}</TableCell>
                          <TableCell>
                            <Chip 
                              label={rep.status === 'late' ? 'Late' : 'On-Time'} 
                              color={rep.status === 'late' ? 'error' : 'success'} 
                              size="small" 
                              sx={{ height: 18, fontSize: '0.6rem', fontWeight: 600 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

      </Grid>

      {/* PROJECTS MANAGEMENT POPUP DIALOG */}
      <Dialog open={projectsListOpen} onClose={() => setProjectsListOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Projects & Categories
          <Button startIcon={<AddIcon />} variant="contained" size="small" onClick={() => handleOpenProjectForm()}>
            Add Project
          </Button>
        </DialogTitle>
        <DialogContent dividers>
          {allProjects.length === 0 ? (
            <Typography variant="body2" color="text.secondary" align="center" py={3}>No projects configured yet.</Typography>
          ) : (
            <List>
              {allProjects.map((proj) => (
                <ListItem 
                  key={proj.id} 
                  sx={{ borderBottom: '1px solid #f1f5f9', py: 1.5 }}
                  secondaryAction={
                    <Box display="flex" gap={1}>
                      <IconButton size="small" color="primary" onClick={() => handleOpenProjectForm(proj)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDeleteProject(proj.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  }
                >
                  <ListItemText 
                    primary={proj.name} 
                    primaryTypographyProps={{ fontWeight: 600 }} 
                    secondary={proj.description} 
                  />
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProjectsListOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ADD/EDIT PROJECT DIALOG */}
      <Dialog open={projectDialogOpen} onClose={() => setProjectDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingProject ? 'Edit Project' : 'Create New Project'}
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={3} pt={1}>
            <TextField
              label="Project Name"
              fullWidth
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Client B"
              required
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              placeholder="Describe the project scope..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProjectDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveProject}>Save Project</Button>
        </DialogActions>
      </Dialog>

      {/* AI CHAT WIDGET POPUP DIALOG */}
      {chatOpen && (
        <Dialog open={chatOpen} onClose={() => setChatOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ fontWeight: 700, bgcolor: 'secondary.main', color: 'white' }}>
            AI Chat Assistant (Manager Mode)
          </DialogTitle>
          <DialogContent sx={{ p: 0 }}>
            <ChatAssistant />
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setChatOpen(false)}>Close Chat</Button>
          </DialogActions>
        </Dialog>
      )}

    </Container>
  );
}
