WEEKLY REPORT GENERATOR - ASSIGNMENT 
ID SENADHEERA
2026 JULY
========================================

A full-stack, responsive web application for managing weekly work reports, analyzing team productivity via a manager dashboard, and querying data using an AI assistant.

FEATURES
--------
- Role-Based Access Control (RBAC): Individual Team Member dashboard for submitting fixed weekly reports and tracking report history vs. Manager dashboard for cross-team insights.
- Structured Reports: Standardized reporting fields (Week range, Project tags, Completed tasks, Future plans, Blockers, Hours worked, Notes/Links).
- Consolidated Dashboard: Manager views for filtering entries by project, member, and date range, plus team compliance stats.
- Rich Visual Analytics: Native SVG charts showing completed tasks trends, blocker counts, workload distribution, and compliance.
- Project/Category Management: CRUD operations for projects, including description and creation tracking.
- AI Chat Assistant: Integration with the Google Gemini API to query status, summarize blockages, and analyze team productivity.

PROJECT STRUCTURE
-----------------
weekly-report-app/
├── backend/
│   ├── config/
│   │   └── db.js            # MySQL Connection Pool
│   ├── routes/
│   │   ├── auth.js          # Authentication Endpoints
│   │   ├── projects.js      # Project Management Endpoints
│   │   ├── reports.js       # Report Creation & Dashboard Metrics Endpoints
│   │   └── ai.js            # Gemini AI Chat Assistant
│   ├── scripts/
│   │   ├── setup-db.js      # Automatic MySQL setup & mock data seeding
│   │   └── dump-db.js       # Programmatic DB exporter
│   ├── index.js             # Main server entry
│   ├── package.json         # Node package configuration
│   └── .env.example         # Environment variable template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.jsx         # Login & Registration views
│   │   │   ├── ReportForm.jsx    # Weekly Report submit/edit form
│   │   │   ├── Dashboard.jsx     # Manager metrics, charts, & project panel
│   │   │   └── ChatAssistant.jsx # AI Chat interface for Managers
│   │   ├── App.jsx          # App routing and layout
│   │   ├── main.jsx         # Vite application entry
│   │   └── index.css        # Tailwind directive configuration
│   ├── package.json         # React client configuration
│   ├── tailwind.config.js   # Tailwind configuration
│   ├── postcss.config.js    # PostCSS configuration
│   └── index.html           # Main HTML entry
├── scripts/
│   └── generate-pdf-er.py   # Script to programmatically generate er-diagram.pdf
├── er-diagram.pdf           # Relational Database Schema ER Diagram (PDF)
├── database_dump.sql        # Standard MySQL Database Schema & Seeding Dump
└── .gitignore               # Excludes node_modules from packaging


SETUP INSTRUCTIONS
------------------

1. Database Setup (MySQL)
--------------------------
Ensure your MySQL server is running. You can set up the database in one of two ways:

Option A: Automated Setup (Recommended)
1. In the "backend" directory, create a ".env" file based on ".env.example".
2. Provide your database credentials in ".env":
   PORT=5000
   JWT_SECRET=supersecretjwtkey123
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=yourmysqlpassword
   DB_NAME=weekly_report_db
   DB_PORT=3306
   GEMINI_API_KEY=your_gemini_api_key_here

3. Navigate to the backend folder and run the setup script:
   cd backend
   npm install
   npm run setup-db
   
   (This script automatically creates the database, structures the tables, and seeds mock records for several users, projects, and multiple weeks of reports).

Option B: Manual Import (SQL Dump)
1. Create an empty database in MySQL:
   CREATE DATABASE weekly_report_db;
2. Import the "database_dump.sql" file located at the root of the project:
   mysql -u root -p weekly_report_db < ../database_dump.sql
3. Configure the ".env" file in the "backend" directory with your database details.

2. Run Backend API
------------------
Start the Express server:
   npm run dev

The backend server will run on http://localhost:5000.

3. Run Frontend
---------------
Navigate to the "frontend" folder, install dependencies, and start the Vite dev server:
   cd ../frontend
   npm install
   npm run dev

The React application will run on http://localhost:5173.


DEFAULT USER ACCOUNTS (for testing)
-----------------------------------
Use these seeded credentials to log in:

Full Name       | Username       | Password    | Role
------------------------------------------------------------------
Sarah Jenkins   | sarah.manager  | password123 | Manager / Admin
Alex Rivera     | alex.member    | password123 | Team Member
Jamie Chen      | jamie.member   | password123 | Team Member
Jordan Smith    | jordan.member  | password123 | Team Member
