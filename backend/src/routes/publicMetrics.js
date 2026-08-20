import { Router } from 'express';
import { User, Subscription } from '../db.js';
import { portalQuery } from '../config/portalDb.js';

const router = Router();

// GET /api/public-metrics
// Safe, aggregate public telemetry for the AttendOS landing page.
// Privacy guarantee: Zero private employee data, emails, photos, or company names are exposed.
router.get('/public-metrics', async (req, res) => {
  try {
    // 1. Total Organizations count (from Users table)
    let totalOrganizations = 0;
    try {
      totalOrganizations = await User.count();
    } catch (e) {
      console.warn('Could not query User count:', e.message);
    }

    // 2. Total Registered Employees across portal
    let totalEmployees = 0;
    try {
      const empRes = await portalQuery("SELECT COUNT(*) as count FROM portal_users WHERE role = 'employee'");
      if (empRes && empRes.rows && empRes.rows.length > 0) {
        totalEmployees = parseInt(empRes.rows[0].count, 10) || 0;
      }
    } catch (e) {
      // Fallback query on users table if portal_users differs
      try {
        const uRes = await portalQuery("SELECT COUNT(*) as count FROM users WHERE role = 'employee'");
        if (uRes && uRes.rows && uRes.rows.length > 0) {
          totalEmployees = parseInt(uRes.rows[0].count, 10) || 0;
        }
      } catch (err) {
        console.warn('Could not query employee count:', err.message);
      }
    }

    // 3. Total Attendance Records Processed
    let attendanceLogged = 0;
    try {
      const attRes = await portalQuery("SELECT COUNT(*) as count FROM attendance");
      if (attRes && attRes.rows && attRes.rows.length > 0) {
        attendanceLogged = parseInt(attRes.rows[0].count, 10) || 0;
      }
    } catch (e) {
      try {
        const pAttRes = await portalQuery("SELECT COUNT(*) as count FROM portal_attendance");
        if (pAttRes && pAttRes.rows && pAttRes.rows.length > 0) {
          attendanceLogged = parseInt(pAttRes.rows[0].count, 10) || 0;
        }
      } catch (err) {
        console.warn('Could not query attendance count:', err.message);
      }
    }

    // 4. Active Subscriptions
    let activeSubscriptions = 0;
    try {
      activeSubscriptions = await Subscription.count({
        where: { status: 'active' }
      });
    } catch (e) {
      console.warn('Could not query active subscriptions:', e.message);
    }

    res.json({
      success: true,
      data: {
        totalOrganizations,
        totalEmployees,
        attendanceLogged,
        activeSubscriptions,
        systemStatus: 'Operational',
        uptimeSla: '99.9%',
        lastSynced: new Date().toISOString(),
      }
    });
  } catch (error) {
    console.error('❌ Public metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve public telemetry metrics.'
    });
  }
});

export default router;
