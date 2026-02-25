# CRM System - Complete File List

## Total Files: 45

### Root Files (6)
1. `app.py` - Main Flask application
2. `config.py` - Configuration settings
3. `decorators.py` - Authentication decorators
4. `requirements.txt` - Python dependencies
5. `.env.example` - Environment variables template
6. `README.md` - Project documentation

### Backend Routes (12 Python files)
7. `routes/__init__.py` - Routes package init
8. `routes/auth.py` - Authentication endpoints
9. `routes/dashboard.py` - Dashboard statistics
10. `routes/queries.py` - Queries CRUD
11. `routes/customers.py` - Customers CRUD
12. `routes/enquiries.py` - Enquiries CRUD
13. `routes/announcements.py` - Announcements management
14. `routes/users.py` - User management
15. `routes/attendance.py` - Attendance tracking
16. `routes/leave.py` - Leave requests
17. `routes/shifts.py` - Shift management
18. `routes/branches.py` - Branch management

### Utilities (3 Python files)
19. `utils/__init__.py` - Utils package init
20. `utils/db.py` - Database connection
21. `utils/security.py` - Security functions

### Database (2 SQL files)
22. `database/schema.sql` - Database schema
23. `database/dummy_data.sql` - Sample data

### Frontend HTML (9 files)
24. `public/login.html` - Login page
25. `public/dashboard.html` - Dashboard page
26. `public/queries.html` - Queries page
27. `public/customers.html` - Customers page
28. `public/enquiries.html` - Enquiries page
29. `public/announcements.html` - Announcements page
30. `public/users.html` - User management page
31. `public/attendance.html` - Attendance page
32. `public/leave.html` - Leave requests page
33. `public/shifts.html` - Shifts page
34. `public/branches.html` - Branches page

### Frontend JavaScript (9 files)
35. `public/js/app.js` - Main app utilities
36. `public/js/dashboard.js` - Dashboard logic
37. `public/js/queries.js` - Queries logic
38. `public/js/customers.js` - Customers logic
39. `public/js/enquiries.js` - Enquiries logic
40. `public/js/announcements.js` - Announcements logic
41. `public/js/users.js` - User management logic
42. `public/js/attendance.js` - Attendance logic
43. `public/js/leave.js` - Leave requests logic
44. `public/js/shifts.js` - Shifts logic
45. `public/js/branches.js` - Branches logic

### Frontend CSS (1 file)
46. `public/css/style.css` - Main stylesheet

## Folder Structure

```
Crm_cursor/
├── app.py
├── config.py
├── decorators.py
├── requirements.txt
├── .env.example
├── README.md
├── PROJECT_FILES.md (this file)
├── routes/
│   ├── __init__.py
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
├── utils/
│   ├── __init__.py
│   ├── db.py
│   └── security.py
├── database/
│   ├── schema.sql
│   └── dummy_data.sql
└── public/
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── app.js
    │   ├── dashboard.js
    │   ├── queries.js
    │   ├── customers.js
    │   ├── enquiries.js
    │   ├── announcements.js
    │   ├── users.js
    │   ├── attendance.js
    │   ├── leave.js
    │   ├── shifts.js
    │   └── branches.js
    ├── uploads/ (created at runtime)
    ├── login.html
    ├── dashboard.html
    ├── queries.html
    ├── customers.html
    ├── enquiries.html
    ├── announcements.html
    ├── users.html
    ├── attendance.html
    ├── leave.html
    ├── shifts.html
    └── branches.html
```

## Note
- All folders are collapsed in your IDE - expand them to see the files inside
- The `uploads/` folder will be created automatically when you run the app
- Total: **46 files** (including this documentation file)
