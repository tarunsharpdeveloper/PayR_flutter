const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkDuplicates() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Checking for duplicate emails...\n');

    // Check for duplicates (case-insensitive)
    const [dupes] = await connection.execute(
      `SELECT LOWER(email) as lower_email, COUNT(*) as count, 
       GROUP_CONCAT(id ORDER BY id) as ids,
       GROUP_CONCAT(email ORDER BY id) as emails
       FROM users 
       GROUP BY LOWER(email) 
       HAVING count > 1`
    );

    if (dupes.length > 0) {
      console.log('⚠️ DUPLICATE EMAILS FOUND:\n');
      for (const dup of dupes) {
        console.log(`Email: ${dup.lower_email}`);
        console.log(`  Count: ${dup.count}`);
        console.log(`  IDs: ${dup.ids}`);
        console.log(`  Actual emails: ${dup.emails}`);
        console.log('');
      }
      
      // Show all users with these emails
      console.log('\nDetailed user information:');
      for (const dup of dupes) {
        const [users] = await connection.execute(
          'SELECT id, email, name, role, password IS NOT NULL as has_password FROM users WHERE LOWER(email) = ?',
          [dup.lower_email]
        );
        users.forEach(user => {
          console.log(`  - ID: ${user.id}, Email: "${user.email}", Name: "${user.name || '(empty)'}", Role: ${user.role}, Has Password: ${user.has_password ? 'Yes' : 'No'}`);
        });
      }
    } else {
      console.log('✅ No duplicate emails found.');
    }

    // Show all users
    console.log('\n--- All Users ---');
    const [allUsers] = await connection.execute(
      'SELECT id, email, name, role, password IS NOT NULL as has_password FROM users ORDER BY email'
    );
    allUsers.forEach(user => {
      console.log(`ID: ${user.id} | Email: "${user.email}" | Name: "${user.name || '(empty)'}" | Role: ${user.role} | Has Password: ${user.has_password ? 'Yes' : 'No'}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkDuplicates();

