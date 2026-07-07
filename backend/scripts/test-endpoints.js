const http = require('http');

function post(path, body) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(body);
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function get(path, token) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'GET',
      headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
        } catch(e) {
          resolve({ statusCode: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function test() {
  console.log("Starting diagnostic test on localhost:5000...");
  try {
    // 1. Health check
    const health = await get('/api/health');
    console.log("Health Check:", health.statusCode, health.body);

    // 2. Login Manager
    const loginMgr = await post('/api/auth/login', { username: 'sarah.manager', password: 'password123' });
    console.log("Login Manager status:", loginMgr.statusCode);
    if (loginMgr.statusCode !== 200) {
      console.error("Login failed:", loginMgr.body);
      return;
    }
    const mgrToken = loginMgr.body.token;

    // 3. Get metrics
    const metrics = await get('/api/reports/metrics?weekStart=2026-06-29', mgrToken);
    console.log("Get Metrics status:", metrics.statusCode);
    if (metrics.statusCode !== 200) {
      console.error("Get metrics failed:", metrics.body);
    } else {
      console.log("Metrics payload keys:", Object.keys(metrics.body));
      console.log("Summary:", metrics.body.summary);
      console.log("Trend items count:", metrics.body.trend.length);
    }

    // 4. Get team reports
    const teamReports = await get('/api/reports/team?weekStart=2026-06-29', mgrToken);
    console.log("Get Team Reports status:", teamReports.statusCode);
    if (teamReports.statusCode !== 200) {
      console.error("Get team reports failed:", teamReports.body);
    } else {
      console.log("Team reports count:", teamReports.body.length);
    }

    // 5. Login Member
    const loginMember = await post('/api/auth/login', { username: 'alex.member', password: 'password123' });
    console.log("Login Member status:", loginMember.statusCode);
    const memberToken = loginMember.body.token;

    // 6. Get my history
    const myHistory = await get('/api/reports/my-history', memberToken);
    console.log("Get Member History status:", myHistory.statusCode);
    if (myHistory.statusCode !== 200) {
      console.error("Get member history failed:", myHistory.body);
    } else {
      console.log("Member history items count:", myHistory.body.length);
    }

    console.log("Diagnostics finished successfully.");
  } catch (err) {
    console.error("Diagnostics encountered an error:", err.message);
  }
}

test();
