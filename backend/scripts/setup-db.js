const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function main() {
  console.log('Starting MySQL database setup with expanded seed data...');

  const connectionOpts = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    port: parseInt(process.env.DB_PORT || '3306')
  };

  const dbName = process.env.DB_NAME || 'weekly_report_db';

  try {
    const conn = await mysql.createConnection(connectionOpts);
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await conn.end();

    const db = await mysql.createConnection({ ...connectionOpts, database: dbName });
    console.log(`Connected to database "${dbName}"`);

    // Clean up
    console.log('Resetting tables...');
    await db.query('SET FOREIGN_KEY_CHECKS = 0');
    await db.query('DROP TABLE IF EXISTS project_assignments');
    await db.query('DROP TABLE IF EXISTS reports');
    await db.query('DROP TABLE IF EXISTS projects');
    await db.query('DROP TABLE IF EXISTS users');
    await db.query('SET FOREIGN_KEY_CHECKS = 1');

    // Create Tables
    await db.query(`
      CREATE TABLE users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('member', 'manager') DEFAULT 'member' NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        project_id INT NOT NULL,
        week_start DATE NOT NULL,
        week_end DATE NOT NULL,
        tasks_completed TEXT NOT NULL,
        tasks_planned TEXT NOT NULL,
        blockers TEXT,
        hours_worked DECIMAL(5,2) NULL,
        notes TEXT,
        status ENUM('draft', 'submitted', 'late') DEFAULT 'submitted' NOT NULL,
        submitted_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);

    await db.query(`
      CREATE TABLE project_assignments (
        user_id INT NOT NULL,
        project_id INT NOT NULL,
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, project_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);

    // Hashing passwords
    const hashedPwd = await bcrypt.hash('password123', 10);
    
    // Insert Users
    const [managerResult] = await db.query(
      'INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      ['sarah.manager', hashedPwd, 'manager', 'Sarah Jenkins']
    );
    const [alexResult] = await db.query(
      'INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      ['alex.member', hashedPwd, 'member', 'Alex Rivera']
    );
    const [jamieResult] = await db.query(
      'INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      ['jamie.member', hashedPwd, 'member', 'Jamie Chen']
    );
    const [jordanResult] = await db.query(
      'INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      ['jordan.member', hashedPwd, 'member', 'Jordan Smith']
    );

    const uIds = {
      sarah: managerResult.insertId,
      alex: alexResult.insertId,
      jamie: jamieResult.insertId,
      jordan: jordanResult.insertId
    };

    // Insert Projects
    const [clientAResult] = await db.query('INSERT INTO projects (name, description) VALUES (?, ?)', ['Client A', 'Client portal and e-commerce integrations.']);
    const [toolingResult] = await db.query('INSERT INTO projects (name, description) VALUES (?, ?)', ['Internal Tooling', 'Developer environment scripts and CI/CD pipelines.']);
    const [rndResult] = await db.query('INSERT INTO projects (name, description) VALUES (?, ?)', ['R&D', 'Experimental natural language processing and widgets.']);
    const [marketingResult] = await db.query('INSERT INTO projects (name, description) VALUES (?, ?)', ['Marketing', 'Public newsletters and quarterly landing page redesigns.']);

    const pIds = {
      clientA: clientAResult.insertId,
      tooling: toolingResult.insertId,
      rnd: rndResult.insertId,
      marketing: marketingResult.insertId
    };

    // Seed Project Assignments
    await db.query('INSERT INTO project_assignments (user_id, project_id) VALUES (?, ?), (?, ?)', [uIds.alex, pIds.clientA, uIds.alex, pIds.rnd]);
    await db.query('INSERT INTO project_assignments (user_id, project_id) VALUES (?, ?), (?, ?)', [uIds.jamie, pIds.clientA, uIds.jamie, pIds.tooling]);
    await db.query('INSERT INTO project_assignments (user_id, project_id) VALUES (?, ?), (?, ?)', [uIds.jordan, pIds.marketing, uIds.jordan, pIds.tooling]);

    console.log('Seeding historical reports (5 weeks of records)...');

    const seedReport = async (userId, projectId, start, end, completed, planned, blockers, hours, notes, status, submittedAt) => {
      await db.query(
        `INSERT INTO reports 
         (user_id, project_id, week_start, week_end, tasks_completed, tasks_planned, blockers, hours_worked, notes, status, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, projectId, start, end, JSON.stringify(completed), JSON.stringify(planned), blockers, hours, notes, status, submittedAt]
      );
    };

    // ==========================================
    // WEEK 23 (June 01 - June 07, 2026)
    // ==========================================
    await seedReport(
      uIds.alex, pIds.clientA, '2026-06-01', '2026-06-07',
      ['Set up initial routing module', 'Designed dashboard card layout with Tailwind UI', 'Configured server environment ports'],
      ['Integrate Stripe SDK checkout flow', 'Audit authentication cookies'],
      'None', 20.0, 'Setup completed cleanly.', 'submitted', '2026-06-05 16:00:00'
    );
    await seedReport(
      uIds.jamie, pIds.tooling, '2026-06-01', '2026-06-07',
      ['Configured docker-compose for database container', 'Written local build cache configurations'],
      ['Upgrade webpack loaders to Vite structure'],
      'Docker networks are slow on Windows WSL. Working on a patch.', 18.5, '', 'submitted', '2026-06-05 15:30:00'
    );
    await seedReport(
      uIds.jordan, pIds.marketing, '2026-06-01', '2026-06-07',
      ['Compiled feedback from Q2 survey', 'Drafted content outline for July newsletter'],
      ['Hire visual asset freelancer', 'Develop newsletter layout template'],
      'None', 15.0, 'Marketing assets are stored in Drive.', 'submitted', '2026-06-05 17:15:00'
    );

    // ==========================================
    // WEEK 24 (June 08 - June 14, 2026)
    // ==========================================
    await seedReport(
      uIds.alex, pIds.clientA, '2026-06-08', '2026-06-14',
      ['Integrated payment details UI', 'Added Stripe webhook event listeners for checkout success'],
      ['Configure user details session storage', 'Write payment API validation unit tests'],
      'None', 25.0, 'Webhook integrations require sandbox environment validation.', 'submitted', '2026-06-12 16:30:00'
    );
    await seedReport(
      uIds.jamie, pIds.clientA, '2026-06-08', '2026-06-14',
      ['Designed product grids and category filter lists', 'Polished accessibility tab actions on checkout input fields'],
      ['Build sorting logic for categories list'],
      'None', 22.0, '', 'submitted', '2026-06-12 14:00:00'
    );
    await seedReport(
      uIds.jordan, pIds.marketing, '2026-06-08', '2026-06-14',
      ['Designed email template blocks', 'Configured email delivery account credentials'],
      ['Publish first newsletter campaign blast'],
      'Waiting on final asset approvals from creative lead', 12.0, 'Slow reviews from client.', 'submitted', '2026-06-12 18:00:00'
    );

    // ==========================================
    // WEEK 25 (June 15 - June 21, 2026)
    // ==========================================
    await seedReport(
      uIds.alex, pIds.rnd, '2026-06-15', '2026-06-21',
      ['Investigated open-source vector databases (Chroma vs SQLite-vec)', 'Benchmarked query processing delay times'],
      ['Integrate local transformer models in backend node server'],
      'None', 15.5, 'Results show SQLite-vec is lightweight enough for local usage.', 'submitted', '2026-06-19 16:15:00'
    );
    await seedReport(
      uIds.jamie, pIds.tooling, '2026-06-15', '2026-06-21',
      ['Restructured configuration load scripts', 'Upgraded lint validation tools (ESLint v9)'],
      ['Write pre-commit git hooks', 'Establish Docker staging image files'],
      'Linter conflicts on legacy node modules are breaking local build script.', 20.0, 'Will resolve next week.', 'submitted', '2026-06-19 17:00:00'
    );
    await seedReport(
      uIds.jordan, pIds.marketing, '2026-06-15', '2026-06-21',
      ['Figma visual design asset templates for newsletter completed', 'Blasted first newsletter campaign success'],
      ['Analyze newsletter delivery open rates and click rates'],
      'None', 25.0, 'Newsletter achieved a 42% open rate!', 'submitted', '2026-06-19 15:45:00'
    );

    // ==========================================
    // WEEK 26 (June 22 - June 28, 2026)
    // ==========================================
    await seedReport(
      uIds.alex, pIds.clientA, '2026-06-22', '2026-06-28',
      ['Integrated third-party payment gateway API', 'Optimized SQL queries in checkout endpoint', 'Fixed UI bug in mobile cart drawer'],
      ['Deploy staging build for client feedback', 'Run security audit on checkout microservice'],
      'None', 25.5, 'API integration is fully completed. Ready for production.', 'submitted', '2026-06-26 16:30:00'
    );
    await seedReport(
      uIds.alex, pIds.rnd, '2026-06-22', '2026-06-28',
      ['Tested performance benchmarks of SQLite vs ChromaDB for small models'],
      ['Build a prototype of local RAG chat widget in mock environment'],
      'Struggled slightly with node version mismatch on the prototype library, but resolved.', 15.0, '', 'submitted', '2026-06-26 16:45:00'
    );
    await seedReport(
      uIds.jamie, pIds.clientA, '2026-06-22', '2026-06-28',
      ['Designed database schema migration script', 'Built landing page header and responsive navbar with MUI', 'Refined accessibility (ARIA tags) on search dialog'],
      ['Complete dashboard reports filtering component', 'Create custom SVG line chart component'],
      'None', 30.0, 'Collaborated closely with Alex.', 'submitted', '2026-06-26 15:00:00'
    );
    await seedReport(
      uIds.jordan, pIds.marketing, '2026-06-22', '2026-06-28',
      ['Drafted layout copy for Q3 client email newsletters', 'Designed campaign assets in Figma', 'Organized client survey data'],
      ['Finalize and blast the email campaign', 'Publish Q3 roadmap blog post'],
      'None', 20.0, 'Forgot to submit on Friday!', 'late', '2026-06-29 10:15:00'
    );

    // ==========================================
    // WEEK 27 (June 29 - July 05, 2026)
    // ==========================================
    await seedReport(
      uIds.alex, pIds.clientA, '2026-06-29', '2026-07-05',
      ['Deployed staging build to AWS ECS', 'Set up CloudWatch monitoring alerts', 'Configured automated SSL certificate renewal'],
      ['Begin load testing checkout pipeline', 'Integrate final localized translation strings'],
      'None', 32.0, 'Staging environment is up.', 'submitted', '2026-07-03 17:00:00'
    );
    await seedReport(
      uIds.jamie, pIds.tooling, '2026-06-29', '2026-07-05',
      ['Upgraded build system configuration to Vite 5', 'Restructured node scripts into ESM module standards'],
      ['Write documentation for setting up the local dev environment', 'Troubleshoot webpack legacy loaders in support components'],
      'Webpack build scripts are failing on legacy packages because of ESM upgrade. Need assistance from Jordan.', 20.0, '', 'submitted', '2026-07-03 16:30:00'
    );
    await seedReport(
      uIds.jordan, pIds.tooling, '2026-06-29', '2026-07-05',
      ['Audited legacy dependencies for deprecated dev packages'],
      ['Help Jamie resolve the legacy webpack loaders issue', 'Clean up outdated docker-compose configs'],
      'Struggling to debug the legacy loaders without visual container access', 10.0, 'Still refining tasks.', 'draft', null
    );

    console.log('Seeded 5 weeks of historical data successfully.');
    console.log('MySQL Database setup completed successfully!');
    await db.end();
  } catch (err) {
    console.error('Fatal Database Setup Error:', err);
    process.exit(1);
  }
}

main();
