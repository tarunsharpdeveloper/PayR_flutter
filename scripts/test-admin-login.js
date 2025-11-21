const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function testAdminLogin() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    const testEmail = 'admin@payroll.com';
    const testPassword = 'admin123';

    console.log('Testing admin login...');
    console.log(`Email: ${testEmail}`);
    console.log(`Password: ${testPassword}`);

    // Find user
    const [users] = await connection.execute(
      'SELECT * FROM users WHERE email = ?',
      [testEmail]
    );

    if (users.length === 0) {
      console.log('❌ ERROR: User not found!');
      return;
    }

    const user = users[0];
    console.log('\nUser found:');
    console.log(`- ID: ${user.id}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Name: ${user.name}`);
    console.log(`- Role: ${user.role}`);
    console.log(`- Password hash: ${user.password.substring(0, 30)}...`);

    // Test password
    console.log('\nTesting password verification...');
    const isValid = await bcrypt.compare(testPassword, user.password);
    
    if (isValid) {
      console.log('✅ Password verification: SUCCESS');
      console.log('\nAdmin login should work correctly!');
    } else {
      console.log('❌ Password verification: FAILED');
      console.log('\nPassword does not match. Let\'s reset it...');
      
      // Reset password
      const newHash = await bcrypt.hash(testPassword, 10);
      await connection.execute(
        'UPDATE users SET password = ? WHERE email = ?',
        [newHash, testEmail]
      );
      console.log('✅ Admin password has been reset!');
      console.log('Try logging in again with: admin@payroll.com / admin123');
    }

    // Also check for case sensitivity issues
    console.log('\nChecking for duplicate emails (case variations)...');
    const [allUsers] = await connection.execute(
      "SELECT id, email, role FROM users WHERE LOWER(email) = ?",
      [testEmail.toLowerCase()]
    );
    
    if (allUsers.length > 1) {
      console.log(`⚠️  WARNING: Found ${allUsers.length} users with similar emails:`);
      allUsers.forEach(u => {
        console.log(`   - ${u.email} (ID: ${u.id}, Role: ${u.role})`);
      });
    }

  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testAdminLogin();

