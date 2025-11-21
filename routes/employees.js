const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticateToken, authorizeAdmin } = require('../middleware/auth');

// Get all employees (Admin only)
router.get('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const [employees] = await pool.execute(
      `SELECT id, email, name, role, phone, address, created_at 
       FROM users 
       WHERE role = 'employee' 
       ORDER BY created_at DESC`
    );

    res.json({ employees });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new employee (Admin only)
router.post('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { email, password, name, phone, address } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    // Normalize email to lowercase
    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const [existingUsers] = await pool.execute(
      'SELECT id, email FROM users WHERE LOWER(email) = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({ 
        error: 'Email already registered',
        message: 'An account with this email already exists.'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new employee
    const [result] = await pool.execute(
      'INSERT INTO users (email, password, name, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
      [normalizedEmail, hashedPassword, name.trim(), phone ? phone.trim() : null, address ? address.trim() : null, 'employee']
    );

    // Get the created employee
    const [newEmployees] = await pool.execute(
      `SELECT id, email, name, role, phone, address, created_at 
       FROM users 
       WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      message: 'Employee created successfully',
      employee: newEmployees[0]
    });
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ error: 'Server error during employee creation' });
  }
});

// Update employee (Admin only)
router.put('/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { email, name, phone, address, password } = req.body;

    // Check if employee exists
    const [employees] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND role = ?',
      [id, 'employee']
    );

    if (employees.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Normalize email if provided
    const normalizedEmail = email ? email.trim().toLowerCase() : null;

    // Check if email is being changed and if new email already exists
    if (normalizedEmail) {
      const [existingUsers] = await pool.execute(
        'SELECT id, email FROM users WHERE LOWER(email) = ? AND id != ?',
        [normalizedEmail, id]
      );

      if (existingUsers.length > 0) {
        return res.status(400).json({ 
          error: 'Email already in use',
          message: 'Another account with this email already exists.'
        });
      }
    }

    // Build update query dynamically
    const updates = [];
    const values = [];

    if (normalizedEmail) {
      updates.push('email = ?');
      values.push(normalizedEmail);
    }
    if (name) {
      updates.push('name = ?');
      values.push(name.trim());
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      values.push(phone ? phone.trim() : null);
    }
    if (address !== undefined) {
      updates.push('address = ?');
      values.push(address ? address.trim() : null);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password = ?');
      values.push(hashedPassword);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id);

    await pool.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    // Get updated employee
    const [updatedEmployees] = await pool.execute(
      `SELECT id, email, name, role, phone, address, created_at 
       FROM users 
       WHERE id = ?`,
      [id]
    );

    res.json({
      message: 'Employee updated successfully',
      employee: updatedEmployees[0]
    });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ error: 'Server error during employee update' });
  }
});

// Delete employee (Admin only)
router.delete('/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if employee exists
    const [employees] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND role = ?',
      [id, 'employee']
    );

    if (employees.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Delete employee (cascade will handle related payroll records)
    await pool.execute('DELETE FROM users WHERE id = ?', [id]);

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ error: 'Server error during employee deletion' });
  }
});

// Get single employee details (Admin only)
router.get('/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [employees] = await pool.execute(
      `SELECT id, email, name, role, phone, address, created_at 
       FROM users 
       WHERE id = ? AND role = 'employee'`,
      [id]
    );

    if (employees.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({ employee: employees[0] });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

