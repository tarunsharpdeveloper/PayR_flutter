const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixUsersRole() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Fixing user roles...');

    // First, modify the ENUM to temporarily allow 'user', then update
    try {
      console.log('Modifying role column to allow updates...');
      await connection.execute(
        "ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'employee', 'user') DEFAULT 'employee'"
      );
      console.log('Column modified successfully.');
    } catch (error) {
      console.log('Note: Column modification:', error.message);
    }

    // Update all 'user' roles to 'employee'
    const [result] = await connection.execute(
      "UPDATE users SET role = 'employee' WHERE role = 'user' OR role IS NULL"
    );
    
    // Now change the ENUM back to only allow admin and employee
    try {
      console.log('Restoring role column to original ENUM...');
      await connection.execute(
        "ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'employee') NOT NULL DEFAULT 'employee'"
      );
      console.log('Column restored successfully.');
    } catch (error) {
      console.log('Warning: Could not restore column:', error.message);
    }

    console.log(`Updated ${result.affectedRows} users from 'user' role to 'employee' role.`);

    // Show current users
    const [users] = await connection.execute(
      'SELECT id, email, name, role FROM users ORDER BY id'
    );

    console.log('\nCurrent users:');
    users.forEach(user => {
      console.log(`- ID: ${user.id}, Email: ${user.email}, Name: ${user.name || '(empty)'}, Role: ${user.role}`);
    });

    console.log('\nDone! Users are now fixed.');
  } catch (error) {
    console.error('Error fixing users:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixUsersRole();

