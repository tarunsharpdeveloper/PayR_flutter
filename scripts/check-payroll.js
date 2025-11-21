const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkPayroll() {
  let connection;
  
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'payroll_db',
    });

    console.log('=== Checking Payroll Data ===\n');

    // Check if payroll table exists
    const [tables] = await connection.execute(
      `SELECT TABLE_NAME 
       FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'payroll'`,
      [process.env.DB_NAME || 'payroll_db']
    );

    if (tables.length === 0) {
      console.log('❌ Payroll table does NOT exist!');
      console.log('You need to run the schema.sql file to create the table.');
      return;
    }

    console.log('✓ Payroll table exists\n');

    // Check payroll count
    const [countResult] = await connection.execute('SELECT COUNT(*) as count FROM payroll');
    const count = countResult[0].count;
    console.log(`Total payroll records: ${count}\n`);

    if (count === 0) {
      console.log('⚠️  No payroll records found in database.');
      console.log('You need to create payroll records as admin first.\n');
      
      // Show available employees
      const [employees] = await connection.execute(
        "SELECT id, email, name FROM users WHERE role = 'employee' LIMIT 5"
      );
      
      if (employees.length > 0) {
        console.log('Available employees to create payroll for:');
        employees.forEach(emp => {
          console.log(`  ID: ${emp.id} | Email: ${emp.email} | Name: ${emp.name || '(empty)'}`);
        });
      }
    } else {
      // Show payroll records
      const [payrolls] = await connection.execute(
        `SELECT p.*, u.name as employee_name, u.email as employee_email 
         FROM payroll p 
         JOIN users u ON p.employee_id = u.id 
         ORDER BY p.id DESC LIMIT 10`
      );

      console.log('Recent payroll records:');
      payrolls.forEach(p => {
        console.log(`  ID: ${p.id}`);
        console.log(`  Employee: ${p.employee_name || p.employee_email} (ID: ${p.employee_id})`);
        console.log(`  Period: ${p.month} ${p.year}`);
        console.log(`  Base Salary: $${p.base_salary}`);
        console.log(`  Allowances: $${p.allowances || 0}`);
        console.log(`  Deductions: $${p.deductions || 0}`);
        console.log(`  Net Salary: $${p.net_salary}`);
        console.log(`  Status: ${p.status}`);
        console.log('');
      });
    }

    // Check for any issues with joins
    const [orphaned] = await connection.execute(
      `SELECT COUNT(*) as count 
       FROM payroll p 
       LEFT JOIN users u ON p.employee_id = u.id 
       WHERE u.id IS NULL`
    );

    if (orphaned[0].count > 0) {
      console.log(`⚠️  Warning: ${orphaned[0].count} payroll records have invalid employee_id (employee not found)`);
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

checkPayroll();

