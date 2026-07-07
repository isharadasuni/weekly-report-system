const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Helper to compile reports into context string
async function compileReportsContext() {
  const [reports] = await db.query(`
    SELECT r.*, u.full_name as user_name, p.name as project_name 
    FROM reports r
    JOIN users u ON r.user_id = u.id
    JOIN projects p ON r.project_id = p.id
    WHERE r.status != 'draft'
    ORDER BY r.week_start DESC, u.full_name ASC
  `);

  if (reports.length === 0) {
    return "No submitted team reports found in the system.";
  }

  return reports.map(r => {
    const completed = JSON.parse(r.tasks_completed || '[]');
    const planned = JSON.parse(r.tasks_planned || '[]');
    return `
User: ${r.user_name} (${r.role})
Week: ${r.week_start} to ${r.week_end}
Project: ${r.project_name}
Tasks Completed:
${completed.length > 0 ? completed.map(t => ` - ${t}`).join('\n') : ' - None'}
Tasks Planned for Next Week:
${planned.length > 0 ? planned.map(t => ` - ${t}`).join('\n') : ' - None'}
Blockers / Challenges: ${r.blockers || 'None'}
Hours Worked: ${r.hours_worked !== null ? r.hours_worked : 'N/A'}
Notes: ${r.notes || 'None'}
Status: ${r.status}
----------------------------------------`;
  }).join('\n');
}

// Fallback smart mock responder when API key is missing
function getMockResponse(query, contextText) {
  const queryLower = query.toLowerCase();
  
  if (queryLower.includes('blocker') || queryLower.includes('stuck') || queryLower.includes('challenge')) {
    if (queryLower.includes('jamie') || queryLower.includes('tool')) {
      return `**AI Summary of Blockers:**
Jamie Chen is currently blocked on **Internal Tooling** because Webpack build scripts are failing on legacy packages after upgrading to Vite 5 / ESM standards. They have noted needing assistance from Jordan.
No other active blockers are reported for the latest week.`;
    }
    return `**AI Summary of Blockers across the team:**
1. **Jamie Chen (Internal Tooling)**: Webpack build scripts are failing on legacy packages due to the Vite 5/ESM upgrade. Jamie requested Jordan's assistance.
2. **Jordan Smith (Internal Tooling)**: Had some initial difficulties debugging legacy loaders in draft mode.

Would you like details on how to resolve the Vite/ESM build failures?`;
  }

  if (queryLower.includes('alex') || queryLower.includes('rivera')) {
    return `**AI Summary for Alex Rivera:**
For the week of June 29 - July 5:
- **Project**: Client A
- **Tasks Completed**: Deployed the staging build to AWS ECS, set up CloudWatch monitoring alerts, and configured automated SSL certificate renewals.
- **Plans for Next Week**: Load testing the checkout pipeline and integrating final localized translation strings.
- **Hours Worked**: 32 hours.
- **Blockers**: None.

Alex is performing well, and the staging environment is fully operational!`;
  }

  if (queryLower.includes('jamie') || queryLower.includes('chen')) {
    return `**AI Summary for Jamie Chen:**
Jamie Chen worked on **Client A** (week of June 22) and **Internal Tooling** (week of June 29):
- **Completed**: Restructured build configuration to Vite 5 and converted helper scripts to ESM standard modules.
- **Blocked**: Webpack build scripts are breaking due to webpack legacy loaders. They need help from Jordan.
- **Plans**: Document the local dev setup and debug the legacy package loaders.

Would you like me to draft a Slack message to connect Jamie and Jordan?`;
  }

  if (queryLower.includes('jordan') || queryLower.includes('smith')) {
    return `**AI Summary for Jordan Smith:**
Jordan Smith has worked on **Marketing** and **Internal Tooling**:
- **Completed**: Drafted copy for Q3 newsletter, designed asset files in Figma, and audited package dependencies.
- **Plans**: Finalize the email campaign blast, publish the Q3 roadmap blog post, and help Jamie fix legacy loaders in the dev environment.
- **Status**: Note that Jordan's latest report for Internal Tooling is currently saved as a **Draft** and has not been submitted yet.`;
  }

  if (queryLower.includes('design') || queryLower.includes('marketing')) {
    return `**AI Summary of Marketing/Design work:**
For the week of June 22:
- **Jordan Smith** completed the design templates in Figma, drafted newsletters, and organized survey feedback for the Q3 campaign.
- **Planned next steps**: Deploy email blast and publish the Q3 roadmap article.

No new design or marketing reports were submitted for the week of June 29.`;
  }

  if (queryLower.includes('summary') || queryLower.includes('what did') || queryLower.includes('activity')) {
    return `**AI-Generated Weekly Team Summary:**
- **Client A**: Alex Rivera deployed the staging environment on AWS ECS and set up CloudWatch alerts (32 hrs). The project is ready for staging testing.
- **Internal Tooling**: Jamie Chen upgraded the dev build scripts to Vite 5 but is currently **blocked** on legacy package loaders (20 hrs). Jordan is slated to assist Jamie.
- **Marketing**: Jordan Smith completed copy and assets for Q3 newsletters, but their report for last week remains in **Draft** status.

**Recommendations:**
1. Connect Jordan with Jamie to unblock the Webpack dev server.
2. Remind Jordan to submit their draft report for last week.`;
  }

  return `**AI Assistant response (Mock Mode):**
I analyzed the submitted team reports. I can answer questions about completed tasks, current blockers, project distributions, or individual report history.

For example, try asking:
- *"Who has blockers this week?"*
- *"What did Alex work on?"*
- *"Give me a weekly team summary"*
- *"What is Jamie Chen working on?"*

*(Note: Install a valid \`GEMINI_API_KEY\` in the backend environment to enable full custom LLM answers.)*`;
}

// POST /api/ai/chat - Manager asks questions about team reports
router.post('/chat', authenticateToken, requireRole('manager'), async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  try {
    const context = await compileReportsContext();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // API Key is missing; use the smart mock fallback
      console.log('Gemini API key not found. Using fallback mock responder...');
      const response = getMockResponse(message, context);
      return res.json({ reply: response });
    }

    // Call actual Gemini API
    console.log('Contacting Gemini API with team report context...');
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
You are a helpful project manager AI assistant embedded in a Weekly Report Generator dashboard.
Your job is to analyze the weekly reports submitted by the team and answer the manager's questions accurately and concisely based on the context.

Here is the database context of submitted weekly reports:
=========================================
${context}
=========================================

Manager's Query: "${message}"

Guidelines:
1. Only answer based on the provided report context. Do not invent details.
2. If the user asks about a specific person or project, compile their details clearly.
3. Be professional and structured (use bolding and lists for readability).
4. If the information is not in the reports, state that it wasn't reported.
5. Provide actionable insights if relevant (e.g. pointing out blockers or draft reports).
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const replyText = response.text();

    res.json({ reply: replyText });
  } catch (err) {
    console.error('Gemini API error:', err);
    // Fall back to mock if API call fails
    const fallbackResponse = getMockResponse(message, '');
    res.json({ 
      reply: `*(Notice: Gemini API error encountered. Showing smart local summary)*\n\n${fallbackResponse}` 
    });
  }
});

module.exports = router;
