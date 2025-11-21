const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixDatabase() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Checking database structure...');

    // Check if name column exists
    const [columns] = await connection.execute(
      `SELECT COLUMN_NAME 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? 
       AND TABLE_NAME = 'users' 
       AND COLUMN_NAME = 'name'`,
      [process.env.DB_NAME || 'pay_Roll']
    );

    if (columns.length === 0) {
      console.log('Adding missing "name" column to users table...');
      // First, check if the table has a password column to place after it
      const [passwordCol] = await connection.execute(
        `SELECT COLUMN_NAME 
         FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = ? 
         AND TABLE_NAME = 'users' 
         AND COLUMN_NAME = 'password'`,
        [process.env.DB_NAME || 'pay_Roll']
      );
      
      if (passwordCol.length > 0) {
        await connection.execute(
          'ALTER TABLE users ADD COLUMN name VARCHAR(255) NOT NULL AFTER password'
        );
      } else {
        // If password doesn't exist, add after email
        await connection.execute(
          'ALTER TABLE users ADD COLUMN name VARCHAR(255) NOT NULL AFTER email'
        );
      }
      console.log('"name" column added successfully!');
    } else {
      console.log('"name" column already exists.');
    }

    // Check for other missing columns
    const [allColumns] = await connection.execute(
      `SELECT COLUMN_NAME 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? 
       AND TABLE_NAME = 'users'`,
      [process.env.DB_NAME || 'pay_Roll']
    );

    const columnNames = allColumns.map(col => col.COLUMN_NAME);

    // Check and add phone column if missing
    if (!columnNames.includes('phone')) {
      console.log('Adding missing "phone" column...');
      await connection.execute(
        'ALTER TABLE users ADD COLUMN phone VARCHAR(20) AFTER name'
      );
    }

    // Check and add address column if missing
    if (!columnNames.includes('address')) {
      console.log('Adding missing "address" column...');
      await connection.execute(
        'ALTER TABLE users ADD COLUMN address TEXT AFTER phone'
      );
    }

    // Check and add role column if missing
    if (!columnNames.includes('role')) {
      console.log('Adding missing "role" column...');
      await connection.execute(
        `ALTER TABLE users ADD COLUMN role ENUM('admin', 'employee') 
         NOT NULL DEFAULT 'employee' AFTER name`
      );
    }

    // Check and add timestamps if missing
    if (!columnNames.includes('created_at')) {
      console.log('Adding missing "created_at" column...');
      await connection.execute(
        'ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP'
      );
    }

    if (!columnNames.includes('updated_at')) {
      console.log('Adding missing "updated_at" column...');
      await connection.execute(
        'ALTER TABLE users ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
      );
    }

    // Check if username column exists and if it has a default or is nullable
    const [usernameCol] = await connection.execute(
      `SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_DEFAULT 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? 
       AND TABLE_NAME = 'users' 
       AND COLUMN_NAME = 'username'`,
      [process.env.DB_NAME || 'pay_Roll']
    );

    if (usernameCol.length > 0) {
      const username = usernameCol[0];
      // If username is NOT NULL and has no default, make it nullable or add default
      if (username.IS_NULLABLE === 'NO' && !username.COLUMN_DEFAULT) {
        console.log('Making "username" column nullable (or you can remove it if not needed)...');
        try {
          await connection.execute(
            'ALTER TABLE users MODIFY COLUMN username VARCHAR(255) NULL'
          );
          console.log('"username" column is now nullable.');
        } catch (error) {
          console.log('Note: Could not modify username column. You may need to handle it manually.');
        }
      }
    }

    console.log('Database structure updated successfully!');
    console.log('You can now run: node scripts/create-admin.js');
  } catch (error) {
    console.error('Error fixing database:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

fixDatabase();

