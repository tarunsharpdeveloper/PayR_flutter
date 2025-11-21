const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function testSignup() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Testing signup process...\n');

    const testEmail = 'testsignup@example.com';
    const testPassword = 'test123';
    const testName = 'Test Signup User';

    // Normalize email
    const normalizedEmail = testEmail.trim().toLowerCase();
    console.log(`Test email: ${testEmail}`);
    console.log(`Normalized: ${normalizedEmail}\n`);

    // Check if user already exists
    console.log('1. Checking if user exists...');
    const [existingUsers] = await connection.execute(
      'SELECT id, email FROM users WHERE LOWER(email) = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      console.log(`   ✓ User already exists: ID=${existingUsers[0].id}, Email=${existingUsers[0].email}`);
      console.log('   Deleting existing test user...');
      await connection.execute('DELETE FROM users WHERE id = ?', [existingUsers[0].id]);
      console.log('   ✓ Deleted\n');
    } else {
      console.log('   ✓ User does not exist\n');
    }

    // Hash password
    console.log('2. Hashing password...');
    const hashedPassword = await bcrypt.hash(testPassword, 10);
    console.log(`   ✓ Password hashed: ${hashedPassword.substring(0, 20)}...\n`);

    // Insert user
    console.log('3. Inserting new user...');
    try {
      const [result] = await connection.execute(
        'INSERT INTO users (email, password, name, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
        [normalizedEmail, hashedPassword, testName.trim(), null, null, 'employee']
      );
      console.log(`   ✓ User inserted successfully!`);
      console.log(`   Insert ID: ${result.insertId}\n`);

      // Verify insertion
      console.log('4. Verifying insertion...');
      const [verifyUsers] = await connection.execute(
        'SELECT * FROM users WHERE id = ?',
        [result.insertId]
      );

      if (verifyUsers.length > 0) {
        const user = verifyUsers[0];
        console.log('   ✓ User found in database:');
        console.log(`     ID: ${user.id}`);
        console.log(`     Email: ${user.email}`);
        console.log(`     Name: ${user.name}`);
        console.log(`     Role: ${user.role}`);
        console.log(`     Has Password: ${user.password ? 'Yes' : 'No'}`);
        console.log('\n✅ Signup process works correctly!');
      } else {
        console.log('   ✗ User not found after insertion!');
      }

      // Clean up - delete test user
      console.log('\n5. Cleaning up test user...');
      await connection.execute('DELETE FROM users WHERE id = ?', [result.insertId]);
      console.log('   ✓ Test user deleted');
    } catch (insertError) {
      console.error('   ✗ Error inserting user:', insertError.message);
      console.error('   Full error:', insertError);
      
      // Check table structure
      console.log('\n6. Checking table structure...');
      const [columns] = await connection.execute(
        `SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
         FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
        [process.env.DB_NAME || 'pay_Roll']
      );
      console.log('   Table columns:');
      columns.forEach(col => {
        console.log(`     - ${col.COLUMN_NAME}: ${col.DATA_TYPE} (Nullable: ${col.IS_NULLABLE}, Default: ${col.COLUMN_DEFAULT || 'None'})`);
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

testSignup();

