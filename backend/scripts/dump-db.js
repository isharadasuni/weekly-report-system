const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function main() {
  console.log('Generating database dump script...');

  const connectionOpts = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    database: process.env.DB_NAME || 'weekly_report_db',
    port: parseInt(process.env.DB_PORT || '3306')
  };

  try {
    const db = await mysql.createConnection(connectionOpts);
    let sqlDump = `-- WEEKLY REPORT DATABASE DUMP\n`;
    sqlDump += `-- Generated on ${new Date().toISOString()}\n\n`;
    sqlDump += `CREATE DATABASE IF NOT EXISTS \`weekly_report_db\`;\n`;
    sqlDump += `USE \`weekly_report_db\`;\n\n`;
    sqlDump += `SET FOREIGN_KEY_CHECKS = 0;\n\n`;

    const tables = ['users', 'projects', 'reports', 'project_assignments'];

    // Define table schemas directly for clean export format
    const schemas = {
      users: `CREATE TABLE \`users\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`username\` varchar(255) UNIQUE NOT NULL,
  \`password_hash\` varchar(255) NOT NULL,
  \`role\` enum('member','manager') NOT NULL DEFAULT 'member',
  \`full_name\` varchar(255) NOT NULL,
  \`created_at\` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB;`,

      projects: `CREATE TABLE \`projects\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`name\` varchar(255) UNIQUE NOT NULL,
  \`description\` text,
  \`created_at\` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB;`,

      reports: `CREATE TABLE \`reports\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`user_id\` int NOT NULL,
  \`project_id\` int NOT NULL,
  \`week_start\` date NOT NULL,
  \`week_end\` date NOT NULL,
  \`tasks_completed\` text NOT NULL,
  \`tasks_planned\` text NOT NULL,
  \`blockers\` text,
  \`hours_worked\` decimal(5,2) DEFAULT NULL,
  \`notes\` text,
  \`status\` enum('draft','submitted','late') NOT NULL DEFAULT 'submitted',
  \`submitted_at\` datetime DEFAULT NULL,
  \`created_at\` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`user_id\` (\`user_id\`),
  KEY \`project_id\` (\`project_id\`),
  CONSTRAINT \`reports_ibfk_1\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
  CONSTRAINT \`reports_ibfk_2\` FOREIGN KEY (\`project_id\`) REFERENCES \`projects\` (\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB;`,

      project_assignments: `CREATE TABLE \`project_assignments\` (
  \`user_id\` int NOT NULL,
  \`project_id\` int NOT NULL,
  \`assigned_at\` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`user_id\`,\`project_id\`),
  KEY \`project_id\` (\`project_id\`),
  CONSTRAINT \`project_assignments_ibfk_1\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
  CONSTRAINT \`project_assignments_ibfk_2\` FOREIGN KEY (\`project_id\`) REFERENCES \`projects\` (\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB;`
    };

    for (const table of tables) {
      console.log(`Exporting table ${table}...`);
      sqlDump += `DROP TABLE IF EXISTS \`${table}\`;\n`;
      sqlDump += `${schemas[table]}\n\n`;

      // Export Data
      const [rows] = await db.query(`SELECT * FROM \`${table}\``);
      if (rows.length > 0) {
        sqlDump += `-- Seeding data for \`${table}\`\n`;
        for (const row of rows) {
          const keys = Object.keys(row);
          const values = keys.map(k => {
            const val = row[k];
            if (val === null) return 'NULL';
            if (typeof val === 'number' || typeof val === 'bigint') return val;
            if (val instanceof Date) {
              // format Date objects as standard SQL string
              const pad = (n) => String(n).padStart(2, '0');
              const yyyy = val.getFullYear();
              const mm = pad(val.getMonth() + 1);
              const dd = pad(val.getDate());
              const hh = pad(val.getHours());
              const min = pad(val.getMinutes());
              const sec = pad(val.getSeconds());
              // Check if it was Date only or Datetime
              if (k.endsWith('_start') || k.endsWith('_end')) {
                return `'${yyyy}-${mm}-${dd}'`;
              }
              return `'${yyyy}-${mm}-${dd} ${hh}:${min}:${sec}'`;
            }
            // Escape single quotes for strings
            const escapedStr = String(val).replace(/'/g, "\\'");
            return `'${escapedStr}'`;
          });

          sqlDump += `INSERT INTO \`${table}\` (\`${keys.join('\`, \`')}\`) VALUES (${values.join(', ')});\n`;
        }
        sqlDump += `\n`;
      }
    }

    sqlDump += `SET FOREIGN_KEY_CHECKS = 1;\n`;

    const outputPath = path.join(__dirname, '..', '..', 'database_dump.sql');
    fs.writeFileSync(outputPath, sqlDump);
    console.log(`Database dump file created successfully at: ${outputPath}`);
    await db.end();
  } catch (err) {
    console.error('Error generating database dump:', err);
  }
}

main();
