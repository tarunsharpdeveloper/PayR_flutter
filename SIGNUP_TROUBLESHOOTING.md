# Signup Troubleshooting Guide

## Current Status

✅ **Signups ARE working!** 
- User "Krish" (ID: 12, email: krish@gmail.com) was successfully created
- Database structure is correct
- INSERT queries are executing successfully

## Possible Issues & Solutions

### 1. **"Email already registered" Error**

**Cause:** The email you're trying to signup with already exists (case-insensitive check).

**Solution:**
- Try using a different email address
- Check if you've already registered with this email
- The system checks emails case-insensitively, so "Test@Email.com" and "test@email.com" are treated as the same

### 2. **Signup Appears Successful But User Not Visible**

**Possible Causes:**
- Frontend not refreshing the user list
- User was created but you're looking at cached data
- Looking at wrong admin account's employee list

**Solutions:**
- Refresh the admin employees page
- Check the database directly
- Logout and login again as admin

### 3. **Server Errors Not Visible**

**Check Server Logs:**
- The signup route now has detailed logging
- Look for messages like:
  - `Signup attempt: [email]`
  - `User inserted successfully! Insert ID: [id]`
  - Any error messages with details

### 4. **Database Connection Issues**

**Check:**
- Server is running: `npm start`
- Database is accessible
- No connection errors in server console

## How to Verify Signup is Working

1. **Check Database Directly:**
   ```bash
   node scripts/check-database-constraints.js
   ```

2. **Test Signup with Script:**
   ```bash
   node scripts/test-signup.js
   ```

3. **Check Server Logs:**
   When you try to signup, watch the server console for:
   - `Signup attempt: [email]`
   - Success or error messages

4. **Verify User Count:**
   ```sql
   SELECT COUNT(*) FROM users;
   SELECT * FROM users ORDER BY id DESC LIMIT 5;
   ```

## Current Database State

- Total Users: 12
- Latest User: ID 12 - krish@gmail.com (created recently)
- Admin Users: 2 (admin@gmail.com and admin@payroll.com)

## If Signup Still Fails

1. **Check the exact error message** in Flutter app
2. **Check server console** for detailed error logs
3. **Try signup with a completely new email** that definitely doesn't exist
4. **Check if the email you're using has any special characters** that might cause issues

## Server Logs to Watch For

When signup is attempted, you should see:
```
Signup attempt: test@example.com, Name: Test User
User inserted successfully! Insert ID: 13
Verified user in database: ID=13, Email=test@example.com
```

If you see errors, they will show:
```
Signup error: [error message]
Error details: { message: ..., code: ..., sqlState: ..., sqlMessage: ... }
```

