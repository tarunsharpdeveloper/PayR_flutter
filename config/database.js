const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'pay_Roll',
};

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
pool.getConnection()
  .then(connection => {
    console.log('=== Database Connection ===');
    console.log(`Connected to MySQL database: ${dbConfig.database}`);
    console.log(`Host: ${dbConfig.host}`);
    console.log(`User: ${dbConfig.user}`);
    connection.release();
  })
  .catch(err => {
    console.error('Database connection error:', err.message);
    console.error(`Trying to connect to database: ${dbConfig.database}`);
  });

module.exports = pool;

