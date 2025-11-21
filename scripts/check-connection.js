const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkConnection() {
  let connection;
  
  try {
    // Get config values
    const config = {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    };

    console.log('=== Current Database Configuration ===');
    console.log('Host:', config.host);
    console.log('User:', config.user);
    console.log('Password:', config.password ? '***' : '(empty)');
    console.log('Database:', config.database);
    console.log('');

    // Connect to MySQL (without specifying database first)
    connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
    });

    console.log('✓ Connected to MySQL server\n');

    // List all databases
    const [databases] = await connection.execute('SHOW DATABASES');
    console.log('=== All Available Databases ===');
    databases.forEach(db => {
      const dbName = Object.values(db)[0];
      const isSelected = dbName === config.database ? ' ← CURRENT' : '';
      console.log(`  - ${dbName}${isSelected}`);
    });
    console.log('');

    // Check if the configured database exists
    const dbExists = databases.some(db => Object.values(db)[0] === config.database);
    
    if (!dbExists) {
      console.log(`⚠️  WARNING: Database "${config.database}" does NOT exist!`);
      console.log('   You need to create it first using:');
      console.log(`   CREATE DATABASE ${config.database};`);
    } else {
      console.log(`✓ Database "${config.database}" exists\n`);
      
      // Connect to the configured database
      await connection.end();
      connection = await mysql.createConnection({
        host: config.host,
        user: config.user,
        password: config.password,
        database: config.database,
      });

      // Check user count
      const [users] = await connection.execute('SELECT COUNT(*) as count FROM users');
      console.log(`=== Database: ${config.database} ===`);
      console.log(`Total users: ${users[0].count}`);
      
      // Show last 5 users
      const [recentUsers] = await connection.execute(
        'SELECT id, email, name, role, created_at FROM users ORDER BY id DESC LIMIT 5'
      );
      
      if (recentUsers.length > 0) {
        console.log('\nLast 5 users:');
        recentUsers.forEach(user => {
          console.log(`  ID: ${user.id} | Email: ${user.email} | Name: ${user.name || '(empty)'} | Role: ${user.role}`);
        });
      } else {
        console.log('\nNo users found in this database.');
      }

      // Check which database you might be looking at
      console.log('\n=== To Verify Which Database You Are Checking ===');
      console.log('Run this SQL command in your MySQL client:');
      console.log(`SELECT DATABASE();`);
      console.log('\nOr check which database the users table belongs to:');
      console.log(`SELECT TABLE_SCHEMA FROM information_schema.TABLES WHERE TABLE_NAME = 'users';`);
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

checkConnection();

