const http = require('http');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function testPayrollAPI() {
  // First, get an admin token
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'payroll_db',
    });

    // Get admin user
    const [admins] = await connection.execute(
      "SELECT id, email FROM users WHERE role = 'admin' LIMIT 1"
    );

    if (admins.length === 0) {
      console.log('No admin user found. Creating test login...');
      return;
    }

    const admin = admins[0];
    console.log('Testing with admin:', admin.email, '(ID:', admin.id, ')\n');

    // Login to get token
    const loginData = JSON.stringify({
      email: admin.email,
      password: 'admin123' // Default password - might need to change
    });

    const loginOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': loginData.length
      }
    };

    console.log('1. Testing login...');
    const loginToken = await new Promise((resolve, reject) => {
      const req = http.request(loginOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode === 200) {
            const result = JSON.parse(data);
            console.log('   ✓ Login successful');
            resolve(result.token);
          } else {
            console.log('   ✗ Login failed:', data);
            reject(new Error('Login failed'));
          }
        });
      });
      req.on('error', reject);
      req.write(loginData);
      req.end();
    });

    // Test GET all payrolls
    console.log('\n2. Testing GET /api/payroll (Admin)...');
    const payrollOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/payroll',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${loginToken}`
      }
    };

    const payrollsResponse = await new Promise((resolve, reject) => {
      const req = http.request(payrollOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, data: data });
        });
      });
      req.on('error', reject);
      req.end();
    });

    console.log('   Status:', payrollsResponse.status);
    if (payrollsResponse.status === 200) {
      const result = JSON.parse(payrollsResponse.data);
      console.log('   Response:', JSON.stringify(result, null, 2));
      if (result.payrolls && Array.isArray(result.payrolls)) {
        console.log(`   ✓ Found ${result.payrolls.length} payroll records`);
      } else {
        console.log('   ⚠️  Response format issue - payrolls array not found');
      }
    } else {
      console.log('   ✗ Error response:', payrollsResponse.data);
    }

    // Test GET employee payrolls
    console.log('\n3. Testing GET /api/payroll/employee/3...');
    const empPayrollOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/payroll/employee/3',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${loginToken}`
      }
    };

    const empPayrollsResponse = await new Promise((resolve, reject) => {
      const req = http.request(empPayrollOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, data: data });
        });
      });
      req.on('error', reject);
      req.end();
    });

    console.log('   Status:', empPayrollsResponse.status);
    if (empPayrollsResponse.status === 200) {
      const result = JSON.parse(empPayrollsResponse.data);
      console.log('   Response:', JSON.stringify(result, null, 2));
      if (result.payrolls && Array.isArray(result.payrolls)) {
        console.log(`   ✓ Found ${result.payrolls.length} payroll records for employee 3`);
      }
    } else {
      console.log('   ✗ Error response:', empPayrollsResponse.data);
    }

  } catch (error) {
    console.error('Error:', error.message);
    console.error('Make sure the server is running on port 3000');
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testPayrollAPI();

