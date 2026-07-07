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
  Divider, 
  List, 
  ListItem, 
  ListItemText, 
  IconButton, 
  Alert,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DateRangeIcon from '@mui/icons-material/DateRange';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { AuthContext } from '../context/AuthContext.js';

export default function ReportForm() {
  const { token } = useContext(AuthContext);

  // Form State
  const [reportId, setReportId] = useState(null); // null means new report
  const [projectId, setProjectId] = useState('');
  const [weekStart, setWeekStart] = useState('');
  const [weekEnd, setWeekEnd] = useState('');
  const [tasksCompleted, setTasksCompleted] = useState(['']);
  const [tasksPlanned, setTasksPlanned] = useState(['']);
  const [blockers, setBlockers] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [notes, setNotes] = useState('');
  const [isDraft, setIsDraft] = useState(false);

  // UI state
  const [projects, setProjects] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch projects and history
  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const pRes = await fetch('/api/projects', { headers });
      const pData = await pRes.json();
      if (pRes.ok && Array.isArray(pData)) {
        setProjects(pData);
      } else {
        setError(pData.error || 'Failed to fetch projects.');
      }

      const hRes = await fetch('/api/reports/my-history', { headers });
      const hData = await hRes.json();
      if (hRes.ok && Array.isArray(hData)) {
        setHistory(hData);
      } else {
        setError(hData.error || 'Failed to fetch report history.');
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Connection refused. Is the backend running?');
    }
  };

  useEffect(() => {
    fetchData();
    // Default week start to current Monday
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(today.setDate(diff));
    
    const yyyy = monday.getFullYear();
    const mm = String(monday.getMonth() + 1).padStart(2, '0');
    const dd = String(monday.getDate()).padStart(2, '0');
    setWeekStart(`${yyyy}-${mm}-${dd}`);
  }, [token]);

  // When weekStart changes, automatically set weekEnd to Sunday (weekStart + 6 days)
  useEffect(() => {
    if (!weekStart) return;
    const start = new Date(weekStart);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    
    const yyyy = end.getFullYear();
    const mm = String(end.getMonth() + 1).padStart(2, '0');
    const dd = String(end.getDate()).padStart(2, '0');
    setWeekEnd(`${yyyy}-${mm}-${dd}`);
  }, [weekStart]);

  const handleAddTaskCompleted = () => setTasksCompleted([...tasksCompleted, '']);
  const handleRemoveTaskCompleted = (index) => {
    const list = [...tasksCompleted];
    list.splice(index, 1);
    setTasksCompleted(list.length > 0 ? list : ['']);
  };
  const handleTaskCompletedChange = (index, value) => {
    const list = [...tasksCompleted];
    list[index] = value;
    setTasksCompleted(list);
  };

  const handleAddTaskPlanned = () => setTasksPlanned([...tasksPlanned, '']);
  const handleRemoveTaskPlanned = (index) => {
    const list = [...tasksPlanned];
    list.splice(index, 1);
    setTasksPlanned(list.length > 0 ? list : ['']);
  };
  const handleTaskPlannedChange = (index, value) => {
    const list = [...tasksPlanned];
    list[index] = value;
    setTasksPlanned(list);
  };

  const resetForm = () => {
    setReportId(null);
    setProjectId('');
    // Reset date to current Monday
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    setWeekStart(`${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`);
    setTasksCompleted(['']);
    setTasksPlanned(['']);
    setBlockers('');
    setHoursWorked('');
    setNotes('');
    setIsDraft(false);
    setError('');
  };

  const handleLoadReportForEdit = (rep) => {
    setReportId(rep.id);
    setProjectId(rep.project_id);
    
    // Convert DB date YYYY-MM-DDTHH:MM:SS.SSSZ to YYYY-MM-DD
    const formatDate = (dateStr) => dateStr.split('T')[0];
    setWeekStart(formatDate(rep.week_start));
    setWeekEnd(formatDate(rep.week_end));
    
    setTasksCompleted(rep.tasks_completed.length > 0 ? rep.tasks_completed : ['']);
    setTasksPlanned(rep.tasks_planned.length > 0 ? rep.tasks_planned : ['']);
    setBlockers(rep.blockers);
    setHoursWorked(rep.hours_worked !== null ? rep.hours_worked : '');
    setNotes(rep.notes);
    setIsDraft(rep.status === 'draft');
    
    // Scroll to form top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setSuccess('Report loaded into editor.');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleSubmit = async (submitType) => {
    setError('');
    setSuccess('');

    // Validations
    if (!projectId) {
      setError('Please select a project.');
      return;
    }
    const cleanCompleted = tasksCompleted.filter(t => t.trim() !== '');
    const cleanPlanned = tasksPlanned.filter(t => t.trim() !== '');

    if (submitType === 'submitted' && cleanCompleted.length === 0) {
      setError('Please fill in at least one completed task before submitting.');
      return;
    }

    const payload = {
      projectId,
      weekStart,
      weekEnd,
      tasksCompleted: cleanCompleted.length > 0 ? cleanCompleted : ['Draft Entry'],
      tasksPlanned: cleanPlanned.length > 0 ? cleanPlanned : ['Draft Entry'],
      blockers,
      hoursWorked,
      notes,
      status: submitType // 'draft' or 'submitted'
    };

    try {
      const url = reportId ? `/api/reports/${reportId}` : '/api/reports';
      const method = reportId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to submit report.');
        return;
      }

      setSuccess(submitType === 'draft' ? 'Draft saved successfully!' : 'Weekly report submitted successfully!');
      resetForm();
      fetchData(); // reload history
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      console.error(err);
      setError('Server connection error.');
    }
  };

  return (
    <Container maxWidth="lg">
      <Grid container spacing={4}>
        
        {/* Left Side: Report Form */}
        <Grid item xs={12} md={7}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700 }}>
              {reportId ? 'Edit Weekly Report' : 'New Weekly Report'}
            </Typography>
            {reportId && (
              <Button variant="text" size="small" onClick={resetForm}>
                Cancel Edit (Create New)
              </Button>
            )}
          </Box>

          <Card sx={{ border: '1px solid #e2e8f0', mb: 4 }}>
            <CardContent sx={{ p: 4 }}>
              {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
              {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

              <Grid container spacing={3}>
                
                {/* Dates Selection */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Week Start Date (Monday)"
                    type="date"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={weekStart}
                    onChange={(e) => setWeekStart(e.target.value)}
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Week End Date (Sunday)"
                    type="date"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={weekEnd}
                    disabled // Auto calculated
                    helperText="Calculated automatically (Mon-Sun)"
                  />
                </Grid>

                {/* Project Tag */}
                <Grid item xs={12} sm={8}>
                  <TextField
                    select
                    label="Project / Work Category"
                    fullWidth
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    required
                  >
                    {projects.map((proj) => (
                      <MenuItem key={proj.id} value={proj.id}>
                        {proj.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                {/* Hours Worked */}
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="Hours Worked (Optional)"
                    type="number"
                    fullWidth
                    value={hoursWorked}
                    onChange={(e) => setHoursWorked(e.target.value)}
                    placeholder="e.g. 35"
                    inputProps={{ min: 0, step: 0.5 }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }} />
                </Grid>

                {/* Tasks Completed (Dynamic List) */}
                <Grid item xs={12}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      Tasks Completed *
                    </Typography>
                    <Button 
                      size="small" 
                      startIcon={<AddIcon />} 
                      onClick={handleAddTaskCompleted}
                    >
                      Add Line
                    </Button>
                  </Box>
                  {tasksCompleted.map((task, idx) => (
                    <Box key={idx} display="flex" alignItems="center" gap={1} mb={1.5}>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder={`Describe task completed ${idx + 1}`}
                        value={task}
                        onChange={(e) => handleTaskCompletedChange(idx, e.target.value)}
                        required={idx === 0}
                      />
                      <IconButton 
                        size="small" 
                        color="error" 
                        onClick={() => handleRemoveTaskCompleted(idx)}
                        disabled={tasksCompleted.length === 1}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Grid>

                {/* Tasks Planned (Dynamic List) */}
                <Grid item xs={12}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      Tasks Planned for Next Week
                    </Typography>
                    <Button 
                      size="small" 
                      startIcon={<AddIcon />} 
                      onClick={handleAddTaskPlanned}
                    >
                      Add Line
                    </Button>
                  </Box>
                  {tasksPlanned.map((task, idx) => (
                    <Box key={idx} display="flex" alignItems="center" gap={1} mb={1.5}>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder={`Describe planned task ${idx + 1}`}
                        value={task}
                        onChange={(e) => handleTaskPlannedChange(idx, e.target.value)}
                      />
                      <IconButton 
                        size="small" 
                        color="error" 
                        onClick={() => handleRemoveTaskPlanned(idx)}
                        disabled={tasksPlanned.length === 1}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }} />
                </Grid>

                {/* Blockers */}
                <Grid item xs={12}>
                  <TextField
                    label="Blockers / Challenges"
                    fullWidth
                    multiline
                    rows={2}
                    value={blockers}
                    onChange={(e) => setBlockers(e.target.value)}
                    placeholder="Describe any hurdles. Type 'None' if clear."
                  />
                </Grid>

                {/* Notes */}
                <Grid item xs={12}>
                  <TextField
                    label="Optional Notes / Links"
                    fullWidth
                    multiline
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Links to PRs, Figma boards, or generic explanations"
                  />
                </Grid>

                {/* Action Buttons */}
                <Grid item xs={12} display="flex" gap={2} justifyContent="flex-end" mt={2}>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<SaveIcon />}
                    onClick={() => handleSubmit('draft')}
                  >
                    Save Draft
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<CheckCircleIcon />}
                    onClick={() => handleSubmit('submitted')}
                  >
                    Submit Report
                  </Button>
                </Grid>

              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Right Side: Report History */}
        <Grid item xs={12} md={5}>
          <Typography variant="h5" sx={{ fontFamily: 'Outfit', fontWeight: 700, mb: 3 }}>
            My Submission History
          </Typography>

          {history.length === 0 ? (
            <Card sx={{ border: '1px dashed #cbd5e1', bgcolor: 'transparent' }}>
              <CardContent sx={{ py: 6, textAlign: 'center' }}>
                <HourglassEmptyIcon color="action" sx={{ fontSize: 40, mb: 1 }} />
                <Typography color="text.secondary" variant="body2">
                  No weekly reports submitted yet. Create one on the left panel!
                </Typography>
              </CardContent>
            </Card>
          ) : (
            <Box display="flex" flexDirection="column" gap={2}>
              {history.map((rep) => {
                const isRepDraft = rep.status === 'draft';
                const isRepLate = rep.status === 'late';

                return (
                  <Accordion key={rep.id} sx={{ border: '1px solid #e2e8f0', boxShadow: 'none', '&:before': { display: 'none' } }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Box display="flex" width="100%" justifyContent="space-between" alignItems="center" pr={2}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <DateRangeIcon fontSize="small" color="action" />
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {rep.week_start.split('T')[0]} to {rep.week_end.split('T')[0]}
                          </Typography>
                        </Box>
                        <Box display="flex" gap={1}>
                          <Chip 
                            label={rep.project_name} 
                            size="small" 
                            variant="outlined" 
                            sx={{ height: 20, fontSize: '0.65rem' }} 
                          />
                          <Chip 
                            label={isRepDraft ? 'Draft' : isRepLate ? 'Submitted Late' : 'Submitted'} 
                            color={isRepDraft ? 'warning' : isRepLate ? 'error' : 'success'} 
                            size="small" 
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600 }} 
                          />
                        </Box>
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails sx={{ pt: 0, px: 3, pb: 3 }}>
                      <Divider sx={{ mb: 2 }} />
                      
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                        TASKS COMPLETED:
                      </Typography>
                      <List dense sx={{ p: 0, mb: 2 }}>
                        {rep.tasks_completed.map((t, idx) => (
                          <ListItem key={idx} sx={{ p: 0, pl: 1 }}>
                            <ListItemText primary={`• ${t}`} primaryTypographyProps={{ variant: 'body2' }} />
                          </ListItem>
                        ))}
                      </List>

                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                        PLANNED NEXT WEEK:
                      </Typography>
                      <List dense sx={{ p: 0, mb: 2 }}>
                        {rep.tasks_planned.map((t, idx) => (
                          <ListItem key={idx} sx={{ p: 0, pl: 1 }}>
                            <ListItemText primary={`• ${t}`} primaryTypographyProps={{ variant: 'body2' }} />
                          </ListItem>
                        ))}
                      </List>

                      {rep.blockers && (
                        <Box mb={2}>
                          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }}>
                            BLOCKERS:
                          </Typography>
                          <Typography variant="body2" color="error.main" sx={{ fontStyle: 'italic' }}>
                            {rep.blockers}
                          </Typography>
                        </Box>
                      )}

                      {rep.hours_worked !== null && (
                        <Typography variant="body2" sx={{ mb: 1, fontSize: '0.8rem' }}>
                          <strong>Hours worked:</strong> {rep.hours_worked} hrs
                        </Typography>
                      )}

                      {rep.notes && (
                        <Box mb={2}>
                          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }}>
                            NOTES:
                          </Typography>
                          <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                            {rep.notes}
                          </Typography>
                        </Box>
                      )}

                      <Box display="flex" justifyContent="flex-end" mt={2}>
                        <Button 
                          variant="outlined" 
                          size="small" 
                          startIcon={<EditIcon />}
                          onClick={() => handleLoadReportForEdit(rep)}
                        >
                          Edit Report
                        </Button>
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                );
              })}
            </Box>
          )}
        </Grid>
      </Grid>
    </Container>
  );
}
