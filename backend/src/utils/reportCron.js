import { ScheduledReport, User, Subscription } from '../db.js';
import { portalQuery } from '../config/portalDb.js';
import { sendEmail } from './mailer.js';
import { Op } from 'sequelize';

/**
 * Calculates next run date based on frequency.
 */
export const calcNextRun = (frequency) => {
  const now = new Date();
  if (frequency === 'daily') {
    const nextDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    nextDay.setHours(9, 0, 0, 0); // Run at 9 AM
    return nextDay;
  }
  if (frequency === 'monthly') {
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setHours(9, 0, 0, 0); // Run at 9 AM
    return nextMonth;
  }
  // Default weekly: +7 days at 9 AM
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  nextWeek.setHours(9, 0, 0, 0);
  return nextWeek;
};

/**
 * Generates HTML summary email + CSV data for a tenant's attendance.
 */
const generateReportData = async (tenantId, frequency) => {
  const now = new Date();
  const daysBack = frequency === 'monthly' ? 30 : (frequency === 'daily' ? 1 : 7);
  const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const endDate = now.toISOString().split('T')[0];

  let rows = [];
  try {
    const result = await portalQuery(
      `SELECT "employeeId", "employeeName", department, date, "checkIn", "checkOut", status
       FROM portal_attendance
       WHERE "tenantId"=$1 AND date>=$2 AND date<=$3
       ORDER BY date DESC, "employeeName" ASC`,
      [tenantId, startDate, endDate]
    );
    rows = result.rows || [];
  } catch (e) {
    console.warn('⚠️ Could not fetch portal_attendance for report:', e.message);
  }

  // Summary counts
  let presentCount = 0, lateCount = 0, absentCount = 0, halfDayCount = 0;
  rows.forEach(r => {
    if (r.status === 'Present') presentCount++;
    else if (r.status === 'Late') lateCount++;
    else if (r.status === 'Half Day' || r.status === 'HalfDay') halfDayCount++;
    else absentCount++;
  });

  const totalRecords = rows.length;
  const rate = totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 100) : 0;

  // Build HTML table (top 15 rows for preview)
  const previewRows = rows.slice(0, 15);
  const tableRowsHtml = previewRows.map(r => `
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 10px 12px; font-size: 13px;">${r.date}</td>
      <td style="padding: 10px 12px; font-size: 13px; font-weight: 600;">${r.employeeName}</td>
      <td style="padding: 10px 12px; font-size: 12px; color: #64748b;">${r.department || 'General'}</td>
      <td style="padding: 10px 12px; font-size: 13px; font-family: monospace;">${r.checkIn || '—'}</td>
      <td style="padding: 10px 12px; font-size: 13px; font-family: monospace;">${r.checkOut || '—'}</td>
      <td style="padding: 10px 12px; font-size: 12px;">
        <span style="display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: bold;
          ${r.status === 'Present' ? 'background: #dcfce7; color: #166534;' :
            r.status === 'Late' ? 'background: #fef3c7; color: #92400e;' :
            r.status === 'Half Day' ? 'background: #ffedd5; color: #9a3412;' :
            'background: #fee2e2; color: #991b1b;'}">
          ${r.status}
        </span>
      </td>
    </tr>
  `).join('');

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; background-color: #f8fafc; color: #1e293b;">
      <div style="max-width: 680px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 32px 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800;">📊 Scheduled Attendance Report</h1>
          <p style="color: rgba(255,255,255,0.85); margin: 6px 0 0; font-size: 14px;">Period: ${startDate} to ${endDate} (${frequency.toUpperCase()})</p>
        </div>

        <!-- Body Content -->
        <div style="padding: 32px 28px;">

          <!-- Stats Grid -->
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 28px; text-align: center;">
            <div style="background: #f1f5f9; padding: 14px; border-radius: 12px;">
              <div style="font-size: 20px; font-weight: 800; color: #166534;">${presentCount}</div>
              <div style="font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; margin-top: 2px;">Present</div>
            </div>
            <div style="background: #f1f5f9; padding: 14px; border-radius: 12px;">
              <div style="font-size: 20px; font-weight: 800; color: #92400e;">${lateCount}</div>
              <div style="font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; margin-top: 2px;">Late</div>
            </div>
            <div style="background: #f1f5f9; padding: 14px; border-radius: 12px;">
              <div style="font-size: 20px; font-weight: 800; color: #991b1b;">${absentCount}</div>
              <div style="font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; margin-top: 2px;">Absent</div>
            </div>
            <div style="background: #f1f5f9; padding: 14px; border-radius: 12px;">
              <div style="font-size: 20px; font-weight: 800; color: #4338ca;">${rate}%</div>
              <div style="font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; margin-top: 2px;">Rate</div>
            </div>
          </div>

          <!-- Attendance Table Preview -->
          <h3 style="font-size: 15px; font-weight: 800; margin-bottom: 12px; color: #0f172a;">Attendance Log Preview (Latest ${previewRows.length} Records)</h3>
          ${previewRows.length > 0 ? `
            <table style="width: 100%; border-collapse: collapse; text-align: left; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
              <thead>
                <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <th style="padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #64748b;">Date</th>
                  <th style="padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #64748b;">Employee</th>
                  <th style="padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #64748b;">Dept</th>
                  <th style="padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #64748b;">In</th>
                  <th style="padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #64748b;">Out</th>
                  <th style="padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: #64748b;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
              </tbody>
            </table>
          ` : `
            <p style="font-size: 13px; color: #64748b; text-align: center; padding: 20px; background: #f8fafc; border-radius: 8px;">No attendance records found for this period.</p>
          `}

          <!-- Footer button -->
          <div style="text-align: center; margin-top: 30px;">
            <a href="https://attendos.vercel.app/portal" style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 12px rgba(99,102,241,0.3);">Open AttendOS Portal →</a>
          </div>

        </div>
      </div>
    </div>
  `;

  // CSV Content string
  const csvHeader = 'Date,Employee ID,Employee Name,Department,Check-In,Check-Out,Status\n';
  const csvBody = rows.map(r => `"${r.date}","${r.employeeId}","${r.employeeName}","${r.department || ''}","${r.checkIn || ''}","${r.checkOut || ''}","${r.status}"`).join('\n');
  const csv = csvHeader + csvBody;

  return { html, csv, totalRecords, rate };
};

/**
 * Main cron function to process all due scheduled reports.
 */
export const runScheduledReportsCron = async () => {
  try {
    const now = new Date();
    const dueReports = await ScheduledReport.findAll({
      where: {
        status: 'active',
        nextRunAt: { [Op.lte]: now }
      },
      include: [{ model: User, attributes: ['id', 'name', 'email'] }]
    });

    if (dueReports.length === 0) return;

    console.log(`⏰ Found ${dueReports.length} due scheduled report(s) to process.`);

    for (const report of dueReports) {
      try {
        const user = report.User;
        if (!user || !user.email) continue;

        // Get tenantId from user's active subscription
        const sub = await Subscription.findOne({ where: { userId: user.id } });
        const tenantId = sub?.userId || user.id;

        const { html, csv } = await generateReportData(tenantId, report.frequency);

        // Attachment if CSV/PDF format requested
        const attachments = report.format === 'csv' || report.format === 'pdf' ? [
          {
            filename: `AttendOS_${report.frequency}_report_${new Date().toISOString().split('T')[0]}.csv`,
            content: csv,
            contentType: 'text/csv'
          }
        ] : [];

        // Send email via Resend
        await sendEmail({
          to: user.email,
          subject: `[AttendOS] Your ${report.frequency.toUpperCase()} Attendance Report`,
          html,
          text: `Hello ${user.name}, attached is your ${report.frequency} attendance report.`,
          attachments
        });

        // Update record for next run
        await report.update({
          lastSentAt: now,
          nextRunAt: calcNextRun(report.frequency)
        });

        console.log(`✅ Sent ${report.frequency} report to ${user.email}`);

      } catch (itemErr) {
        console.error(`❌ Failed to send scheduled report #${report.id}:`, itemErr.message);
      }
    }
  } catch (err) {
    console.error('❌ Scheduled reports cron error:', err.message);
  }
};

/**
 * Initializes recurring interval timer (runs every 30 minutes).
 */
export const startReportCron = () => {
  // Run once immediately on start
  runScheduledReportsCron();
  // Check every 30 minutes
  setInterval(runScheduledReportsCron, 30 * 60 * 1000);
  console.log('⏰ Scheduled Report cron service initialized (checks every 30 mins).');
};
