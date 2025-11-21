const mysql = require('mysql2/promise');
require('dotenv').config();

async function normalizeAllEmails() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pay_Roll',
    });

    console.log('Normalizing all emails to lowercase in database...\n');

    // Get all users
    const [users] = await connection.execute(
      'SELECT id, email FROM users'
    );

    let updated = 0;
    let skipped = 0;
    let errors = 0;

    for (const user of users) {
      const lowerEmail = user.email.toLowerCase().trim();
      
      if (user.email === lowerEmail) {
        skipped++;
        continue;
      }

      try {
        // Check if lowercase version already exists
        const [existing] = await connection.execute(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [lowerEmail, user.id]
        );

        if (existing.length > 0) {
          console.log(`⚠️  Skipping ID ${user.id}: "${user.email}" -> "${lowerEmail}" (already exists as ID ${existing[0].id})`);
          skipped++;
        } else {
          // Update to lowercase
          await connection.execute(
            'UPDATE users SET email = ? WHERE id = ?',
            [lowerEmail, user.id]
          );
          console.log(`✓ Updated ID ${user.id}: "${user.email}" -> "${lowerEmail}"`);
          updated++;
        }
      } catch (error) {
        console.error(`✗ Error updating ID ${user.id}: ${error.message}`);
        errors++;
      }
    }

    console.log(`\n--- Summary ---`);
    console.log(`Updated: ${updated}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Errors: ${errors}`);

    // Show final state
    console.log('\n--- Final User List ---');
    const [allUsers] = await connection.execute(
      'SELECT id, email, name, role FROM users ORDER BY email'
    );
    allUsers.forEach(user => {
      console.log(`ID: ${user.id} | Email: "${user.email}" | Name: "${user.name || '(empty)'}" | Role: ${user.role}`);
    });

    console.log('\n✅ Email normalization complete!');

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

normalizeAllEmails();

