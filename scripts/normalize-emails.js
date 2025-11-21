const mysql = require('mysql2/promise');
require('dotenv').config();

async function normalizeEmails() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Normalizing all email addresses to lowercase...');

    // Get all users
    const [users] = await connection.execute(
      'SELECT id, email FROM users'
    );

    let updated = 0;
    for (const user of users) {
      const lowerEmail = user.email.toLowerCase();
      if (user.email !== lowerEmail) {
        // Check if lowercase version already exists
        const [existing] = await connection.execute(
          'SELECT id FROM users WHERE email = ?',
          [lowerEmail]
        );

        if (existing.length === 0) {
          await connection.execute(
            'UPDATE users SET email = ? WHERE id = ?',
            [lowerEmail, user.id]
          );
          console.log(`Updated: ${user.email} -> ${lowerEmail}`);
          updated++;
        } else {
          console.log(`Skipped: ${user.email} (lowercase version already exists)`);
        }
      }
    }

    console.log(`\n✅ Normalized ${updated} email addresses.`);
    
    // Show current users
    const [allUsers] = await connection.execute(
      'SELECT id, email, name, role FROM users ORDER BY id'
    );

    console.log('\nCurrent users after normalization:');
    allUsers.forEach(user => {
      console.log(`- ID: ${user.id}, Email: ${user.email}, Name: ${user.name || '(empty)'}, Role: ${user.role}`);
    });

  } catch (error) {
    console.error('Error normalizing emails:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

normalizeEmails();

