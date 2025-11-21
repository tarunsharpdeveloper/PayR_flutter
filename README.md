# Payroll Management System - Backend

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   - Copy `.env.example` to `.env`
   - Update the database credentials in `.env`

3. **Setup Database**
   - Make sure MySQL is running
   - Execute the SQL schema file: `database/schema.sql`
   - This will create the database and tables

4. **Run the Server**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

## Default Admin Credentials

- Email: `admin@payroll.com`
- Password: `admin123`

**Note:** Change the admin password in production!

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Employee registration
- `POST /api/auth/login` - Login (Admin/Employee)
- `GET /api/auth/me` - Get current user info

### Employees (Admin only)
- `GET /api/employees` - Get all employees
- `GET /api/employees/:id` - Get employee details

### Payroll
- `POST /api/payroll` - Create/update payroll (Admin only)
- `GET /api/payroll` - Get all payrolls (Admin only)
- `GET /api/payroll/:id` - Get payroll details
- `GET /api/payroll/employee/:employee_id` - Get employee payrolls
- `DELETE /api/payroll/:id` - Delete payroll (Admin only)

## Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

