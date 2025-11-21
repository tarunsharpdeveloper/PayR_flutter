const http = require('http');

async function testAPI() {
  const testData = {
    login: {
      email: 'admin@payroll.com',
      password: 'admin123'
    },
    signup: {
      email: 'test@example.com',
      password: 'test123',
      name: 'Test User'
    }
  };

  console.log('Testing API endpoints...\n');

  // Test Login
  console.log('1. Testing LOGIN endpoint...');
  console.log(`   Email: ${testData.login.email}`);
  console.log(`   Password: ${testData.login.password}\n`);

  const loginData = JSON.stringify(testData.login);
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

  const loginReq = http.request(loginOptions, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log(`   Status: ${res.statusCode}`);
      try {
        const response = JSON.parse(data);
        if (res.statusCode === 200) {
          console.log('   ✅ LOGIN SUCCESS!');
          console.log(`   User: ${response.user?.name} (${response.user?.email})`);
          console.log(`   Role: ${response.user?.role}`);
        } else {
          console.log('   ❌ LOGIN FAILED');
          console.log(`   Error: ${response.error || data}`);
        }
      } catch (e) {
        console.log(`   Response: ${data}`);
      }
      
      // Test Signup
      console.log('\n2. Testing SIGNUP endpoint...');
      console.log(`   Email: ${testData.signup.email}`);
      console.log(`   Name: ${testData.signup.name}\n`);

      const signupData = JSON.stringify(testData.signup);
      const signupOptions = {
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/signup',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': signupData.length
        }
      };

      const signupReq = http.request(signupOptions, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          console.log(`   Status: ${res.statusCode}`);
          try {
            const response = JSON.parse(data);
            if (res.statusCode === 201) {
              console.log('   ✅ SIGNUP SUCCESS!');
              console.log(`   User: ${response.user?.name} (${response.user?.email})`);
            } else {
              console.log('   ❌ SIGNUP FAILED');
              console.log(`   Error: ${response.error || data}`);
            }
          } catch (e) {
            console.log(`   Response: ${data}`);
          }
          console.log('\n✅ API test complete!');
        });
      });

      signupReq.on('error', (error) => {
        console.error(`   ❌ Signup request error: ${error.message}`);
        console.error('   Make sure the server is running on port 3000');
      });

      signupReq.write(signupData);
      signupReq.end();
    });
  });

  loginReq.on('error', (error) => {
    console.error(`   ❌ Login request error: ${error.message}`);
    console.error('   Make sure the server is running on port 3000');
    console.error('   Start server with: npm start');
  });

  loginReq.write(loginData);
  loginReq.end();
}

testAPI();

