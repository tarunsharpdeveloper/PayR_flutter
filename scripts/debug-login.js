const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function debugLogin() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    const testCases = [
      { email: 'admin@payroll.com', password: 'admin123', name: 'Admin User' },
      { email: 'Admin@payroll.com', password: 'admin123', name: 'Admin User (capital A)' },
      { email: 'ADMIN@PAYROLL.COM', password: 'admin123', name: 'Admin User (all caps)' },
    ];

    for (const test of testCases) {
      console.log(`\n=== Testing: ${test.name} ===`);
      console.log(`Email: "${test.email}"`);
      console.log(`Password: "${test.password}"`);
      
      const normalizedEmail = test.email.trim().toLowerCase();
      console.log(`Normalized: "${normalizedEmail}"`);

      // Find user (case-insensitive)
      const [users] = await connection.execute(
        'SELECT * FROM users WHERE LOWER(email) = ?',
        [normalizedEmail]
      );

      if (users.length === 0) {
        console.log('❌ User not found');
        continue;
      }

      if (users.length > 1) {
        console.log(`⚠️  WARNING: Found ${users.length} users!`);
        users.forEach((u, i) => {
          console.log(`  User ${i + 1}: ID=${u.id}, Email="${u.email}", Role=${u.role}`);
        });
      }

      const user = users[0];
      console.log(`✓ User found: ID=${user.id}, Email="${user.email}", Role=${user.role}`);

      // Test password
      if (!user.password) {
        console.log('❌ No password set');
        continue;
      }

      const isValid = await bcrypt.compare(test.password.trim(), user.password);
      console.log(`Password check: ${isValid ? '✓ VALID' : '❌ INVALID'}`);

      if (!isValid) {
        // Try with different password variations
        const variations = [
          test.password,
          test.password.trim(),
          test.password + ' ',
          ' ' + test.password,
        ];
        
        console.log('Trying password variations...');
        for (const variant of variations) {
          const testResult = await bcrypt.compare(variant, user.password);
          if (testResult) {
            console.log(`  ✓ Found working variant: "${variant}"`);
            break;
          }
        }
      }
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

debugLogin();

