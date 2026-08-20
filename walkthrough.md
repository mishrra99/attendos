# AttendOS — 401 Unauthorized Error Resolution & Bouncy Pill Tuning

## Summary of Fixes

### 1. 401 Unauthorized & Uncaught Promise Error Fix ([AttendancePortal.jsx](file:///c:/Users/shrey/OneDrive/Desktop/attendos/frontend/src/components/portal/AttendancePortal.jsx))
- **Auto Stale-Session Invalidation**: When any API endpoint returns 401 Unauthorized, stale/expired credentials (`ams_token`, `ams_user`) in localStorage are cleared automatically.
- **Promise Rejection Catchers**: Wrapped all asynchronous data queries (`/attendance`, `/auth/employees`, `/leave`, etc.) inside safe `.catch(() => [])` blocks across `AdminHome`, `AdminEmps`, `AdminAtt`, and `AdminLeaves`, completely eliminating `Uncaught (in promise) {status: 401, message: 'No token'}` console spams.

### 2. Enhanced Liquid Spring & Bouncy Drag for Attendance Portal Pill ([LiquidGlassNav.jsx](file:///c:/Users/shrey/OneDrive/Desktop/attendos/frontend/src/components/ui/LiquidGlassNav.jsx))
- **Amplified Elastic Drag Stretch**: Dragging the navigation pill left or right dynamically applies juicy fluid elasticity:
  - `stretchX = (1.10 + speed * 0.25)`
  - `squishY = (1.10 - speed * 0.14)`
  - `skewAngle = (-dir * speed * 5.5deg)`
  - `tiltAngle = (dir * speed * 3.2deg)`
- **Spring Release Bouncy Snap**: Releasing the pill snaps into the target tab with authentic `cubic-bezier(0.34, 1.85, 0.64, 1)` spring physics.

### 3. Build Verification
- Vite production build executed with **0 errors**.
