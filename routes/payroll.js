const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken, authorizeAdmin } = require('../middleware/auth');

// Get all payrolls (Admin only) - Must be before parameterized routes
router.get('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    console.log(`Admin ${req.user.id} (${req.user.email}) requesting all payrolls`);
    
    // Get payrolls - handle month as string (e.g., "November", "December")
    const [payrolls] = await pool.execute(
      `SELECT p.*, u.name as employee_name, u.email as employee_email
       FROM payroll p
       JOIN users u ON p.employee_id = u.id
       ORDER BY p.year DESC, 
                FIELD(p.month, 'January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December') DESC, 
                u.name ASC`
    );

    console.log(`Found ${payrolls.length} payroll records`);
    if (payrolls.length > 0) {
      payrolls.forEach((p, index) => {
        console.log(`  ${index + 1}. ID: ${p.id}, Employee: ${p.employee_name} (${p.employee_id}), Month: ${p.month} ${p.year}`);
      });
      // Log first payroll object structure for debugging
      console.log('First payroll object:', JSON.stringify(payrolls[0], null, 2));
    } else {
      console.log('WARNING: No payroll records found in database!');
    }

    res.json({ payrolls });
  } catch (error) {
    console.error('Get all payrolls error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all payrolls for an employee (Admin can view all, Employee can view their own)
router.get('/employee/:employee_id', authenticateToken, async (req, res) => {
  try {
    const { employee_id } = req.params;
    const userId = parseInt(employee_id);

    console.log(`User ${req.user.id} (${req.user.email}, role: ${req.user.role}) requesting payrolls for employee ${userId}`);

    // Check if user has permission
    if (req.user.role !== 'admin' && req.user.id !== userId) {
      console.error(`Access denied: User ${req.user.id} cannot access employee ${userId} payrolls`);
      return res.status(403).json({ error: 'Access denied' });
    }

    const [payrolls] = await pool.execute(
      `SELECT p.*, u.name as employee_name, u.email as employee_email
       FROM payroll p
       JOIN users u ON p.employee_id = u.id
       WHERE p.employee_id = ?
       ORDER BY p.year DESC, p.month DESC`,
      [userId]
    );

    console.log(`Found ${payrolls.length} payroll records for employee ${userId}`);
    if (payrolls.length > 0) {
      payrolls.forEach((p, index) => {
        console.log(`  ${index + 1}. ID: ${p.id}, Month: ${p.month} ${p.year}, Net: $${p.net_salary}`);
      });
    } else {
      console.log(`No payroll records found for employee ${userId}`);
    }

    res.json({ payrolls });
  } catch (error) {
    console.error('Get payrolls error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single payroll details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [payrolls] = await pool.execute(
      `SELECT p.*, u.name as employee_name, u.email as employee_email
       FROM payroll p
       JOIN users u ON p.employee_id = u.id
       WHERE p.id = ?`,
      [id]
    );

    if (payrolls.length === 0) {
      return res.status(404).json({ error: 'Payroll not found' });
    }

    const payroll = payrolls[0];

    // Check if user has permission
    if (req.user.role !== 'admin' && req.user.id !== payroll.employee_id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ payroll });
  } catch (error) {
    console.error('Get payroll error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create or update payroll (Admin only)
router.post('/', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { employee_id, month, year, base_salary, allowances, deductions } = req.body;

    if (!employee_id || !month || !year || base_salary === undefined) {
      return res.status(400).json({ 
        error: 'Employee ID, month, year, and base salary are required' 
      });
    }

    const net_salary = parseFloat(base_salary) + parseFloat(allowances || 0) - parseFloat(deductions || 0);

    // Check if payroll already exists
    const [existing] = await pool.execute(
      'SELECT id FROM payroll WHERE employee_id = ? AND month = ? AND year = ?',
      [employee_id, month, year]
    );

    let result;
    if (existing.length > 0) {
      // Update existing payroll
      [result] = await pool.execute(
        `UPDATE payroll 
         SET base_salary = ?, allowances = ?, deductions = ?, net_salary = ?, status = 'generated'
         WHERE id = ?`,
        [base_salary, allowances || 0, deductions || 0, net_salary, existing[0].id]
      );
      result.insertId = existing[0].id;
    } else {
      // Create new payroll
      [result] = await pool.execute(
        `INSERT INTO payroll (employee_id, month, year, base_salary, allowances, deductions, net_salary, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'generated', ?)`,
        [employee_id, month, year, base_salary, allowances || 0, deductions || 0, net_salary, req.user.id]
      );
    }

    // Create payslip entry
    await pool.execute(
      'INSERT INTO payslips (payroll_id, employee_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE payroll_id = payroll_id',
      [result.insertId, employee_id]
    );

    res.status(201).json({ 
      message: 'Payroll generated successfully',
      payroll_id: result.insertId 
    });
  } catch (error) {
    console.error('Create payroll error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete payroll (Admin only)
router.delete('/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.execute('DELETE FROM payroll WHERE id = ?', [id]);

    res.json({ message: 'Payroll deleted successfully' });
  } catch (error) {
    console.error('Delete payroll error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

