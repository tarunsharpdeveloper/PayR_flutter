# Payroll List Empty - Troubleshooting

## Issue

Payroll lists are showing empty for both admin and employee, but there is at least 1 payroll record in the database.

## Current Status

- **Payroll records in database**: 1 record
  - ID: 1
  - Employee ID: 3 (jim)
  - Month: November 2025
  - Net Salary: $49,900.00

## Possible Causes

### 1. **Employee ID Mismatch** (Most Likely)
- The payroll is for employee_id: 3
- If the logged-in employee has a different ID, they won't see their payrolls
- **Fix**: Create payroll for the correct employee_id

### 2. **Admin Dashboard Empty**
- Admin should see ALL payrolls, including employee_id: 3
- If admin dashboard is empty, check:
  - Is the user logged in as admin?
  - Check server logs for errors
  - Verify the API endpoint is being called

### 3. **Employee Dashboard Empty**
- Employee only sees their own payrolls
- If employee_id doesn't match, they won't see any
- **Fix**: Create payroll for the logged-in employee's ID

## Debugging Steps

### 1. Check Which User is Logged In

**In Flutter app:**
- Check the user ID shown in the dashboard
- This ID must match the `employee_id` in the payroll record

**In Server logs:**
When loading payrolls, you should see:
```
User X requesting payrolls for employee Y
Found N payroll records for employee Y
```

### 2. Check Server Logs

When you try to view payrolls, check the server console for:
- `Admin X requesting all payrolls`
- `Found N payroll records`
- Any error messages

### 3. Test API Directly

```bash
cd backend
node scripts/test-payroll-api.js
```

This will test the API endpoints and show what data is being returned.

### 4. Verify Employee IDs

Check which employees exist and their IDs:
```sql
SELECT id, email, name, role FROM users WHERE role = 'employee';
```

Then check which employee_id the payroll belongs to:
```sql
SELECT p.*, u.email, u.name 
FROM payroll p 
JOIN users u ON p.employee_id = u.id;
```

### 5. Create Payroll for Logged-In Employee

1. **Login as admin**
2. **Go to Employees list**
3. **Find the employee you're logged in as** (if viewing as employee)
4. **Click the "+" button to create payroll for that employee**
5. **Fill in the payroll details**
6. **Generate the payroll**

## Quick Fix

### Option 1: Create Payroll for Current Employee

1. Login as admin
2. Go to Employees
3. Find the employee you want to see payrolls for
4. Create payroll for that employee
5. Logout and login as that employee
6. Check payroll dashboard

### Option 2: Check if Payroll Exists for Your User ID

1. Login as employee
2. Note your user ID (should be shown in dashboard or logs)
3. Check database:
   ```sql
   SELECT * FROM payroll WHERE employee_id = YOUR_USER_ID;
   ```
4. If no records found, create payroll for your user ID

## Server Logs to Check

When loading payrolls, you should see:

**For Admin:**
```
Admin 11 (admin@payroll.com) requesting all payrolls
Found 1 payroll records
  1. ID: 1, Employee: jim (3), Month: November 2025
```

**For Employee:**
```
User 3 (jim@example.com, role: employee) requesting payrolls for employee 3
Found 1 payroll records for employee 3
  1. ID: 1, Month: November 2025, Net: $49900.00
```

If you see "Found 0 payroll records", it means:
- No payroll exists for that employee_id
- The employee_id doesn't match the logged-in user

## Solution

**To see payrolls:**

1. **As Admin**: You should see ALL payrolls (the one for employee_id: 3 should appear)
2. **As Employee**: You need to be logged in as user_id: 3 to see the existing payroll

**To fix:**
- Create a new payroll for the employee you're currently logged in as
- Or login as the employee whose payroll exists (employee_id: 3)

