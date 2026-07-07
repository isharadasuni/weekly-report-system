const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// GET /api/projects - All users can list projects
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [projects] = await db.query('SELECT * FROM projects ORDER BY name ASC');
    res.json(projects);
  } catch (err) {
    console.error('Fetch projects error:', err);
    res.status(500).json({ error: 'Server error fetching projects.' });
  }
});

// POST /api/projects - Manager only
router.post('/', authenticateToken, requireRole('manager'), async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM projects WHERE name = ?', [name]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Project name already exists.' });
    }

    const [result] = await db.query(
      'INSERT INTO projects (name, description) VALUES (?, ?)',
      [name, description || '']
    );

    res.status(201).json({
      id: result.insertId,
      name,
      description: description || ''
    });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Server error creating project.' });
  }
});

// PUT /api/projects/:id - Manager only
router.put('/:id', authenticateToken, requireRole('manager'), async (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  try {
    const [existing] = await db.query('SELECT id FROM projects WHERE name = ? AND id != ?', [name, id]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Another project with this name already exists.' });
    }

    const [result] = await db.query(
      'UPDATE projects SET name = ?, description = ? WHERE id = ?',
      [name, description || '', id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    res.json({ id: parseInt(id), name, description });
  } catch (err) {
    console.error('Update project error:', err);
    res.status(500).json({ error: 'Server error updating project.' });
  }
});

// DELETE /api/projects/:id - Manager only
router.delete('/:id', authenticateToken, requireRole('manager'), async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM projects WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    res.json({ message: 'Project deleted successfully.' });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Server error deleting project.' });
  }
});

module.exports = router;
