const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkConstraints() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Checking database constraints and structure...\n');

    // Check table structure
    const [columns] = await connection.execute(
      `SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_KEY 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'
       ORDER BY ORDINAL_POSITION`,
      [process.env.DB_NAME || 'pay_Roll']
    );

    console.log('Users table structure:');
    columns.forEach(col => {
      console.log(`  ${col.COLUMN_NAME}:`);
      console.log(`    Type: ${col.DATA_TYPE}`);
      console.log(`    Nullable: ${col.IS_NULLABLE}`);
      console.log(`    Default: ${col.COLUMN_DEFAULT || 'None'}`);
      console.log(`    Key: ${col.COLUMN_KEY || 'None'}`);
      console.log('');
    });

    // Check for constraints
    const [constraints] = await connection.execute(
      `SELECT CONSTRAINT_NAME, CONSTRAINT_TYPE 
       FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
      [process.env.DB_NAME || 'pay_Roll']
    );

    console.log('Table constraints:');
    if (constraints.length > 0) {
      constraints.forEach(cons => {
        console.log(`  - ${cons.CONSTRAINT_NAME}: ${cons.CONSTRAINT_TYPE}`);
      });
    } else {
      console.log('  No constraints found');
    }

    // Check current user count
    const [countResult] = await connection.execute('SELECT COUNT(*) as count FROM users');
    console.log(`\nCurrent user count: ${countResult[0].count}`);

    // Show last 5 users
    console.log('\nLast 5 users (by ID):');
    const [users] = await connection.execute(
      'SELECT id, email, name, role, created_at FROM users ORDER BY id DESC LIMIT 5'
    );
    users.forEach(user => {
      console.log(`  ID: ${user.id} | Email: ${user.email} | Name: ${user.name || '(empty)'} | Role: ${user.role} | Created: ${user.created_at}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkConstraints();

