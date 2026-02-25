# CRM System

A complete, production-ready CRM (Customer Relationship Management) system built with **Flask** (Python), MySQL, HTML5, CSS3, Bootstrap 5, and Vanilla JavaScript.

## Features

### 🔐 Authentication System
- Secure login with password hashing (bcrypt)
- Session-based authentication
- Role-based access control (Admin & Staff)
- Logout system
- Unauthorized page access prevention

### 📊 Dashboard
- Real-time statistics (Total Leads, Queries, Customers, Branches)
- 6-month history chart (Chart.js)
- Branch-wise demand analysis
- Seasonal forecast (next 3 months)
- Peak vs Low month analysis

### 📌 Queries Module
- List all queries with filters
- Editable stage dropdown
- Filter by Branch, Stage, Priority
- Search functionality
- Export to CSV
- Pagination
- View/Edit/Delete actions

### 👤 Customers Module
- View all customers
- Customer profile page with linked queries and enquiries
- Edit & update customer information
- Soft delete option

### 📥 Enquiries Module
- List all enquiries
- Filter by Type (Group Tour / Flight Tickets) and Status
- Convert enquiry to Query
- Search functionality

### 📢 Announcements Module
- Send messages to all customers
- File upload (PDF/Image)
- WhatsApp Cloud API integration ready
- Sent logs tracking

### 👥 User Management
- List all users
- Create/Edit/Delete users
- Activate/Deactivate users
- Assign branch to staff
- Role management (Admin/Staff)

### ⏰ Attendance Module
- Staff check-in/check-out
- Date & time tracking
- Admin view all attendance
- Monthly filter
- Total working hours calculation

### 📝 Leave & Permissions
- Staff submit leave requests
- Admin approve/reject
- Status tracking
- Type: Leave/Permission

### 🕒 Shift Details
- Create branch-wise shifts
- Assign shift to staff
- View shift timing

### 🏢 Office Management
- Manage branches (4 branches)
- Branch details (Name, Address, Phone)
- Branch-wise data filtering

## Technology Stack

- **Backend**: Flask (Python 3.8+)
- **Database**: MySQL
- **Frontend**: HTML5, CSS3, Bootstrap 5, Vanilla JavaScript
- **Charts**: Chart.js
- **Security**: bcrypt, Flask sessions

## Installation

### Prerequisites
- Python 3.8 or higher
- MySQL (v5.7 or higher)
- pip

### Step 1: Clone/Download the Project
```bash
cd Crm_cursor
```

### Step 2: Create Virtual Environment (recommended)
```bash
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate
```

### Step 3: Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Configure Environment
Copy `.env.example` to `.env` and update the values:
```bash
copy .env.example .env
# or on Linux/macOS: cp .env.example .env
```

Edit `.env` file:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=crm_system
FLASK_ENV=development
SECRET_KEY=your-secret-key-change-this-in-production
```

### Step 5: Create Database
1. Open MySQL command line or phpMyAdmin
2. Run the schema file:
```bash
mysql -u root -p < database/schema.sql
```

### Step 6: Insert Sample Data (Optional)
```bash
mysql -u root -p crm_system < database/dummy_data.sql
```

**Important**: Update the user passwords in `dummy_data.sql` with actual bcrypt hashes. From Python:
```python
import bcrypt
print(bcrypt.hashpw(b'admin123', bcrypt.gensalt(rounds=12)).decode())
```
Replace the password hashes in the INSERT statements for users.

### Step 7: Create Required Directories
```bash
mkdir uploads
```

### Step 8: Start the Server
```bash
python app.py
```
Or with Flask CLI:
```bash
set FLASK_APP=app.py
flask run --host=0.0.0.0 --port=5000
```

### Step 9: Access the Application
Open your browser and navigate to:
```
http://localhost:5000
```

## Default Login Credentials

After running dummy_data.sql and updating passwords:
- **Admin**: admin@crm.com / admin123
- **Staff**: rajesh@crm.com / staff123

## Project Structure

```
Crm_cursor/
├── config.py            # Flask configuration
├── app.py               # Main Flask application
├── decorators.py        # Auth decorators (require_auth, require_role)
├── requirements.txt     # Python dependencies
├── database/            # Database schema and dummy data
│   ├── schema.sql
│   └── dummy_data.sql
├── routes/              # Flask API blueprints
│   ├── auth.py
│   ├── dashboard.py
│   ├── queries.py
│   ├── customers.py
│   ├── enquiries.py
│   ├── announcements.py
│   ├── users.py
│   ├── attendance.py
│   ├── leave.py
│   ├── shifts.py
│   └── branches.py
├── utils/               # Utility functions
│   ├── security.py
│   └── db.py            # MySQL connection
├── public/              # Frontend files (HTML, CSS, JS)
│   ├── css/style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── dashboard.js
│   │   ├── queries.js
│   │   └── ...
│   ├── uploads/         # Uploaded files
│   ├── login.html
│   ├── dashboard.html
│   └── ...
├── .env.example
└── README.md
```

## Security Features

- ✅ Password hashing with bcrypt (cost factor 12)
- ✅ Prepared statements (SQL injection prevention)
- ✅ Input sanitization (XSS prevention)
- ✅ Session-based authentication
- ✅ Role-based access control
- ✅ CSRF protection ready
- ✅ File upload validation
- ✅ SQL injection prevention

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/check` - Check session

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics

### Queries
- `GET /api/queries` - Get all queries (with filters)
- `GET /api/queries/:id` - Get single query
- `POST /api/queries` - Create query
- `PUT /api/queries/:id` - Update query
- `DELETE /api/queries/:id` - Delete query
- `GET /api/queries/export/csv` - Export queries to CSV

### Customers
- `GET /api/customers` - Get all customers
- `GET /api/customers/:id` - Get customer with related data
- `POST /api/customers` - Create customer
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Delete customer

### Enquiries
- `GET /api/enquiries` - Get all enquiries
- `GET /api/enquiries/:id` - Get single enquiry
- `POST /api/enquiries` - Create enquiry
- `POST /api/enquiries/:id/convert` - Convert enquiry to query
- `PUT /api/enquiries/:id` - Update enquiry
- `DELETE /api/enquiries/:id` - Delete enquiry

### Announcements
- `GET /api/announcements` - Get all announcements
- `POST /api/announcements/send` - Send announcement (Admin only)
- `GET /api/announcements/:id/logs` - Get announcement logs

### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get single user (Admin only)
- `POST /api/users` - Create user (Admin only)
- `PUT /api/users/:id` - Update user (Admin only)
- `DELETE /api/users/:id` - Delete user (Admin only)
- `PATCH /api/users/:id/status` - Activate/Deactivate user (Admin only)

### Attendance
- `POST /api/attendance/checkin` - Check-in
- `POST /api/attendance/checkout` - Check-out
- `GET /api/attendance/my` - Get my attendance
- `GET /api/attendance` - Get all attendance (Admin only)
- `GET /api/attendance/stats` - Get attendance statistics (Admin only)

### Leave & Permissions
- `GET /api/leave/my` - Get my leave requests
- `GET /api/leave` - Get all leave requests (Admin only)
- `GET /api/leave/:id` - Get single leave request
- `POST /api/leave` - Create leave request
- `PATCH /api/leave/:id/status` - Approve/Reject leave (Admin only)
- `PUT /api/leave/:id` - Update leave request
- `DELETE /api/leave/:id` - Delete leave request

### Shifts
- `GET /api/shifts` - Get all shifts
- `GET /api/shifts/:id` - Get single shift
- `POST /api/shifts` - Create shift (Admin only)
- `PUT /api/shifts/:id` - Update shift (Admin only)
- `DELETE /api/shifts/:id` - Delete shift (Admin only)
- `POST /api/shifts/:id/assign` - Assign shift to staff (Admin only)
- `DELETE /api/shifts/:id/assign/:user_id` - Remove shift assignment (Admin only)

### Branches
- `GET /api/branches` - Get all branches
- `GET /api/branches/:id` - Get single branch
- `POST /api/branches` - Create branch (Admin only)
- `PUT /api/branches/:id` - Update branch (Admin only)
- `DELETE /api/branches/:id` - Delete branch (Admin only)

## Development

### Adding New Features
1. Create route file in `routes/` directory
2. Add route to `server.js`
3. Create HTML page in `public/` directory
4. Create JavaScript file in `public/js/` directory
5. Update sidebar menu in all HTML files

### Database Migrations
For production, consider using a migration tool like `db-migrate` or `knex.js`.

## Production Deployment

1. Set `NODE_ENV=production` in `.env`
2. Use a process manager like PM2:
   ```bash
   npm install -g pm2
   pm2 start server.js --name crm-system
   ```
3. Use a reverse proxy (Nginx) for serving static files
4. Enable HTTPS
5. Set secure session cookie settings
6. Use environment variables for sensitive data
7. Set up database backups

## Troubleshooting

### Database Connection Error
- Check MySQL is running
- Verify credentials in `.env`
- Ensure database exists

### Port Already in Use
- Change PORT in `.env`
- Or kill the process using the port

### Session Issues
- Clear browser cookies
- Check SESSION_SECRET in `.env`

## License

This project is open source and available for use.

## Support

For issues and questions, please check the code comments or create an issue.

---

**Note**: This is a production-ready CRM system with security best practices. Always update default passwords and secrets before deploying to production.
