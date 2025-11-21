# Database Configuration Fix

## Current Issue

Your application is connecting to **`payroll_db`** but you might be checking a different database (like `pay_Roll`).

## Solution

### Option 1: Use `pay_Roll` database (Recommended)

1. **Create a `.env` file** in the `backend` folder with:
   ```
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=pay_Roll
   JWT_SECRET=your_jwt_secret_key_change_this_in_production
   ```

2. **Make sure the database exists**:
   ```sql
   CREATE DATABASE IF NOT EXISTS pay_Roll;
   USE pay_Roll;
   ```

3. **Run the schema**:
   ```bash
   mysql -u root -p pay_Roll < backend/database/schema.sql
   ```

### Option 2: Use `payroll_db` database

If you want to continue using `payroll_db`:

1. **Create a `.env` file** in the `backend` folder with:
   ```
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=payroll_db
   JWT_SECRET=your_jwt_secret_key_change_this_in_production
   ```

2. **Check which database you're viewing** in your MySQL client:
   ```sql
   SELECT DATABASE();
   ```

3. **If you're looking at a different database**, switch to `payroll_db`:
   ```sql
   USE payroll_db;
   SELECT * FROM users;
   ```

## How to Verify

1. **Check which database the app is using**:
   ```bash
   cd backend
   node scripts/check-connection.js
   ```

2. **Check which database you're viewing** in your MySQL client:
   ```sql
   SELECT DATABASE();
   ```

3. **They should match!**

## Available Databases

According to your MySQL server, you have these databases:
- `payroll_db` ← Currently being used by the app (14 users)
- `pay_roll` ← Alternative
- `payroll_management_db` ← Alternative

## Current Status

- **App is connecting to**: `payroll_db`
- **Users in payroll_db**: 14 users
- **Latest users**: krup@gmail.com, lavin@gmail.com, krish@gmail.com

## Fix Steps

1. **Create `.env` file** in `backend` folder (if it doesn't exist)
2. **Set `DB_NAME=pay_Roll`** (or whichever database you want to use)
3. **Restart your server**: `npm start`
4. **Check the console** - it will show which database it's connecting to
5. **Make sure you're viewing the same database** in your MySQL client

