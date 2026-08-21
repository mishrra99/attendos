import { Router } from 'express';
import { User, Subscription } from '../db.js';
import { portalQuery } from '../config/portalDb.js';

const router = Router();

let cachedMetrics = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds TTL

// GET /api/public-metrics
// Safe, aggregate public telemetry for the AttendOS landing page.
router.get('/public-metrics', async (req, res) => {
  const now = Date.now();
  if (cachedMetrics && now - lastFetchTime < CACHE_TTL_MS) {
    return res.json({ success: true, data: cachedMetrics });
  }

  try {
    const [totalOrganizations, totalEmployees, attendanceLogged, activeSubscriptions] = await Promise.all([
      User.count().catch(() => 0),
      (async () => {
        try {
          const empRes = await portalQuery("SELECT COUNT(*) as count FROM portal_users WHERE role = 'employee'");
          if (empRes?.rows?.[0]?.count) return parseInt(empRes.rows[0].count, 10) || 0;
          const uRes = await portalQuery("SELECT COUNT(*) as count FROM users WHERE role = 'employee'");
          return parseInt(uRes?.rows?.[0]?.count, 10) || 0;
        } catch { return 0; }
      })(),
      (async () => {
        try {
          const attRes = await portalQuery("SELECT COUNT(*) as count FROM attendance");
          if (attRes?.rows?.[0]?.count) return parseInt(attRes.rows[0].count, 10) || 0;
          const pAttRes = await portalQuery("SELECT COUNT(*) as count FROM portal_attendance");
          return parseInt(pAttRes?.rows?.[0]?.count, 10) || 0;
        } catch { return 0; }
      })(),
      Subscription.count({ where: { status: 'active' } }).catch(() => 0)
    ]);

    cachedMetrics = {
      totalOrganizations,
      totalEmployees,
      attendanceLogged,
      activeSubscriptions,
      systemStatus: 'Operational',
      uptimeSla: '99.9%',
      lastSynced: new Date().toISOString(),
    };
    lastFetchTime = now;

    res.json({
      success: true,
      data: cachedMetrics
    });
  } catch (error) {
    console.error('❌ Public metrics error:', error);
    if (cachedMetrics) {
      return res.json({ success: true, data: cachedMetrics });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve public telemetry metrics.'
    });
  }
});

export default router;
