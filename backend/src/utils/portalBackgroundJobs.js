import { portalQuery, portalExecute } from '../config/portalDb.js';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

export const checkAndMarkAbsent = async () => {
    try {
      const ist = new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000));
      const h = ist.getUTCHours(), m = ist.getUTCMinutes();
      const mins = h * 60 + m;
      if (mins < 630) return; // Only run after 10:30 AM IST
      const todayStr = ist.toISOString().split('T')[0];
  
      const dayOfWeek = new Date(todayStr + 'T00:00:00').getDay(); // 0 = Sunday
      if (dayOfWeek === 0) {
        const emps = await portalQuery(`SELECT id, name, department FROM portal_users WHERE role='employee' AND status='active'`);
        for (const emp of emps.rows) {
          const rec = await portalQuery(`SELECT id FROM portal_attendance WHERE "employeeId"=$1 AND date=$2`, [emp.id, todayStr]);
          if (rec.rows.length === 0) {
            await portalExecute(
              `INSERT INTO portal_attendance (id,"employeeId","employeeName",department,date,status) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT ("employeeId", date) DO NOTHING`,
              [uid(), emp.id, emp.name, emp.department, todayStr, 'Vacation']
            );
          }
        }
        return;
      }
  
      const emps = await portalQuery(`SELECT id, name, department FROM portal_users WHERE role='employee' AND status='active'`);
      for (const emp of emps.rows) {
        const rec = await portalQuery(`SELECT id FROM portal_attendance WHERE "employeeId"=$1 AND date=$2`, [emp.id, todayStr]);
        if (rec.rows.length === 0) {
          const leaveRec = await portalQuery(
            `SELECT id FROM portal_leaves WHERE "employeeId"=$1 AND status='Approved' AND "startDate"<=$2 AND "endDate">=$2`,
            [emp.id, todayStr]
          );
          const status = leaveRec.rows.length > 0 ? 'On Leave' : 'Absent';
          await portalExecute(
            `INSERT INTO portal_attendance (id,"employeeId","employeeName",department,date,status) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT ("employeeId", date) DO NOTHING`,
            [uid(), emp.id, emp.name, emp.department, todayStr, status]
          );
        }
      }
      console.log(`✅ Portal: Absent auto-mark done for ${todayStr}`);
    } catch(e) { console.log('Portal: Absent auto-mark err:', e.message); }
};

export const checkAndMarkHalfDay = async () => {
    try {
      const ist = new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000));
      const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
      if (mins < 830) return; // run after 2:10 PM IST
      const todayStr = ist.toISOString().split('T')[0];
      const r = await portalExecute(
        `UPDATE portal_attendance SET status='Half Day' WHERE date=$1 AND "lunchIn" IS NULL AND status IN ('Present','Late')`,
        [todayStr]
      );
      if (r.rowCount > 0) console.log(`Portal: Half Day marked for ${r.rowCount} employees`);
    } catch(e) { console.log('Portal: Half day check err:', e.message); }
};
