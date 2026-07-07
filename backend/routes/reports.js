const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Helper to check if a date is late (if submitted date > week_end)
function determineStatus(requestedStatus, weekEnd) {
  if (requestedStatus === 'draft') return 'draft';
  const today = new Date();
  const deadline = new Date(weekEnd);
  // Set deadline to end of Sunday (23:59:59)
  deadline.setHours(23, 59, 59, 999);
  return today > deadline ? 'late' : 'submitted';
}

// GET /api/reports/my-history - Team Member fetches their own reports
router.get('/my-history', authenticateToken, async (req, res) => {
  try {
    const [reports] = await db.query(
      `SELECT r.*, p.name as project_name 
       FROM reports r 
       JOIN projects p ON r.project_id = p.id
       WHERE r.user_id = ? 
       ORDER BY r.week_start DESC, r.created_at DESC`,
      [req.user.id]
    );

    // Parse JSON lists
    const parsedReports = reports.map(r => ({
      ...r,
      tasks_completed: JSON.parse(r.tasks_completed || '[]'),
      tasks_planned: JSON.parse(r.tasks_planned || '[]')
    }));

    res.json(parsedReports);
  } catch (err) {
    console.error('Fetch my-history error:', err);
    res.status(500).json({ error: 'Server error fetching report history.' });
  }
});

// POST /api/reports - Create/submit a report
router.post('/', authenticateToken, async (req, res) => {
  const { 
    projectId, 
    weekStart, 
    weekEnd, 
    tasksCompleted, 
    tasksPlanned, 
    blockers, 
    hoursWorked, 
    notes, 
    status 
  } = req.body;

  if (!projectId || !weekStart || !weekEnd || !tasksCompleted || !tasksPlanned) {
    return res.status(400).json({ error: 'Missing required report fields.' });
  }

  try {
    // Check if project exists
    const [projects] = await db.query('SELECT id FROM projects WHERE id = ?', [projectId]);
    if (projects.length === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    const finalStatus = determineStatus(status || 'submitted', weekEnd);
    const submittedAt = finalStatus !== 'draft' ? new Date() : null;

    const [result] = await db.query(
      `INSERT INTO reports 
       (user_id, project_id, week_start, week_end, tasks_completed, tasks_planned, blockers, hours_worked, notes, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        projectId,
        weekStart,
        weekEnd,
        JSON.stringify(tasksCompleted),
        JSON.stringify(tasksPlanned),
        blockers || '',
        hoursWorked !== undefined && hoursWorked !== '' ? parseFloat(hoursWorked) : null,
        notes || '',
        finalStatus,
        submittedAt
      ]
    );

    res.status(201).json({
      id: result.insertId,
      user_id: req.user.id,
      project_id: projectId,
      week_start: weekStart,
      week_end: weekEnd,
      tasks_completed: tasksCompleted,
      tasks_planned: tasksPlanned,
      blockers: blockers || '',
      hours_worked: hoursWorked,
      notes: notes || '',
      status: finalStatus,
      submitted_at: submittedAt
    });
  } catch (err) {
    console.error('Create report error:', err);
    res.status(500).json({ error: 'Server error saving report.' });
  }
});

// PUT /api/reports/:id - Edit an existing report
router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { 
    projectId, 
    weekStart, 
    weekEnd, 
    tasksCompleted, 
    tasksPlanned, 
    blockers, 
    hoursWorked, 
    notes, 
    status 
  } = req.body;

  try {
    // Check if report exists and belongs to the user (unless manager)
    const [reports] = await db.query('SELECT * FROM reports WHERE id = ?', [id]);
    if (reports.length === 0) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    const report = reports[0];
    if (report.user_id !== req.user.id && req.user.role !== 'manager') {
      return res.status(403).json({ error: 'Access denied. Cannot edit another user\'s report.' });
    }

    const finalStatus = determineStatus(status || report.status, weekEnd || report.week_end);
    
    // Set submitted_at if transition from draft -> submitted
    let submittedAt = report.submitted_at;
    if (report.status === 'draft' && finalStatus !== 'draft') {
      submittedAt = new Date();
    }

    await db.query(
      `UPDATE reports SET 
       project_id = ?, 
       week_start = ?, 
       week_end = ?, 
       tasks_completed = ?, 
       tasks_planned = ?, 
       blockers = ?, 
       hours_worked = ?, 
       notes = ?, 
       status = ?, 
       submitted_at = ?
       WHERE id = ?`,
      [
        projectId || report.project_id,
        weekStart || report.week_start,
        weekEnd || report.week_end,
        tasksCompleted ? JSON.stringify(tasksCompleted) : report.tasks_completed,
        tasksPlanned ? JSON.stringify(tasksPlanned) : report.tasks_planned,
        blockers !== undefined ? blockers : report.blockers,
        hoursWorked !== undefined && hoursWorked !== '' ? parseFloat(hoursWorked) : null,
        notes !== undefined ? notes : report.notes,
        finalStatus,
        submittedAt,
        id
      ]
    );

    res.json({
      message: 'Report updated successfully.',
      id: parseInt(id),
      status: finalStatus
    });
  } catch (err) {
    console.error('Update report error:', err);
    res.status(500).json({ error: 'Server error updating report.' });
  }
});

// GET /api/reports/team - Manager views all reports with filtering
router.get('/team', authenticateToken, requireRole('manager'), async (req, res) => {
  const { userId, projectId, weekStart, status } = req.query;

  let queryStr = `
    SELECT r.*, u.full_name as user_name, p.name as project_name 
    FROM reports r
    JOIN users u ON r.user_id = u.id
    JOIN projects p ON r.project_id = p.id
    WHERE 1=1
  `;
  const params = [];

  if (userId) {
    queryStr += ' AND r.user_id = ?';
    params.push(userId);
  }
  if (projectId) {
    queryStr += ' AND r.project_id = ?';
    params.push(projectId);
  }
  if (weekStart) {
    queryStr += ' AND r.week_start = ?';
    params.push(weekStart);
  }
  if (status) {
    queryStr += ' AND r.status = ?';
    params.push(status);
  }

  queryStr += ' ORDER BY r.week_start DESC, u.full_name ASC';

  try {
    const [reports] = await db.query(queryStr, params);
    
    const parsedReports = reports.map(r => ({
      ...r,
      tasks_completed: JSON.parse(r.tasks_completed || '[]'),
      tasks_planned: JSON.parse(r.tasks_planned || '[]')
    }));

    res.json(parsedReports);
  } catch (err) {
    console.error('Fetch team reports error:', err);
    res.status(500).json({ error: 'Server error fetching team reports.' });
  }
});

// GET /api/reports/metrics - Manager Dashboard summary metrics and trends
router.get('/metrics', authenticateToken, requireRole('manager'), async (req, res) => {
  const { weekStart } = req.query;

  if (!weekStart) {
    return res.status(400).json({ error: 'weekStart query parameter is required (YYYY-MM-DD).' });
  }

  try {
    // 1. Get all active members (users with role 'member')
    const [members] = await db.query("SELECT id, full_name, username FROM users WHERE role = 'member'");
    const totalMembers = members.length;

    // 2. Submissions for the selected week
    const [submissions] = await db.query(
      `SELECT r.*, u.full_name, u.id as user_id 
       FROM reports r
       JOIN users u ON r.user_id = u.id
       WHERE r.week_start = ? AND r.status != 'draft'`,
      [weekStart]
    );

    const submittedCount = submissions.length;
    const complianceRate = totalMembers > 0 ? Math.round((submittedCount / totalMembers) * 100) : 0;

    // 3. Open blockers for the selected week
    const [blockerRows] = await db.query(
      `SELECT r.id, r.blockers, u.full_name, p.name as project_name 
       FROM reports r
       JOIN users u ON r.user_id = u.id
       JOIN projects p ON r.project_id = p.id
       WHERE r.week_start = ? 
         AND r.blockers IS NOT NULL 
         AND TRIM(r.blockers) != '' 
         AND LOWER(TRIM(r.blockers)) != 'none'
         AND LOWER(TRIM(r.blockers)) != 'n/a'`,
      [weekStart]
    );
    const openBlockersCount = blockerRows.length;

    // 4. Report submission status details per team member for the week
    const userSubmissionStatus = members.map(m => {
      const userReports = submissions.filter(s => s.user_id === m.id);
      let status = 'pending';
      let submittedAt = null;

      if (userReports.length > 0) {
        // Check if any is late, or just grab the status of the first one
        const hasLate = userReports.some(r => r.status === 'late');
        status = hasLate ? 'late' : 'submitted';
        submittedAt = userReports[0].submitted_at;
      }

      return {
        userId: m.id,
        fullName: m.full_name,
        username: m.username,
        status,
        submittedAt
      };
    });

    // 5. Workload distribution: number of completed tasks and hours worked by project
    const [workloadRows] = await db.query(
      `SELECT p.name as project_name, COUNT(r.id) as reports_count, SUM(r.hours_worked) as total_hours, r.tasks_completed
       FROM reports r
       JOIN projects p ON r.project_id = p.id
       WHERE r.week_start = ? AND r.status != 'draft'
       GROUP BY p.name, r.tasks_completed`,
      [weekStart]
    );

    const workloadByProject = {};
    workloadRows.forEach(row => {
      if (!workloadByProject[row.project_name]) {
        workloadByProject[row.project_name] = {
          projectName: row.project_name,
          reportsCount: 0,
          totalHours: 0,
          tasksCount: 0
        };
      }
      const tasks = JSON.parse(row.tasks_completed || '[]');
      workloadByProject[row.project_name].reportsCount += 1;
      workloadByProject[row.project_name].totalHours += parseFloat(row.total_hours || 0);
      workloadByProject[row.project_name].tasksCount += tasks.length;
    });

    // 6. Trend of completed tasks over time (last 4 weeks)
    // Let's get tasks completed per week for the team
    const [trendRows] = await db.query(
      `SELECT r.week_start, r.tasks_completed, r.hours_worked
       FROM reports r
       WHERE r.status != 'draft'
       ORDER BY r.week_start ASC`
    );

    const trendByWeek = {};
    trendRows.forEach(row => {
      const wk = row.week_start;
      if (!trendByWeek[wk]) {
        trendByWeek[wk] = {
          weekStart: wk,
          tasksCount: 0,
          totalHours: 0
        };
      }
      const tasks = JSON.parse(row.tasks_completed || '[]');
      trendByWeek[wk].tasksCount += tasks.length;
      trendByWeek[wk].totalHours += parseFloat(row.hours_worked || 0);
    });

    // 7. Recent activity (last 5 reports submitted)
    const [recentRows] = await db.query(
      `SELECT r.submitted_at, u.full_name, p.name as project_name, r.status
       FROM reports r
       JOIN users u ON r.user_id = u.id
       JOIN projects p ON r.project_id = p.id
       WHERE r.status != 'draft' AND r.submitted_at IS NOT NULL
       ORDER BY r.submitted_at DESC
       LIMIT 5`
    );

    res.json({
      summary: {
        totalMembers,
        submittedCount,
        complianceRate,
        openBlockersCount
      },
      blockersList: blockerRows,
      submissionStatus: userSubmissionStatus,
      workload: Object.values(workloadByProject),
      trend: Object.values(trendByWeek),
      recentActivity: recentRows
    });
  } catch (err) {
    console.error('Fetch dashboard metrics error:', err);
    res.status(500).json({ error: 'Server error compiling dashboard metrics.' });
  }
});

module.exports = router;
