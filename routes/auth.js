const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Employee Signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, name, phone, address } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    // Normalize email to lowercase for comparison
    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists (case-insensitive)
    const [existingUsers] = await pool.execute(
      'SELECT id, email FROM users WHERE LOWER(email) = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      const existingEmail = existingUsers[0].email;
      console.error(`Signup failed: Email already exists - ${normalizedEmail} (found as: ${existingEmail})`);
      return res.status(400).json({ 
        error: 'Email already registered',
        message: `An account with this email already exists. Please login instead.`
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new employee (store email in lowercase)
    console.log(`Signup attempt: ${normalizedEmail}, Name: ${name.trim()}`);
    
    // Check if username column exists - if so, we'll need to handle it
    // For now, try insert without username (it's nullable)
    let result;
    try {
      [result] = await pool.execute(
        'INSERT INTO users (email, password, name, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
        [normalizedEmail, hashedPassword, name.trim(), phone ? phone.trim() : null, address ? address.trim() : null, 'employee']
      );
    } catch (insertError) {
      // If error is due to username constraint, try with NULL username explicitly
      if (insertError.code === 'ER_DUP_ENTRY' && insertError.message.includes('username')) {
        console.log('Attempting insert with explicit NULL username...');
        [result] = await pool.execute(
          'INSERT INTO users (email, password, name, phone, address, role, username) VALUES (?, ?, ?, ?, ?, ?, NULL)',
          [normalizedEmail, hashedPassword, name.trim(), phone ? phone.trim() : null, address ? address.trim() : null, 'employee']
        );
      } else {
        throw insertError; // Re-throw if it's a different error
      }
    }

    console.log(`User inserted successfully! Insert ID: ${result.insertId}`);

    // Verify insertion
    const [verifyUsers] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [result.insertId]
    );

    if (verifyUsers.length === 0) {
      console.error('ERROR: User was not found after insertion!');
      throw new Error('User insertion failed - user not found in database');
    }

    console.log(`Verified user in database: ID=${verifyUsers[0].id}, Email=${verifyUsers[0].email}`);

    // Generate token (use normalized email)
    const token = jwt.sign(
      { id: result.insertId, email: normalizedEmail, role: 'employee' },
      process.env.JWT_SECRET || 'your_jwt_secret_key',
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'Employee registered successfully',
      token,
      user: {
        id: result.insertId,
        email: normalizedEmail, // Return normalized email
        name: name.trim(),
        role: 'employee'
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    res.status(500).json({ 
      error: 'Server error during signup',
      details: error.message 
    });
  }
});

// Login (Admin or Employee)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Normalize email to lowercase for comparison
    const normalizedEmail = email.trim().toLowerCase();

    // Find user (case-insensitive email search)
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE LOWER(email) = ?',
      [normalizedEmail]
    );

    if (users.length === 0) {
      console.error(`Login failed: User not found for email: ${normalizedEmail}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    // Verify password
    if (!user.password) {
      console.error(`Login failed: No password set for user: ${user.email}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Trim password before comparison to avoid whitespace issues
    const trimmedPassword = password.trim();
    const isValidPassword = await bcrypt.compare(trimmedPassword, user.password);
    if (!isValidPassword) {
      console.error(`Login failed: Password mismatch for user: ${user.email}`);
      console.error(`  Attempted password length: ${password.trim().length}`);
      console.error(`  Stored password hash: ${user.password.substring(0, 20)}...`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log(`Login successful for user: ${user.email} (role: ${user.role})`);
    console.log(`  User ID: ${user.id}`);
    console.log(`  Normalized email: ${normalizedEmail}`);

    // Generate token (use normalized email for consistency)
    const token = jwt.sign(
      { id: user.id, email: normalizedEmail, role: user.role },
      process.env.JWT_SECRET || 'your_jwt_secret_key',
      { expiresIn: '30d' }
    );

    // Return normalized email in response for consistency
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: normalizedEmail, // Return normalized email
        name: user.name || '',
        role: user.role,
        phone: user.phone || null,
        address: user.address || null
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, email, name, role, phone, address FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: users[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

