import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart
} from "recharts";
import FaceScannerModal from "../ui/FaceScannerModal";
import LiquidGlassNav from "../ui/LiquidGlassNav";
import LiquidGlassVerticalNav from "../ui/LiquidGlassVerticalNav";
import { deduplicatedFetch, invalidateApiCache } from "../../utils/apiCache";
const API = "/api";

const apiCall = async (endpoint, method = "GET", body = null, token = null) => {
  const isGet = method === "GET" && !body;

  const executeFetch = async () => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    let res;
    try {
      res = await fetch(`${API}${endpoint}`, { method, headers, body: body ? JSON.stringify(body) : null });
    } catch (netErr) {
      throw { status: 0, message: "Cannot connect to server. Make sure the backend is running on port 5001.", data: {} };
    }
    let data;
    try { data = await res.json(); }
    catch { throw { status: res.status, message: `Server error (${res.status})`, data: {} }; }
    if (!res.ok) {
      const publicAuthRoutes = ["/auth/login", "/auth/login-admin", "/auth/admin-login", "/auth/company/branding-lookup", "/auth/portal-sso"];
      if (res.status === 401 && !publicAuthRoutes.includes(endpoint)) {
        invalidateApiCache();
        localStorage.removeItem("ams_token");
        localStorage.removeItem("ams_user");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("ams-auth-expired"));
        }
      }
      throw { status: res.status, message: data.msg || `Error ${res.status}`, data };
    }
    return data;
  };

  if (!isGet) {
    invalidateApiCache();
    return executeFetch();
  }

  const cacheKey = `${endpoint}_${token || ""}`;
  return deduplicatedFetch(cacheKey, executeFetch, 2500);
};

// ─── RIPPLE EFFECT ────────────────────────────────────────────────────────────
const addRipple = (e) => {
  const btn = e.currentTarget;
  const ripple = document.createElement("span");
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  ripple.style.cssText = `
    width:${size}px; height:${size}px;
    left:${e.clientX - rect.left - size / 2}px;
    top:${e.clientY - rect.top - size / 2}px;
  `;
  ripple.className = "ripple";
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 500);
};

// ─── DEVICE FINGERPRINT ───────────────────────────────────────────────────────
const getDeviceId = () => {
  const saved = localStorage.getItem("ams_device_id");
  if (saved) return saved;
  const raw = [
    screen.width + "x" + screen.height,
    screen.colorDepth || "",
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || "",
    navigator.deviceMemory || "",
    navigator.platform || "",
  ].join("|");
  // Simple hash
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) - hash) + raw.charCodeAt(i);
    hash |= 0;
  }
  const id = Math.abs(hash).toString(36) + Date.now().toString(36);
  localStorage.setItem("ams_device_id", id);
  return id;
};

const getTodayStr = () => { const n = new Date(); const ist = new Date(n.getTime() + (5.5 * 60 * 60 * 1000)); return ist.toISOString().split('T')[0]; };
const getTimeStr = () => { const n = new Date(); const ist = new Date(n.getTime() + (5.5 * 60 * 60 * 1000)); return `${String(ist.getUTCHours()).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')}`; };
const fmtDate = (d) => { if (!d) return "—"; return new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); };
const fmtTime = (t) => { if (!t) return "—"; const [h, m] = t.split(":"); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`; };
const fmtRelativeTime = (t) => {
  if (!t) return "Just now";
  try {
    const str = String(t);
    const d = new Date(str.includes('T') ? str : (str.includes(' ') ? str.replace(' ', 'T') : str + 'T00:00:00'));
    if (isNaN(d.getTime())) return t;
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 172800) return "Yesterday";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch {
    return t;
  }
};

// ─── OPTIMIZED SHARED PDF REPORT GENERATOR ───────────────────────────────────
let _pdfLibsPromise = null;
const loadPdfLibs = () => {
  if (!_pdfLibsPromise) {
    _pdfLibsPromise = Promise.all([
      import("jspdf"),
      import("jspdf-autotable")
    ]).then(([jspdfMod, autoTableMod]) => ({
      jsPDF: jspdfMod.jsPDF,
      autoTable: autoTableMod.default || autoTableMod
    })).catch((err) => {
      _pdfLibsPromise = null;
      throw err;
    });
  }
  return _pdfLibsPromise;
};

const sanitizePdfText = (val, fallback = "—") => {
  const cleaned = String(val ?? "")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
};

const formatPdfTime = (t) => {
  if (!t || typeof t !== "string" || !t.includes(":")) return "—";
  const [hStr, mStr] = t.split(":");
  const hr = parseInt(hStr, 10);
  const mn = parseInt(mStr, 10);
  if (Number.isNaN(hr) || Number.isNaN(mn)) return "—";
  const h12 = hr > 12 ? hr - 12 : hr || 12;
  return `${h12}:${String(mn).padStart(2, "0")} ${hr >= 12 ? "PM" : "AM"}`;
};

const calcPdfHours = (ci, co) => {
  if (!ci || !co || typeof ci !== "string" || typeof co !== "string" || !ci.includes(":") || !co.includes(":")) return "—";
  const [ih, im] = ci.split(":").map(Number);
  const [oh, om] = co.split(":").map(Number);
  if ([ih, im, oh, om].some(Number.isNaN)) return "—";
  const diff = (oh * 60 + om) - (ih * 60 + im);
  return diff > 0 ? `${Math.floor(diff / 60)}h ${diff % 60}m` : "—";
};

const downloadAttendancePDF = async ({ empData, records, monthStr, periodTitle, companyName }) => {
  try {
    const { jsPDF, autoTable } = await loadPdfLibs();
    const safeRecords = Array.isArray(records) ? records : [];
    const hasMonth = Boolean(monthStr && /^\d{4}-\d{2}$/.test(monthStr));
    const hasDay = Boolean(monthStr && /^\d{4}-\d{2}-\d{2}$/.test(monthStr));

    let periodLabel = periodTitle || "All Records";
    let filtered = safeRecords;
    if (hasDay) {
      filtered = safeRecords.filter(r => r?.date === monthStr);
      if (!periodTitle) periodLabel = fmtDate(monthStr);
    } else if (hasMonth) {
      const [yr, mo] = monthStr.split("-");
      filtered = safeRecords.filter(r => r?.date && r.date.startsWith(monthStr));
      if (!periodTitle) periodLabel = `${MONTHS[parseInt(mo, 10) - 1] || mo} ${yr}`;
    }

    const present = filtered.filter(a => a.status === "Present").length;
    const late = filtered.filter(a => a.status === "Late").length;
    const halfDay = filtered.filter(a => a.status === "Half Day").length;
    const absent = filtered.filter(a => a.status === "Absent").length;
    const onLeave = filtered.filter(a => a.status === "On Leave").length;
    const total = filtered.length;
    const rate = total ? Math.round(((present + late + halfDay * 0.5) / total) * 100) : 0;

    const orgName = sanitizePdfText(companyName, "AttendOS");
    const isAll = empData?.id === "ALL";
    const empName = sanitizePdfText(empData?.name, isAll ? "All Employees" : "Employee");
    const empId = sanitizePdfText(empData?.id, "—");
    const empDept = sanitizePdfText(empData?.department, "—");
    const safePeriodLabel = sanitizePdfText(periodLabel, "All Records");

    const doc = new jsPDF({ orientation: isAll ? "landscape" : "portrait", unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 36;

    // Top brand accent strip
    doc.setFillColor(194, 81, 45);
    doc.rect(0, 0, pageW, 6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(194, 81, 45);
    doc.text(orgName, margin, 40);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(92, 87, 79);
    doc.text(`Attendance Report - ${safePeriodLabel}`, margin, 57);

    doc.setFontSize(9);
    doc.text(`Generated: ${sanitizePdfText(new Date().toLocaleString("en-IN"), "")}`, pageW - margin, 40, { align: "right" });

    // Info card
    doc.setFillColor(241, 237, 230);
    doc.roundedRect(margin, 72, pageW - margin * 2, 46, 6, 6, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(30, 29, 26);
    doc.text(empName, margin + 14, 92);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(68, 64, 58);
    const metaText = isAll
      ? `Scope: All Employees  |  Period: ${safePeriodLabel}  |  Records: ${total}`
      : `ID: ${empId}  |  Department: ${empDept}  |  Period: ${safePeriodLabel}`;
    doc.text(metaText, margin + 14, 108);

    // Summary KPI cards
    const summaryItems = [
      { label: "Present", val: present, color: [45, 125, 105] },
      { label: "Late", val: late, color: [181, 115, 34] },
      { label: "Half Day", val: halfDay, color: [194, 81, 45] },
      { label: "Absent", val: absent, color: [188, 67, 61] },
      { label: "On Leave", val: onLeave, color: [120, 100, 82] },
      { label: "Total Days", val: total, color: [30, 29, 26] },
      { label: "Rate", val: `${rate}%`, color: [194, 81, 45] },
    ];
    const gap = 8;
    const boxW = (pageW - margin * 2 - gap * (summaryItems.length - 1)) / summaryItems.length;
    const boxY = 132;
    summaryItems.forEach((item, idx) => {
      const bx = margin + idx * (boxW + gap);
      doc.setFillColor(250, 248, 244);
      doc.setDrawColor(220, 215, 205);
      doc.roundedRect(bx, boxY, boxW, 44, 5, 5, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.setTextColor(...item.color);
      doc.text(String(item.val), bx + boxW / 2, boxY + 21, { align: "center" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(102, 96, 87);
      doc.text(item.label.toUpperCase(), bx + boxW / 2, boxY + 35, { align: "center" });
    });

    // Rate progress bar
    const barY = 190;
    doc.setFillColor(229, 224, 215);
    doc.roundedRect(margin, barY, pageW - margin * 2, 7, 3, 3, "F");
    if (rate > 0) {
      doc.setFillColor(194, 81, 45);
      doc.roundedRect(margin, barY, ((pageW - margin * 2) * Math.min(rate, 100)) / 100, 7, 3, 3, "F");
    }

    // Records table
    const sorted = [...filtered].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const head = isAll
      ? [["Employee", "ID", "Department", "Date", "Check In", "Check Out", "Lunch In", "Hours", "Status"]]
      : [["Date", "Check In", "Check Out", "Lunch In", "Hours", "Status"]];
    const statusColIdx = isAll ? 8 : 5;

    const body = sorted.length > 0
      ? sorted.map(r => {
          const hrs = calcPdfHours(r.checkIn, r.checkOut);
          const dateTxt = r.date ? sanitizePdfText(fmtDate(r.date), r.date) : "—";
          return isAll
            ? [
                sanitizePdfText(r.employeeName),
                sanitizePdfText(r.employeeId),
                sanitizePdfText(r.department),
                dateTxt,
                formatPdfTime(r.checkIn),
                formatPdfTime(r.checkOut),
                formatPdfTime(r.lunchIn),
                hrs,
                sanitizePdfText(r.status)
              ]
            : [
                dateTxt,
                formatPdfTime(r.checkIn),
                formatPdfTime(r.checkOut),
                formatPdfTime(r.lunchIn),
                hrs,
                sanitizePdfText(r.status)
              ];
        })
      : [[{ content: "No attendance records found for the selected period.", colSpan: isAll ? 9 : 6, styles: { halign: "center", textColor: [120, 114, 104], cellPadding: 20 } }]];

    const statusColors = {
      Present: [34, 102, 86],
      Late: [143, 86, 17],
      "Half Day": [156, 63, 32],
      Absent: [154, 45, 39],
      "On Leave": [120, 90, 68]
    };

    autoTable(doc, {
      startY: 212,
      margin: { left: margin, right: margin, bottom: 42 },
      head,
      body,
      headStyles: { fillColor: [194, 81, 45], textColor: 255, fontSize: 8.5, fontStyle: "bold" },
      bodyStyles: { fontSize: 8.2, textColor: [30, 29, 26] },
      alternateRowStyles: { fillColor: [247, 244, 238] },
      styles: { cellPadding: 5.5, lineColor: [230, 225, 216], lineWidth: 0.5, overflow: "linebreak" },
      didParseCell: (data) => {
        if (data.section === "body" && sorted.length > 0 && data.column.index === statusColIdx) {
          const c = statusColors[data.cell.raw];
          if (c) {
            data.cell.styles.textColor = c;
            data.cell.styles.fontStyle = "bold";
          }
        }
      }
    });

    // Accurate "Page X of Y" footer on every page
    const totalPages = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(130, 124, 114);
      doc.text(`${orgName}  |  Attendance Portal  |  Confidential`, margin, pageH - 18);
      doc.text(`Page ${p} of ${totalPages}`, pageW - margin, pageH - 18, { align: "right" });
    }

    const safeFileName = `Attendance_${empName.replace(/[^a-zA-Z0-9_-]+/g, "_")}_${safePeriodLabel.replace(/[^a-zA-Z0-9_-]+/g, "_")}.pdf`;
    try {
      doc.save(safeFileName);
    } catch {
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = safeFileName;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1500);
    }
    return { ok: true };
  } catch (err) {
    console.error("PDF generation failed:", err);
    return { ok: false, error: err?.message || "Failed to generate PDF" };
  }
};
const calcHours = (ci, co) => { if (!ci || !co) return ""; const [ih, im] = ci.split(":").map(Number); const [oh, om] = co.split(":").map(Number); const d = (oh * 60 + om) - (ih * 60 + im); return d > 0 ? `${Math.floor(d / 60)}h ${d % 60}m` : ""; };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// ─── SVG ICONS ───────────────────────────────────────────────────────────────
const Ic = ({ n, s = 18, c = "currentColor" }) => {
  const P = {
    home: <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><polyline points="12 6 12 12 16 14" /></>,
    cal: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
    users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
    out: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
    ok: <polyline points="20 6 9 17 4 12" />,
    x: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
    edit: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></>,
    search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
    bell: <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
    hist: <><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-5" /></>,
    info: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></>,
    doc: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>,
    plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
    trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>,
    lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
    eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
    eyeoff: <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></>,
    key: <><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></>,
    spin2: <><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 0-.49-5.5" /></>,
    sun: <><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></>,
    moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
    gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>,
    wifi: <><path d="M5 12.55a11 11 0 0 1 14.08 0" /><path d="M1.42 9a16 16 0 0 1 21.16 0" /><path d="M8.53 16.11a6 6 0 0 1 6.95 0" /><circle cx="12" cy="20" r="1" /></>,
    briefcase: <><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>,
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{P[n]}</svg>;
};

const DAILY_QUOTES = [
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "Quality is not an act, it is a habit. Show up every day with passion.", author: "Aristotle" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Consistency is what transforms average into excellence.", author: "Tony Robbins" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "Your dedication today determines your achievement tomorrow.", author: "Ralph Marston" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
];

// ─── THEME CSS ────────────────────────────────────────────────────────────────
const CSS = (dk) => `
:root {
  --bg:     ${dk ? "#242320" : "#ede9e2"};
  --bg2:    ${dk ? "#1d1c1a" : "#e3ded5"};
  --card:   ${dk ? "#282724" : "#f1ede6"};
  --card2:  ${dk ? "#1f1e1b" : "#e5e0d7"};
  --bright: ${dk ? "#32302c" : "#faf8f4"};
  --bdr:    ${dk ? "rgba(245,242,235,0.08)" : "rgba(30,29,26,0.07)"};
  --bdr2:   ${dk ? "rgba(245,242,235,0.16)" : "rgba(30,29,26,0.14)"};
  --txt:    ${dk ? "#f5f2eb" : "#1e1d1a"};
  --txt2:   ${dk ? "#d9d3c8" : "#44403a"};
  --txt3:   ${dk ? "#b0aa9f" : "#666057"};
  --ac:     ${dk ? "#e58362" : "#cd633f"};
  --acl:    ${dk ? "#f4a488" : "#df825d"};
  --acg:    ${dk ? "rgba(229,131,98,0.22)" : "rgba(205,99,63,0.18)"};
  --acg2:   ${dk ? "rgba(229,131,98,0.11)" : "rgba(205,99,63,0.09)"};
  --gr:     ${dk ? "#64c6ad" : "#2d7d69"};
  --grd:    ${dk ? "rgba(100,198,173,0.15)" : "rgba(45,125,105,0.11)"};
  --grb:    ${dk ? "rgba(100,198,173,0.30)" : "rgba(45,125,105,0.24)"};
  --ye:     ${dk ? "#eeb868" : "#b57322"};
  --yed:    ${dk ? "rgba(238,184,104,0.15)" : "rgba(181,115,34,0.11)"};
  --yeb:    ${dk ? "rgba(238,184,104,0.30)" : "rgba(181,115,34,0.24)"};
  --re:     ${dk ? "#f28e88" : "#bc433d"};
  --red:    ${dk ? "rgba(242,142,136,0.14)" : "rgba(188,67,61,0.10)"};
  --reb:    ${dk ? "rgba(242,142,136,0.30)" : "rgba(188,67,61,0.24)"};
  --sh:     ${dk ? "8px 8px 18px #151412, -7px -7px 16px #35332f" : "8px 8px 18px #cbc6bc, -8px -8px 18px #ffffff"};
  --sh-sm:  ${dk ? "4px 4px 10px #161513, -4px -4px 9px #34322e" : "4px 4px 10px #ccc7bd, -4px -4px 10px #ffffff"};
  --sh2:    ${dk ? "14px 14px 28px #12110f, -11px -11px 24px #383631" : "14px 14px 30px #c4bfb4, -14px -14px 30px #ffffff"};
  --in:     ${dk ? "inset 4px 4px 9px #161513, inset -3px -3px 8px #33312d" : "inset 4px 4px 9px #cbc6bc, inset -4px -4px 9px #ffffff"};
  --in-sm:  ${dk ? "inset 2px 2px 5px #161513, inset -2px -2px 5px #33312d" : "inset 2px 2px 5px #cbc6bc, inset -2px -2px 5px #ffffff"};
  --font-display: 'Bricolage Grotesque', 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  --r: 24px; --rs: 16px; --rx: 12px;
}
* { box-sizing: border-box; }
body {
  background: var(--bg);
  color: var(--txt);
  font-family: 'DM Sans', ui-sans-serif, system-ui, sans-serif;
  margin: 0;
  transition: background .35s ease, color .35s ease;
}
h1, h2, h3, h4, h5, h6, .tb-name, .hero-name, .ph-t, .l-title, .l-logo-name, .m-title, .card-title, .ftitle, .today-ttl, .empty-title {
  font-family: var(--font-display);
}
div, span, p, h1, h2, h3, h4, h5, h6 { color: inherit; }

html { scroll-behavior:smooth; height:100%; }
#root { min-height:100vh; display:flex; flex-direction:column; width: 100%; }
::-webkit-scrollbar { width:5px; height:5px; }
::-webkit-scrollbar-track { background:transparent; }
::-webkit-scrollbar-thumb { background:var(--bdr2); border-radius:10px; }
::-webkit-scrollbar-thumb:hover { background:var(--ac); }

/* ── TOPBAR ── */
.topbar {
  position:fixed; top:0; left:0; right:0; z-index:200; height:66px;
  background:${dk ? "rgba(36,35,32,0.86)" : "rgba(237,233,226,0.84)"};
  backdrop-filter:saturate(1.35) blur(16px); -webkit-backdrop-filter:saturate(1.35) blur(16px);
  border-bottom:1px solid var(--bdr);
  display:flex; align-items:center; justify-content:space-between; padding:0 24px;
  box-shadow:${dk ? "0 8px 26px rgba(10,9,8,0.42)" : "0 8px 24px rgba(164,158,148,0.22)"};
}
.tb-brand { display:flex; align-items:center; gap:10px; }
.tb-logo { width:42px; height:42px; border-radius:14px; display:flex; align-items:center; justify-content:center; overflow:hidden; background:var(--card); box-shadow:var(--sh-sm); flex-shrink:0; transition:transform .3s cubic-bezier(.34,1.56,.64,1); }
.tb-logo:hover { transform:scale(1.06) rotate(-2deg); }
.tb-logo.has-bg { background:linear-gradient(135deg,var(--ac),var(--acl)); color:#fff; border:none; box-shadow:0 6px 18px var(--acg); }
.tb-logo img { width:100%; height:100%; object-fit:cover; }
.tb-name { font-size:18px; font-weight:700; letter-spacing:-0.03em; }
.tb-right { display:flex; align-items:center; gap:8px; }
.icon-btn { width:38px; height:38px; border-radius:14px; border:1px solid var(--bdr); background:var(--card); box-shadow:var(--sh-sm); display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all .22s cubic-bezier(.34,1.56,.64,1); color:var(--txt2); position:relative; overflow:hidden; }
.icon-btn:hover { background:var(--bright); color:var(--ac); transform:translateY(-1px) scale(1.05); box-shadow:var(--sh); }
.icon-btn:active { transform:scale(0.94); box-shadow:var(--in-sm); }
.tb-user { display:flex; align-items:center; gap:8px; padding:4px 10px; border-radius:14px; border:1px solid var(--bdr); background:var(--card); box-shadow:var(--sh-sm); cursor:pointer; transition:all .22s cubic-bezier(.34,1.56,.64,1); line-height:1.2; }
.tb-user:hover { background:var(--bright); transform:translateY(-1px); box-shadow:var(--sh); }
.tb-user:active { transform:scale(0.97); box-shadow:var(--in-sm); }
.tb-av { width:28px; height:28px; border-radius:50%; background:var(--card2); box-shadow:var(--in-sm); display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; color:var(--txt2); }
.tb-uname { font-size:12px; font-weight:700; color:var(--txt); }
.tb-urole { font-size:9px; color:var(--txt3); font-family:'IBM Plex Mono',monospace; opacity:0.9; }

/* ── DROP MENU ── */
.drop-wrap { position:relative; }
.drop-panel { position:absolute; top:calc(100% + 10px); right:0; width:220px; background:var(--card); border:1px solid var(--bdr); border-radius:20px; box-shadow:var(--sh2); overflow:hidden; z-index:300; animation:nmModalPop .26s cubic-bezier(.34,1.56,.64,1); transform-origin:top right; }
.drop-item { display:flex; align-items:center; gap:10px; padding:12px 16px; font-size:13px; font-weight:700; color:var(--txt2); cursor:pointer; transition:all .18s cubic-bezier(.34,1.56,.64,1); }
.drop-item:hover { background:var(--card2); color:var(--txt); padding-left:20px; }
.drop-item.red:hover { background:var(--red); color:var(--re); padding-left:20px; }
.drop-sep { height:1px; background:var(--bdr); margin:4px 0; }
.drop-head { padding:16px 16px 14px; border-bottom:1px solid var(--bdr); background:var(--card2); }
.drop-dn { font-size:13px; font-weight:800; }
.drop-de { font-size:11px; color:var(--txt3); font-family:'IBM Plex Mono',monospace; margin-top:2px; }

/* ── MAIN ── */
.page-wrap {
  min-height:100vh;
  width:100%;
  padding-top:66px;
  background:${dk
    ? "radial-gradient(ellipse 80% 50% at 8% 0%, rgba(229,131,98,0.06), transparent 60%), radial-gradient(ellipse 65% 45% at 95% 15%, rgba(100,198,173,0.05), transparent 60%), var(--bg)"
    : "radial-gradient(ellipse 80% 50% at 8% 0%, rgba(205,99,63,0.07), transparent 60%), radial-gradient(ellipse 65% 45% at 95% 15%, rgba(45,125,105,0.06), transparent 60%), var(--bg)"};
  position:relative;
}
.sidebar {
  position:fixed;
  top:66px;
  left:0;
  width:230px;
  height:calc(100vh - 66px);
  background:var(--bg);
  border-right:1px solid var(--bdr);
  box-shadow:${dk ? "6px 0 22px rgba(10,9,8,0.34)" : "6px 0 20px rgba(180,174,164,0.22)"};
  display:flex; flex-direction:column; padding:14px 10px;
  z-index:100;
  overflow-y:auto;
  overflow-x:hidden;
}
@media (max-width:900px) { .sidebar { display:none; } }
.centered {
  margin-left:230px;
  width:calc(100% - 230px);
  padding:26px 28px 40px;
  min-height:calc(100vh - 66px);
  display:flex;
  flex-direction:column;
  align-items:center;
}
.centered > .page {
  width:100%;
  max-width:1200px;
}

/* Sidebar top subtle rim */
.sidebar::before {
  content:'';
  position:absolute;
  top:0; left:0; right:0;
  height:1px;
  background:${dk
    ? "linear-gradient(90deg,transparent,rgba(245,242,235,0.12),transparent)"
    : "linear-gradient(90deg,transparent,rgba(255,255,255,0.95),transparent)"};
  pointer-events:none;
}
.sb-tab {
  display:flex;
  align-items:center;
  gap:10px;
  padding:10px 14px;
  border-radius:9999px;
  cursor:pointer;
  font-size:13px;
  font-weight:700;
  color:var(--txt3);
  border:none;
  background:none;
  font-family:'DM Sans',sans-serif;
  transition:color .2s, transform .22s cubic-bezier(.34,1.56,.64,1), background .2s;
  text-align:left;
  width:100%;
  position:relative;
  z-index:1;
  white-space:nowrap;
  margin-bottom:3px;
  letter-spacing:.01em;
}
.sb-tab:hover {
  color:var(--txt);
  background:${dk ? "rgba(245,242,235,0.05)" : "rgba(205,99,63,0.07)"};
  transform:translateX(3px);
}
.sb-tab:active { transform:scale(0.96) translateX(2px); }
.sb-tab.on { color:var(--ac); }
.sb-tab.on svg { stroke:var(--ac); transform:scale(1.06); transition:transform .25s cubic-bezier(.34,1.56,.64,1); }
.sb-pill {
  position:absolute;
  left:8px;
  right:8px;
  border-radius:9999px;
  background:${dk
    ? "linear-gradient(135deg, rgba(229,131,98,0.20) 0%, rgba(100,198,173,0.09) 100%)"
    : "linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(205,99,63,0.12) 100%)"};
  backdrop-filter:blur(16px);
  -webkit-backdrop-filter:blur(16px);
  border:1px solid ${dk ? "rgba(229,131,98,0.34)" : "rgba(205,99,63,0.26)"};
  box-shadow:${dk
    ? "4px 4px 12px rgba(10,9,8,0.45), inset 0 1px 1px rgba(255,255,255,0.16)"
    : "4px 4px 12px rgba(186,180,168,0.45), -3px -3px 8px rgba(255,255,255,0.9), inset 0 1px 1px rgba(255,255,255,0.95)"};
  transition:top 0.52s cubic-bezier(0.34, 1.56, 0.64, 1), height 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
  pointer-events:none;
  z-index:0;
  height:42px;
}
.sb-sep {
  height:1px;
  background:var(--bdr);
  margin:8px 6px;
  position:relative;
  z-index:1;
  border-radius:99px;
}

@media (min-width:769px) {
  .bnav { display:none !important; }
}
@media (max-width:900px) {
  .sidebar { display:none !important; }
  .centered {
    margin-left:0 !important;
    width:100% !important;
    padding:12px 10px 90px !important;
    align-items:stretch !important;
  }
  .centered > .page {
    width:100% !important;
    max-width:100% !important;
  }
  .hero-grid-row { grid-template-columns:1fr !important; gap:12px !important; }
  .analytics-3col-row { grid-template-columns:1fr !important; gap:12px !important; }
  .stats-row { grid-template-columns:repeat(2,1fr) !important; gap:10px !important; }
  .stats-row.emp-stats-row > div:nth-child(5) { grid-column:span 2 !important; }
  .bottom-sparkline-row { grid-template-columns:repeat(2,1fr) !important; gap:10px !important; }
  .hide-mobile { display:none !important; }
  th, td { padding:8px 6px !important; font-size:11px !important; }
  .ph-t { font-size:20px !important; }
  .ph-s { font-size:12px !important; }
  .hero { padding:20px 16px !important; border-radius:20px !important; }
  .hero-row { grid-template-columns:repeat(2,1fr) !important; gap:8px !important; }
  .fgrid { grid-template-columns:1fr !important; }
}
@media (max-width:500px) {
  .tb-search { min-width: 0 !important; }
  .topbar { padding:0 10px !important; }
  .tb-logo { width:36px !important; height:36px !important; }
  .tb-name { font-size:15px !important; }
  .global-search-wrap { margin: 0 6px !important; }
  .bottom-sparkline-row { grid-template-columns:repeat(2,1fr) !important; gap:8px !important; }
  .bottom-sparkline-row > div { padding:12px 10px !important; }
}

/* ── GLOBAL SEARCH RESPONSIVE ── */
.tb-brand { flex-shrink: 0; }
.tb-right { flex-shrink: 0; }
.global-search-wrap { flex-shrink: 1; flex-grow: 1; min-width: 0; }
.search-kb-hint { display: inline-block; }
@media (max-width:480px) {
  .search-kb-hint { display: none !important; }
  .search-dropdown {
    position: fixed !important;
    left: 10px !important;
    right: 10px !important;
    top: 66px !important;
    width: auto !important;
    border-radius: 16px !important;
    max-height: 60vh !important;
    overflow-y: auto !important;
    z-index: 9999 !important;
  }
}

/* ── NOTIFICATION CENTER ── */
@keyframes notifPulse {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(205,99,63,0.65); }
  70% { transform: scale(1.08); box-shadow: 0 0 0 7px rgba(205,99,63,0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(205,99,63,0); }
}
.notif-badge-pulse {
  animation: notifPulse 2.2s infinite cubic-bezier(0.4, 0, 0.6, 1);
}
.notif-item {
  transition: transform 0.22s cubic-bezier(.34,1.56,.64,1), box-shadow 0.2s ease;
}
.notif-item:hover {
  transform: translateX(4px);
}

/* ── BOTTOM NAV ── */
.bnav {
  position:fixed; bottom:0; left:0; right:0; z-index:200; height:74px;
  background:${dk ? "rgba(36,35,32,0.92)" : "rgba(237,233,226,0.92)"};
  backdrop-filter:saturate(1.4) blur(20px); -webkit-backdrop-filter:saturate(1.4) blur(20px);
  border-top:1px solid var(--bdr);
  display:flex; align-items:center; justify-content:center; padding:0 12px 8px;
  box-shadow:${dk ? "0 -10px 28px rgba(10,9,8,0.42)" : "0 -10px 26px rgba(176,170,158,0.28)"};
}
.bn-tab { flex:1; max-width:110px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; padding:8px 4px; border-radius:var(--rs); cursor:pointer; font-size:9px; font-weight:800; color:var(--txt3); letter-spacing:.04em; text-transform:uppercase; transition:all .24s cubic-bezier(.34,1.56,.64,1); background:none; border:none; font-family:'DM Sans',sans-serif; }
.bn-tab:hover { color:var(--txt); transform:translateY(-2px); }
.bn-tab:active { transform:scale(0.91); }
.bn-tab.on { color:var(--ac); }
.bn-tab.on svg { stroke:var(--ac); }
.bn-icon { display:flex; align-items:center; justify-content:center; width:40px; height:40px; border-radius:14px; transition:all .36s cubic-bezier(0.34, 1.56, 0.64, 1); position:relative; }
.bn-tab.on .bn-icon {
  background:${dk ? "linear-gradient(135deg, rgba(229,131,98,0.25), rgba(100,198,173,0.14))" : "linear-gradient(135deg, #ffffff, rgba(205,99,63,0.12))"};
  box-shadow:${dk ? "0 6px 16px rgba(10,9,8,0.45), inset 0 1px 0 rgba(255,255,255,0.15)" : "0 6px 14px rgba(180,174,164,0.48), inset 0 1px 0 rgba(255,255,255,0.95)"};
  transform:translateY(-6px) scale(1.12);
  border:1px solid ${dk ? "rgba(229,131,98,0.34)" : "rgba(205,99,63,0.24)"};
}
.bn-tab.on .bn-icon::after { display:none; }

/* ── HERO ── */
.hero {
  border-radius:28px; padding:32px 28px 28px; margin-bottom:18px;
  background:${dk
    ? "linear-gradient(135deg, #3c2b25 0%, #2f2a26 48%, #213731 100%)"
    : "linear-gradient(135deg, #dd8764 0%, #cd6944 48%, #3a8572 100%)"};
  position:relative; overflow:hidden;
  border:1px solid ${dk ? "rgba(245,242,235,0.08)" : "rgba(255,255,255,0.25)"};
  box-shadow:${dk ? "12px 12px 28px #141311, -8px -8px 20px #33312d" : "10px 10px 26px rgba(176,162,148,0.45), -6px -6px 18px rgba(255,255,255,0.7)"};
}
.hero::before { content:''; position:absolute; top:-90px; right:-70px; width:280px; height:280px; border:1.5px dashed rgba(255,255,255,0.22); border-radius:50%; animation:nmOrbitSpin 28s linear infinite; pointer-events:none; }
.hero::after { content:''; position:absolute; bottom:-70px; left:8%; width:200px; height:200px; background:rgba(255,255,255,0.09); border-radius:50%; animation:heroPulse 7s ease-in-out infinite; animation-delay:-3s; pointer-events:none; }
.hero-shine { position:absolute; top:0; left:-100%; width:55%; height:100%; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.12),transparent); animation:heroShine 5.5s ease-in-out infinite; pointer-events:none; }
.hero-greet { font-size:13px; color:rgba(255,255,255,0.88); font-weight:700; margin-bottom:6px; position:relative; display:flex; align-items:center; gap:6px; }
.hero-name { font-size:30px; font-weight:700; color:#fff; letter-spacing:-0.04em; margin-bottom:24px; position:relative; text-shadow:0 2px 14px rgba(0,0,0,0.12); }
.hero-row { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; position:relative; }
.hero-box { background:rgba(255,255,255,0.16); backdrop-filter:blur(14px); border-radius:18px; padding:16px 10px; text-align:center; border:1px solid rgba(255,255,255,0.22); transition:transform .26s cubic-bezier(.34,1.56,.64,1),background .2s; }
.hero-box:hover { background:rgba(255,255,255,0.24); transform:translateY(-3px) scale(1.02); }
.hero-val { font-size:24px; font-weight:700; color:#fff; font-family:'IBM Plex Mono',monospace; line-height:1; }
.hero-lbl { font-size:9px; color:rgba(255,255,255,0.82); font-weight:700; text-transform:uppercase; letter-spacing:.08em; margin-top:6px; }
@keyframes heroPulse { 0%,100% { transform:scale(1); opacity:0.9; } 50% { transform:scale(1.09); opacity:0.55; } }
@keyframes heroShine { 0% { left:-100%; } 55%,100% { left:210%; } }

/* ── CARDS (NEUMORPHIC TACTILE) ── */
.card { background:var(--card); border:1px solid var(--bdr); border-radius:var(--r); padding:24px; margin-bottom:20px; box-shadow:var(--sh); transition:transform .28s cubic-bezier(.34,1.56,.64,1), box-shadow .28s ease, border-color .25s ease; }
.card:hover { border-color:var(--bdr2); box-shadow:var(--sh2); transform:translateY(-2px); }
.card-sm { background:var(--card); border:1px solid var(--bdr); border-radius:var(--r); overflow:hidden; margin-bottom:20px; box-shadow:var(--sh); transition:transform .28s cubic-bezier(.34,1.56,.64,1), box-shadow .28s ease; }
.card-sm:hover { border-color:var(--bdr2); box-shadow:var(--sh2); transform:translateY(-2px); }
.card-head { padding:18px 22px; border-bottom:1px solid var(--bdr); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; background:var(--card2); }
.card-title { font-size:15px; font-weight:700; letter-spacing:-0.015em; }
.today-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; flex-wrap:wrap; gap:8px; }
.today-ttl { font-size:16px; font-weight:700; }
.today-sub { font-size:12px; color:var(--txt2); margin-top:2px; }
.timebox-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px; }
.timebox { background:var(--card2); border:1px solid var(--bdr); border-radius:var(--rs); padding:16px; text-align:center; box-shadow:var(--in-sm); }
.timebox-lbl { font-size:10px; font-weight:800; color:var(--txt3); text-transform:uppercase; letter-spacing:.08em; margin-bottom:8px; }
.timebox-val { font-size:24px; font-weight:700; font-family:'IBM Plex Mono',monospace; letter-spacing:-0.02em; line-height:1; }
.timebox-hint { font-size:11px; color:var(--txt3); margin-top:5px; }
.btn-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.big-btn { width:100%; padding:15px; border-radius:9999px; border:none; cursor:pointer; font-family:'DM Sans',sans-serif; font-size:15px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:8px; transition:all .26s cubic-bezier(.34,1.56,.64,1); }
.big-btn:disabled { opacity:.38; cursor:not-allowed; transform:none !important; }
.btn-in  { background:linear-gradient(135deg,#38957e,#266b59); color:#fff; box-shadow:0 8px 20px rgba(45,125,105,0.28); }
.btn-in:hover:not(:disabled)  { transform:translateY(-2px) scale(1.015); box-shadow:0 12px 28px rgba(45,125,105,0.36); }
.btn-in:active:not(:disabled) { transform:scale(0.97); }
.btn-out { background:linear-gradient(135deg,#d9645c,#b43e37); color:#fff; box-shadow:0 8px 20px rgba(188,67,61,0.28); }
.btn-out:hover:not(:disabled) { transform:translateY(-2px) scale(1.015); box-shadow:0 12px 28px rgba(188,67,61,0.36); }
.btn-out:active:not(:disabled) { transform:scale(0.97); }

/* ── STATS ── */
.stats-row { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:20px; }
.stat-box { background:var(--card); border:1px solid var(--bdr); border-radius:var(--r); padding:22px 16px; text-align:center; box-shadow:var(--sh); transition:transform .28s cubic-bezier(.34,1.56,.64,1),box-shadow .28s ease; }
.stat-box:hover { transform:translateY(-4px); box-shadow:var(--sh2); }
.stat-box:hover .stat-ico { transform:scale(1.1) rotate(-3deg); }
.stat-ico { width:40px; height:40px; border-radius:14px; box-shadow:var(--in-sm); display:flex; align-items:center; justify-content:center; margin:0 auto 10px; transition:transform .28s cubic-bezier(.34,1.56,.64,1); }
.stat-num { font-size:28px; font-weight:700; font-family:'IBM Plex Mono',monospace; line-height:1; letter-spacing:-0.03em; }
.stat-lbl { font-size:11px; font-weight:700; color:var(--txt2); margin-top:4px; text-transform:uppercase; letter-spacing:.04em; }

/* ── RATE BAR ── */
.rate-row { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
.rate-lbl { font-size:14px; font-weight:700; }
.rate-pct { font-size:20px; font-weight:700; font-family:'IBM Plex Mono',monospace; }
.bar { height:12px; background:var(--card2); border-radius:99px; overflow:hidden; box-shadow:var(--in-sm); }
.bar-fill { height:100%; border-radius:99px; transition:width .95s cubic-bezier(.34,1.56,.64,1); position:relative; overflow:hidden; }
.bar-fill::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.32),transparent); animation:heroShine 3.6s ease-in-out infinite; }
.rate-hint { font-size:12px; color:var(--txt2); margin-top:6px; }

/* ── TABLE ── */
.table-wrap { overflow-x:auto; }
table { width:100%; border-collapse:collapse; background:var(--card); }
thead { background:var(--card2); }
th { padding:14px 15px; text-align:left; font-size:10px; font-weight:800; color:var(--txt3); text-transform:uppercase; letter-spacing:.08em; white-space:nowrap; border-bottom:1px solid var(--bdr); }
td { padding:12px 15px; font-size:13px; border-top:1px solid var(--bdr); white-space:nowrap; color:var(--txt); }
tbody tr { transition:background .18s ease, transform .18s ease; animation:nmRowIn .32s ease both; }
tbody tr:nth-child(2) { animation-delay: 25ms; }
tbody tr:nth-child(3) { animation-delay: 50ms; }
tbody tr:nth-child(4) { animation-delay: 75ms; }
tbody tr:nth-child(5) { animation-delay: 100ms; }
tbody tr:hover td { background:${dk ? "rgba(229,131,98,0.06)" : "rgba(205,99,63,0.05)"}; }
.ec { display:flex; align-items:center; gap:8px; }
.av { width:32px; height:32px; border-radius:50%; background:var(--card2); box-shadow:var(--in-sm); display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:800; color:var(--txt2); flex-shrink:0; }
.av.fd { background:var(--red); color:var(--re); }
.en { font-weight:700; font-size:13px; }
.es { font-size:10px; color:var(--txt3); }
.mono { font-family:'IBM Plex Mono',monospace; font-size:11px; }

/* ── BADGES ── */
@keyframes bdgIn { from { opacity:0; transform:scale(0.85) translateY(2px); } to { opacity:1; transform:scale(1) translateY(0); } }
@keyframes bdgDot { 0%,100%{transform:scale(1);opacity:1;} 50%{transform:scale(1.45);opacity:0.45;} }
@keyframes barGrow { from { transform:scaleY(0); transform-origin:bottom; opacity:0.4; } to { transform:scaleY(1); transform-origin:bottom; opacity:1; } }
@keyframes donutSpin { from { transform:rotate(-90deg) scale(0.75); opacity:0; } to { transform:rotate(0deg) scale(1); opacity:1; } }

.bdg { display:inline-flex; align-items:center; gap:6px; padding:4px 12px 4px 10px; border-radius:99px; font-size:11px; font-weight:700; letter-spacing:.025em; white-space:nowrap; animation:bdgIn .26s cubic-bezier(.34,1.56,.64,1); transition:transform .2s cubic-bezier(.34,1.56,.64,1); position:relative; }
.bdg:hover { transform:scale(1.06); }
.bdg-dot { width:6px; height:6px; border-radius:50%; flex-shrink:0; animation:bdgDot 2.4s ease-in-out infinite; }

.b-p  { background:${dk ? "rgba(100,198,173,0.16)" : "rgba(45,125,105,0.12)"}; color:${dk ? "#76d4bc" : "#226656"}; border:1px solid ${dk ? "rgba(100,198,173,0.34)" : "rgba(45,125,105,0.28)"}; }
.b-p .bdg-dot  { background:var(--gr); }

.b-l  { background:${dk ? "rgba(238,184,104,0.16)" : "rgba(181,115,34,0.12)"}; color:${dk ? "#f3c77e" : "#8f5611"}; border:1px solid ${dk ? "rgba(238,184,104,0.34)" : "rgba(181,115,34,0.28)"}; }
.b-l .bdg-dot  { background:var(--ye); }

.b-hd { background:${dk ? "rgba(229,131,98,0.16)" : "rgba(205,99,63,0.12)"}; color:${dk ? "#f4a488" : "#9c3f20"}; border:1px solid ${dk ? "rgba(229,131,98,0.34)" : "rgba(205,99,63,0.28)"}; }
.b-hd .bdg-dot { background:var(--ac); }

.b-a  { background:${dk ? "rgba(242,142,136,0.16)" : "rgba(188,67,61,0.11)"}; color:${dk ? "#f7a39e" : "#9a2d27"}; border:1px solid ${dk ? "rgba(242,142,136,0.34)" : "rgba(188,67,61,0.26)"}; }
.b-a .bdg-dot  { background:var(--re); }

.b-ol { background:${dk ? "rgba(229,131,98,0.14)" : "rgba(205,99,63,0.10)"}; color:${dk ? "#f4a488" : "#9c3f20"}; border:1px solid ${dk ? "rgba(229,131,98,0.30)" : "rgba(205,99,63,0.24)"}; }
.b-ol .bdg-dot { background:var(--ac); }

.b-vc { background:${dk ? "rgba(100,198,173,0.14)" : "rgba(45,125,105,0.10)"}; color:${dk ? "#76d4bc" : "#226656"}; border:1px solid ${dk ? "rgba(100,198,173,0.30)" : "rgba(45,125,105,0.24)"}; }
.b-vc .bdg-dot { background:var(--gr); }

.b-pn { background:${dk ? "rgba(238,184,104,0.16)" : "rgba(181,115,34,0.12)"}; color:${dk ? "#f3c77e" : "#8f5611"}; border:1px solid ${dk ? "rgba(238,184,104,0.32)" : "rgba(181,115,34,0.26)"}; }
.b-pn .bdg-dot { background:var(--ye); }

.b-ap { background:${dk ? "rgba(100,198,173,0.16)" : "rgba(45,125,105,0.12)"}; color:${dk ? "#76d4bc" : "#226656"}; border:1px solid ${dk ? "rgba(100,198,173,0.32)" : "rgba(45,125,105,0.26)"}; }
.b-ap .bdg-dot { background:var(--gr); }

.b-rj { background:${dk ? "rgba(242,142,136,0.16)" : "rgba(188,67,61,0.11)"}; color:${dk ? "#f7a39e" : "#9a2d27"}; border:1px solid ${dk ? "rgba(242,142,136,0.32)" : "rgba(188,67,61,0.24)"}; }
.b-rj .bdg-dot { background:var(--re); }

.b-ac { background:${dk ? "rgba(100,198,173,0.16)" : "rgba(45,125,105,0.12)"}; color:${dk ? "#76d4bc" : "#226656"}; border:1px solid ${dk ? "rgba(100,198,173,0.32)" : "rgba(45,125,105,0.26)"}; }
.b-ac .bdg-dot { background:var(--gr); }

.b-fr { background:${dk ? "rgba(242,142,136,0.16)" : "rgba(188,67,61,0.11)"}; color:${dk ? "#f7a39e" : "#9a2d27"}; border:1px solid ${dk ? "rgba(242,142,136,0.32)" : "rgba(188,67,61,0.24)"}; }
.b-fr .bdg-dot { background:var(--re); }

.b-admin { background:var(--acg2); color:var(--ac); border:1px solid var(--acg); font-size:9px; padding:2px 8px; }

/* ── BUTTONS (TACTILE NEUMORPHIC) ── */
.btn { display:inline-flex; align-items:center; justify-content:center; gap:7px; padding:10px 18px; border-radius:9999px; font-family:'DM Sans',sans-serif; font-size:14px; font-weight:700; cursor:pointer; border:none; transition:all .24s cubic-bezier(.34,1.56,.64,1); position:relative; overflow:hidden; }
.btn::after { content:''; position:absolute; inset:0; background:rgba(255,255,255,0); transition:background .2s; border-radius:inherit; pointer-events:none; }
.btn:hover::after { background:rgba(255,255,255,0.08); }
.btn:active { transform:scale(0.96); }
.ripple { position:absolute; border-radius:50%; background:rgba(255,255,255,0.35); transform:scale(0); animation:rippleAnim .5s linear; pointer-events:none; }
@keyframes rippleAnim { to { transform:scale(4); opacity:0; } }
.btn-p { background:linear-gradient(135deg,var(--ac),var(--acl)); color:#fff; width:100%; box-shadow:0 7px 20px var(--acg); }
.btn-p:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 11px 28px var(--acg); }
.btn-p:active:not(:disabled) { transform:scale(0.97); }
.btn-p:disabled { opacity:.45; cursor:not-allowed; }
.btn-s { background:var(--card); color:var(--txt); border:1px solid var(--bdr); box-shadow:var(--sh-sm); }
.btn-s:hover { background:var(--bright); transform:translateY(-1px); box-shadow:var(--sh); }
.btn-s:active { box-shadow:var(--in-sm); }
.btn-d { background:var(--red); color:var(--re); border:1px solid var(--reb); }
.btn-d:hover { filter:brightness(1.06); transform:translateY(-1px); }
.btn-g { background:var(--grd); color:var(--gr); border:1px solid var(--grb); }
.btn-g:hover { filter:brightness(1.06); transform:translateY(-1px); }
.btn-y { background:var(--yed); color:var(--ye); border:1px solid var(--yeb); }
.btn-sm { padding:6px 13px; font-size:12px; border-radius:9999px; }
.btn-xs { padding:4px 10px; font-size:11px; border-radius:9999px; }

/* ── FORM (INSET NEUMORPHIC WELLS) ── */
.fcard { background:var(--card); border:1px solid var(--bdr); border-radius:var(--r); padding:26px; margin-bottom:20px; box-shadow:var(--sh); transition:all .26s cubic-bezier(.34,1.56,.64,1); }
.fcard:hover { border-color:var(--bdr2); box-shadow:var(--sh2); }
.ftitle { font-size:16px; font-weight:700; margin-bottom:16px; letter-spacing:-0.015em; }
.fg { margin-bottom:16px; }
.fl { display:block; font-size:11px; font-weight:700; color:var(--txt2); text-transform:uppercase; letter-spacing:.08em; margin-bottom:7px; }
.fi { width:100%; background:var(--card2); border:1px solid var(--bdr); box-shadow:var(--in-sm); border-radius:var(--rs); padding:11px 14px; color:var(--txt); font-family:'DM Sans',sans-serif; font-size:14px; font-weight:600; outline:none; transition:all .22s ease; }
.fi:focus { border-color:var(--ac); box-shadow:var(--in-sm), 0 0 0 3px var(--acg); background:var(--bright); }
.fi::placeholder { color:var(--txt3); }
.fgrid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
.fgf { grid-column:1/-1; }
.fta { width:100%; background:var(--card2); border:1px solid var(--bdr); box-shadow:var(--in-sm); border-radius:var(--rs); padding:11px 14px; color:var(--txt); font-family:'DM Sans',sans-serif; font-size:14px; outline:none; resize:vertical; min-height:80px; transition:all .22s ease; }
.fta:focus { border-color:var(--ac); box-shadow:var(--in-sm), 0 0 0 3px var(--acg); background:var(--bright); }
.fsel { width:100%; background:var(--card2); border:1px solid var(--bdr); box-shadow:var(--in-sm); border-radius:var(--rs); padding:11px 14px; color:var(--txt); font-family:'DM Sans',sans-serif; font-size:14px; outline:none; cursor:pointer; font-weight:600; }
.pw-wrap { position:relative; }
.pw-wrap .fi { padding-right:42px; }
.pw-eye { position:absolute; right:12px; top:50%; transform:translateY(-50%); cursor:pointer; color:var(--txt3); transition:color .2s; }
.pw-eye:hover { color:var(--ac); }

/* ── ALERTS ── */
.alert-ok  { background:var(--grd); border:1px solid var(--grb); color:var(--gr); padding:13px 16px; border-radius:var(--rs); margin-bottom:14px; font-size:13px; font-weight:700; display:flex; align-items:center; gap:8px; border-left:3px solid var(--gr); animation:nmCardRise .3s ease; }
.alert-err { background:var(--red); border:1px solid var(--reb); color:var(--re); padding:13px 16px; border-radius:var(--rs); margin-bottom:14px; font-size:13px; font-weight:700; display:flex; align-items:center; gap:8px; border-left:3px solid var(--re); animation:nmCardRise .3s ease; }

/* ── MODAL ── */
.m-bg { position:fixed; inset:0; background:rgba(20,18,16,0.56); z-index:500; display:flex; align-items:center; justify-content:center; padding:16px; backdrop-filter:blur(10px); }
.m-box { background:var(--card); border:1px solid var(--bdr2); border-radius:26px; padding:28px; width:480px; max-width:100%; max-height:88vh; overflow-y:auto; box-shadow:0 28px 68px rgba(0,0,0,0.28); animation:nmModalPop .32s cubic-bezier(.34,1.56,.64,1); }

/* ── BOTTOM SHEET — mobile pe ── */
@media (max-width:600px) {
  .m-bg { align-items:flex-end; padding:0; }
  .m-box {
    width:100%; max-width:100%; border-radius:26px 26px 0 0;
    padding:20px 18px 32px; max-height:92vh;
    animation:slideUp .32s cubic-bezier(.34,1.56,.64,1);
  }
  .m-box::before {
    content:''; display:block; width:40px; height:4px;
    background:var(--bdr2); border-radius:99px;
    margin:0 auto 18px; flex-shrink:0;
  }
}
@keyframes slideUp { from { transform:translateY(100%); opacity:0; } to { transform:translateY(0); opacity:1; } }
.m-title { font-size:18px; font-weight:700; margin-bottom:18px; letter-spacing:-0.025em; }
.m-foot { display:flex; gap:8px; justify-content:flex-end; margin-top:18px; }

/* ── SEARCH ── */
.sbar { display:flex; align-items:center; gap:8px; background:var(--card2); border:1px solid var(--bdr); box-shadow:var(--in-sm); border-radius:9999px; padding:8px 14px; transition:all .2s; }
.sbar:focus-within { border-color:var(--ac); box-shadow:var(--in-sm), 0 0 0 3px var(--acg); }
.sinp { background:none; border:none; color:var(--txt); font-family:'DM Sans',sans-serif; font-size:13px; font-weight:600; outline:none; width:100%; min-width:0; }
.sinp::placeholder { color:var(--txt3); }
.selbox { background:var(--card2); border:1px solid var(--bdr); box-shadow:var(--in-sm); border-radius:9999px; padding:8px 14px; color:var(--txt); font-family:'DM Sans',sans-serif; font-size:13px; outline:none; cursor:pointer; font-weight:600; }
.frow { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }

/* ── PAGE HEADER (LIGHT WARM CERAMIC / GRAPHITE NEUMORPHIC BANNER) ── */
.ph {
  margin-bottom: 22px;
  border-radius: 26px;
  padding: 24px 26px 22px;
  background: ${dk
    ? "linear-gradient(135deg, #2d2a26 0%, #272622 55%, #23302c 100%)"
    : "linear-gradient(135deg, #f5f2ec 0%, #ece7dd 55%, #e5ede9 100%)"};
  border: 1px solid ${dk ? "rgba(245,242,235,0.09)" : "rgba(255,255,255,0.75)"};
  box-shadow: var(--sh);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.ph::before {
  content: '';
  position: absolute;
  top: -42px; right: 24px;
  width: 150px; height: 150px;
  border-radius: 50%;
  background: radial-gradient(circle, ${dk ? "rgba(229,131,98,0.22)" : "rgba(205,99,63,0.16)"} 0%, ${dk ? "rgba(100,198,173,0.14)" : "rgba(45,125,105,0.10)"} 52%, transparent 78%);
  filter: blur(18px);
  pointer-events: none;
  animation: heroPulse 7s ease-in-out infinite;
}
.ph::after {
  content: '';
  position: absolute;
  top: -54px; right: -28px;
  width: 168px; height: 168px;
  border-radius: 50%;
  border: 1.5px dashed ${dk ? "rgba(229,131,98,0.24)" : "rgba(205,99,63,0.20)"};
  pointer-events: none;
  animation: nmOrbitSpin 32s linear infinite;
}
.ph-t {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.035em;
  color: var(--txt);
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ph-s {
  color: var(--txt2);
  font-size: 13px;
  margin-top: 4px;
  font-weight: 500;
  position: relative;
  z-index: 2;
}

/* ── LOAD / EMPTY ── */
.ld { display:flex; align-items:center; justify-content:center; padding:50px; gap:10px; color:var(--txt3); font-size:13px; }
.sp { width:18px; height:18px; border:2px solid var(--bdr2); border-top-color:var(--ac); border-radius:50%; animation:spin .7s linear infinite; }
.emp-msg { text-align:center; padding:40px 20px; color:var(--txt3); font-size:13px; }
.empty-state { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:48px 20px; gap:12px; }
.empty-ico { font-size:42px; line-height:1; animation:nmFloatGentle 3.8s ease-in-out infinite; }
.empty-title { font-size:16px; font-weight:700; color:var(--txt2); }
.empty-sub { font-size:13px; color:var(--txt3); text-align:center; line-height:1.6; max-width:260px; }

/* ── INFO ── */
.infobox { background:var(--acg2); border:1px solid var(--acg); border-radius:var(--rs); padding:12px 14px; font-size:12px; color:var(--txt2); line-height:1.6; }
.infobox strong { color:var(--ac); }

/* ── LOGIN — WARM CERAMIC / GRAPHITE NEUMORPHIC ── */
.login-wrap {
  min-height:100vh;
  width:100%;
  display:flex;
  align-items:center;
  justify-content:center;
  position:relative;
  overflow:hidden;
  background:${dk
    ? "linear-gradient(135deg,#21201d 0%,#262420 50%,#1f2724 100%)"
    : "linear-gradient(135deg,#ede9e2 0%,#e6e0d6 50%,#e2eae6 100%)"};
  padding:16px;
}
.l-orb1 { position:absolute; width:560px; height:560px; border-radius:50%; filter:blur(100px); background:${dk ? "rgba(229,131,98,0.12)" : "rgba(205,99,63,0.12)"}; top:-190px; left:-180px; animation:orb 14s ease-in-out infinite; pointer-events:none; }
.l-orb2 { position:absolute; width:480px; height:480px; border-radius:50%; filter:blur(100px); background:${dk ? "rgba(100,198,173,0.10)" : "rgba(45,125,105,0.10)"}; bottom:-140px; right:-140px; animation:orb 14s ease-in-out infinite; animation-delay:-7s; pointer-events:none; }
.l-orb3 { position:absolute; width:280px; height:280px; border-radius:50%; filter:blur(80px); background:${dk ? "rgba(238,184,104,0.08)" : "rgba(181,115,34,0.08)"}; top:42%; left:42%; animation:orb 16s ease-in-out infinite; animation-delay:-4s; pointer-events:none; }
.l-grid { position:absolute; inset:0; background-image:radial-gradient(${dk ? "rgba(245,242,235,0.12)" : "rgba(30,29,26,0.10)"} 1px,transparent 1px); background-size:28px 28px; opacity:0.45; pointer-events:none; }
.l-particles { position:absolute; inset:0; overflow:hidden; pointer-events:none; }
.l-particle {
  position:absolute;
  border-radius:50%;
  background:transparent;
  border:1.5px solid ${dk ? "rgba(229,131,98,0.34)" : "rgba(205,99,63,0.28)"};
  opacity:0;
  animation:particleFloat linear infinite;
}
.l-card {
  background:var(--card);
  border:1px solid ${dk ? "rgba(245,242,235,0.09)" : "rgba(255,255,255,0.8)"};
  border-radius:30px;
  padding:44px 40px;
  width:100%;
  max-width:440px;
  box-shadow:var(--sh2);
  position:relative;
  animation:nmModalPop .5s cubic-bezier(.34,1.56,.64,1);
  margin:auto;
  overflow:hidden;
}
.l-card::before {
  content:'';
  position:absolute;
  top:-70px; right:-70px;
  width:170px; height:170px;
  border-radius:50%;
  border:1.5px dashed ${dk ? "rgba(229,131,98,0.20)" : "rgba(205,99,63,0.16)"};
  animation:nmOrbitSpin 34s linear infinite;
  pointer-events:none;
}
.l-theme { position:absolute; top:16px; right:16px; z-index:2; }
.l-logo { display:flex; align-items:center; gap:12px; margin-bottom:30px; position:relative; z-index:1; }
.l-logo-ic { width:48px; height:48px; border-radius:16px; background:linear-gradient(135deg,var(--ac),var(--acl)); display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700; color:#fff; box-shadow:0 8px 22px var(--acg); font-family:var(--font-display); }
.l-logo-name { font-size:23px; font-weight:700; letter-spacing:-0.035em; }
.l-logo-sub { font-size:11px; color:var(--txt3); font-family:'IBM Plex Mono',monospace; margin-top:2px; }
.l-title { font-size:26px; font-weight:700; letter-spacing:-0.035em; margin-bottom:5px; position:relative; z-index:1; }
.l-sub { color:var(--txt2); font-size:13px; margin-bottom:26px; line-height:1.5; position:relative; z-index:1; }
.l-switch { text-align:center; margin-top:16px; font-size:13px; color:var(--txt2); }
.l-switch button { background:none; border:none; color:var(--ac); cursor:pointer; font-size:13px; font-weight:700; font-family:'DM Sans',sans-serif; }
.l-demo { background:var(--card2); border:1px solid var(--bdr); box-shadow:var(--in-sm); border-radius:var(--rs); padding:12px 14px; font-size:12px; color:var(--txt2); margin-top:14px; line-height:1.8; }
.l-demo strong { color:var(--txt); }

/* ── FIRED ── */
.fired-wrap { min-height:100vh; display:flex; align-items:center; justify-content:center; background:var(--bg); padding:20px; }
.fired-card { background:var(--card); border:1px solid var(--reb); border-radius:26px; padding:48px 40px; max-width:460px; width:100%; text-align:center; box-shadow:var(--sh2); animation:nmModalPop .45s cubic-bezier(.34,1.56,.64,1); }

/* ── SETTINGS ── */
.settings-2col { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
.settings-3col { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:16px; }

/* ── ANIMS & PORTAL-WIDE GRAPHIC MOTIONS ── */
@keyframes spin { to { transform:rotate(360deg); } }
@keyframes nmOrbitSpin { to { transform:rotate(360deg); } }
@keyframes nmOrbitSpinRev { to { transform:rotate(-360deg); } }
@keyframes nmCardRise { from { opacity:0; transform:translateY(16px) scale(.985); } to { opacity:1; transform:translateY(0) scale(1); } }
@keyframes nmRowIn { from { opacity:0; transform:translateX(-6px); } to { opacity:1; transform:translateX(0); } }
@keyframes nmModalPop { from { opacity:0; transform:scale(.92) translateY(14px); } to { opacity:1; transform:scale(1) translateY(0); } }
@keyframes nmFloatGentle { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-6px); } }
@keyframes fadeUp { from { opacity:0; transform:translateY(16px) scale(.98); } to { opacity:1; transform:none; } }
@keyframes orb { 0%,100% { transform:translate(0,0); } 50% { transform:translate(28px,-18px); } }
@keyframes welcomePop { from { opacity:0; transform:scale(.88) translateY(20px); } to { opacity:1; transform:none; } }
@keyframes welcomeBar { from { width:0%; } to { width:100%; } }
@keyframes particleFloat {
  0% { transform:translateY(100vh) scale(0); opacity:0; }
  10% { opacity:0.8; }
  90% { opacity:0.4; }
  100% { transform:translateY(-100px) scale(1); opacity:0; }
}
@media (max-width:600px) {
  .l-particle { animation-duration:14s !important; }
  .l-orb1, .l-orb2, .l-orb3 { filter:blur(60px); }
}
.page > * { animation:nmCardRise .42s cubic-bezier(.22,1,.36,1) both; }
.page > *:nth-child(2) { animation-delay:55ms; }
.page > *:nth-child(3) { animation-delay:110ms; }
.page > *:nth-child(4) { animation-delay:165ms; }
.page > *:nth-child(5) { animation-delay:220ms; }
.page > *:nth-child(6) { animation-delay:275ms; }
.stats-row > * { animation:nmCardRise .42s cubic-bezier(.22,1,.36,1) both; }
.stats-row > *:nth-child(2) { animation-delay:60ms; }
.stats-row > *:nth-child(3) { animation-delay:120ms; }
.stats-row > *:nth-child(4) { animation-delay:180ms; }
.stats-row > *:nth-child(5) { animation-delay:240ms; }
.hero-row > * { animation:nmCardRise .42s cubic-bezier(.22,1,.36,1) both; }
.hero-row > *:nth-child(2) { animation-delay:60ms; }
.hero-row > *:nth-child(3) { animation-delay:120ms; }
.hero-row > *:nth-child(4) { animation-delay:180ms; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}

/* ── RESPONSIVE DESIGN SYSTEM ── */
@media (min-width: 901px) {
  .bnav { display: none !important; }
}

@media (max-width: 1024px) {
  .analytics-3col-row { grid-template-columns: 1fr !important; gap: 14px !important; }
}

@media (max-width: 900px) {
  .sidebar { display: none !important; }
  .centered {
    margin-left: 0 !important;
    width: 100% !important;
    max-width: 100vw !important;
    padding: 16px 12px 105px !important;
    align-items: stretch !important;
    box-sizing: border-box !important;
  }
  .centered > .page {
    width: 100% !important;
    max-width: 100% !important;
  }
  .hero-grid-row { grid-template-columns: 1fr !important; gap: 12px !important; }
  .stats-row { grid-template-columns: repeat(2, 1fr) !important; gap: 10px !important; }
  .stats-row.emp-stats-row > div:nth-child(5) { grid-column: span 2 !important; }
  .bottom-sparkline-row { grid-template-columns: repeat(2, 1fr) !important; gap: 10px !important; }
  .hide-mobile { display: none !important; }
  th, td { padding: 9px 8px !important; font-size: 11px !important; }
  .ph-t { font-size: 20px !important; }
  .ph-s { font-size: 12px !important; }
  .hero { padding: 20px 16px !important; border-radius: 20px !important; }
  .hero-row { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
  .fgrid { grid-template-columns: 1fr !important; }
  .fgf { grid-column: auto !important; }
}

@media (max-width: 680px) {
  .centered { padding: 14px 10px 100px !important; }
  .hero-row { grid-template-columns: repeat(2, 1fr) !important; }
  .stats-row { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
  .fgrid { grid-template-columns: 1fr !important; }
  .fgf { grid-column: auto !important; }
  .btn-row { grid-template-columns: 1fr !important; }
  .timebox-row { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
  .settings-2col { grid-template-columns: 1fr !important; }
  th, td { padding: 8px 6px !important; }
  .l-card { padding: 28px 18px !important; }
  .topbar { padding: 0 10px !important; }
  .hero { padding: 18px 14px 16px !important; }
  .hero-name { font-size: 20px !important; }
  .ph-t { font-size: 20px !important; }
  .card-head { flex-direction: column !important; align-items: flex-start !important; }
  .frow { width: 100% !important; flex-wrap: wrap !important; }
  .frow .sbar { flex: 1 1 100% !important; }
  .timebox-val { font-size: 20px !important; }
  .big-btn { font-size: 14px !important; padding: 13px !important; }
  .stat-num { font-size: 22px !important; }
}

@media (max-width: 480px) {
  .tb-search { min-width: 0 !important; }
  .topbar { padding: 0 8px !important; height: 58px !important; }
  .tb-logo { width: 34px !important; height: 34px !important; border-radius: 10px !important; }
  .tb-name { font-size: 14px !important; }
  .global-search-wrap { margin: 0 4px !important; }
  .stats-row { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
  .hero-row { grid-template-columns: repeat(2, 1fr) !important; gap: 6px !important; }
  .hero-box { padding: 10px 6px !important; }
  .hero-val { font-size: 17px !important; }
  .hero-name { font-size: 18px !important; margin-bottom: 16px !important; }
  .hero-greet { font-size: 12px !important; }
  .l-card { padding: 24px 14px !important; border-radius: 20px !important; }
  .l-logo-name { font-size: 18px !important; }
  .l-title { font-size: 19px !important; }
  .card { padding: 14px !important; border-radius: 16px !important; margin-bottom: 14px !important; }
  .card-sm { border-radius: 16px !important; margin-bottom: 14px !important; }
  .fcard { padding: 14px !important; border-radius: 16px !important; }
  .m-box { padding: 18px 14px max(20px, env(safe-area-inset-bottom)) !important; }
  .fired-card { padding: 32px 18px !important; }
  .ph { padding: 16px 14px !important; border-radius: 18px !important; margin-bottom: 16px !important; }
  .ph-t { font-size: 18px !important; }
  .ph-s { font-size: 11px !important; }
  th { font-size: 9px !important; padding: 8px 6px !important; }
  td { padding: 8px 6px !important; font-size: 11px !important; }
  .table-wrap { width: 100% !important; overflow-x: auto !important; -webkit-overflow-scrolling: touch !important; }
  .table-wrap table { min-width: 520px !important; }
  .table-wrap::-webkit-scrollbar { height: 3px !important; }
  .table-wrap::-webkit-scrollbar-thumb { background: var(--ac) !important; border-radius: 99px !important; }
  .bottom-sparkline-row { grid-template-columns: repeat(2, 1fr) !important; gap: 6px !important; }
  .bottom-sparkline-row > div { padding: 10px 8px !important; }
}

@media (max-width: 360px) {
  .stats-row { grid-template-columns: 1fr !important; }
  .stats-row.emp-stats-row > div:nth-child(5) { grid-column: span 1 !important; }
  .bottom-sparkline-row { grid-template-columns: 1fr !important; }
  .btn-row { grid-template-columns: 1fr !important; }
  .timebox-row { grid-template-columns: 1fr !important; }
  .centered { padding: 10px 6px 100px !important; }
}
`;

// ─── SMALL HELPERS ────────────────────────────────────────────────────────────
function Bdg({ s }) {
  const map = { Present: "b-p", Late: "b-l", Absent: "b-a", "Half Day": "b-hd", "On Leave": "b-ol", "Vacation": "b-vc", Pending: "b-pn", Approved: "b-ap", Rejected: "b-rj", active: "b-ac", fired: "b-fr" };
  return <span className={`bdg ${map[s] || "b-a"}`}>{s === "active" ? "Active" : s === "fired" ? "Fired" : s}</span>;
}

function WelcomeModal({ user, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(8px)", animation: "fadeUp .3s ease" }}>
      <div style={{ background: "var(--card)", border: "1px solid var(--bdr2)", borderRadius: 28, padding: "44px 36px", maxWidth: 420, width: "100%", textAlign: "center", boxShadow: "var(--sh2)", animation: "welcomePop .5s cubic-bezier(.34,1.56,.64,1)", position: "relative", overflow: "hidden" }}>
        {/* Shine effect */}
        <div style={{ position: "absolute", top: 0, left: "-100%", width: "60%", height: "100%", background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.06),transparent)", animation: "heroShine 2s ease-in-out infinite" }} />
        {/* Avatar */}
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900, color: "#fff", margin: "0 auto 20px", boxShadow: "0 8px 32px rgba(194,81,45,0.4)" }}>
          {user.photo
            ? <img src={user.photo} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
            : user.avatar}
        </div>
        {/* Confetti emojis */}
        <div style={{ fontSize: 28, marginBottom: 12, letterSpacing: 4 }}>🎉 ✨ 🎊</div>
        <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 8, letterSpacing: "-0.03em" }}>
          Welcome, {user.name.split(" ")[0]}!
        </div>
        <div style={{ fontSize: 14, color: "var(--txt2)", lineHeight: 1.6, marginBottom: 24 }}>
          {user.role === "admin"
            ? "👑 Admin portal ready. Manage your team's attendance efficiently."
            : "👋 Your attendance portal is ready. Mark your attendance on time!"}
        </div>
        {/* Progress bar */}
        <div style={{ background: "var(--bdr)", borderRadius: 99, height: 4, overflow: "hidden", marginBottom: 16 }}>
          <div style={{ height: "100%", background: "linear-gradient(90deg,#c2512d,#d46b3e)", borderRadius: 99, animation: "welcomeBar 4s linear forwards" }} />
        </div>
        <button className="btn btn-p" style={{ width: "auto", padding: "10px 28px" }} onClick={onClose}>
          Let's Go 🚀
        </button>
      </div>
    </div>
  );
}
function EmptyState({ icon, title, sub }) {
  return (
    <div className="empty-state">
      <div className="empty-ico">{icon}</div>
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
    </div>
  );
}
function Spin() { return <div className="sp" />; }
function Ld() { return <div className="ld"><Spin />Loading...</div>; }

function PwdIn({ value, onChange, placeholder = "••••••••", onKD, name = "password", autoComplete = "current-password" }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input className="fi" type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder} onKeyDown={onKD} name={name} autoComplete={autoComplete} />
      <span className="pw-eye" onClick={() => setShow(x => !x)}><Ic n={show ? "eyeoff" : "eye"} s={14} /></span>
    </div>
  );
}
function Clock() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  return <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: "var(--txt2)" }}>{t.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>;
}

function ServerStatus() {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    let active = true;
    const check = () => fetch(`${API}/health`)
      .then(res => { if (active) setOnline(res.status < 500); })
      .catch(() => { if (active) setOnline(false); });
    check();
    const iv = setInterval(check, 20000);
    return () => { active = false; clearInterval(iv); };
  }, []);
  if (online !== false) return null;
  return (
    <div style={{ position: "fixed", top: 66, left: 0, right: 0, zIndex: 199, background: "#bc433d", color: "#fff", textAlign: "center", fontSize: 12, fontWeight: 700, padding: "7px 16px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
      ⚠️ Backend server is offline — run <code style={{ background: "rgba(0,0,0,0.25)", padding: "1px 7px", borderRadius: 4 }}>npm start</code> in your backend folder
      <button onClick={() => window.location.reload()} style={{ background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.4)", color: "#fff", borderRadius: 5, padding: "2px 10px", cursor: "pointer", fontSize: 11, fontWeight: 700, marginLeft: 6 }}>Retry</button>
    </div>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function Login({ onLogin, onFired, dark, toggleDark }) {
  const [mode, setMode] = useState("employee");
  const [form, setForm] = useState({ id: "", pw: "" });
  const [branding, setBranding] = useState(null);

  const [brandingLd, setBrandingLd] = useState(false);
  const lookupBranding = async (valOrEvent) => {
    // If called from onBlur, it might receive an event object. We want the string value.
    const idToLookup = (typeof valOrEvent === "string") ? valOrEvent : form.id;

    if (!idToLookup || idToLookup.length < 3) {
      setBranding(null);
      return;
    }
    setBrandingLd(true);
    try {
      const data = await apiCall("/auth/company/branding-lookup", "POST", { id: idToLookup });
      setBranding(data);
    } catch (e) {
      setBranding(null);
    } finally {
      setBrandingLd(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (form.id) lookupBranding(form.id);
    }, 200);
    return () => clearTimeout(timer);
  }, [form.id]);
  const [err, setErr] = useState("");
  const [ld, setLd] = useState(false);

  // Particles config
  const particles = Array.from({ length: 18 }).map((_, i) => ({
    id: i,
    size: Math.random() * 4 + 2,
    left: Math.random() * 100,
    delay: Math.random() * 8,
    duration: Math.random() * 10 + 8,
    opacity: Math.random() * 0.4 + 0.1,
  }));
  const go = async () => {
    setErr(""); setLd(true);
    try {
      const ep = mode === "admin" ? "/auth/admin-login" : "/auth/employee-login";
      const deviceId = getDeviceId();
      const body = mode === "admin" ? { email: form.id, password: form.pw, tenantId: branding?.tenantId } : { id: form.id, password: form.pw, deviceId, tenantId: branding?.tenantId };
      const d = await apiCall(ep, "POST", body);
      localStorage.setItem("ams_token", d.token);
      localStorage.setItem("ams_user", JSON.stringify(d.user));
      onLogin(d.user);
    } catch (e) {
      if (e.data?.msg === "FIRED") { onFired(); return; }
      if (e.data?.msg === "DEVICE_BLOCKED") { setErr("🔒 This account is register with another device. try to contact admin for login."); return; }
      setErr(e.message || "Login failed");
    } finally { setLd(false); }
  };
  return (
    <div className="login-wrap">
      <div className="l-orb1" />
      <div className="l-orb2" />
      <div className="l-orb3" />
      <div className="l-grid" />
      {/* Floating Particles */}
      <div className="l-particles">
        {particles.map(p => (
          <div key={p.id} className="l-particle" style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            opacity: p.opacity,
          }} />
        ))}
      </div>
      <div className="l-card">
        <div className="l-theme">
          <button className="icon-btn" onClick={toggleDark} title="Toggle theme"><Ic n={dark ? "sun" : "moon"} s={16} /></button>
        </div>
        <div className="l-logo">
          <div className={`tb-logo ${!branding?.companyLogo ? 'has-bg' : ''}`} style={{ position: 'relative', width: 48, height: 48 }}>
            {brandingLd && <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}><div className="spin-small" /></div>}
            {branding?.companyLogo ? <img src={branding?.companyLogo} alt="logo" /> : <Ic n="briefcase" s={26} c="#fff" />}
          </div>
          <div><div className="l-logo-name">Attendance Portal</div><div className="l-logo-sub">{branding?.companyName || "Attendance Management"}</div></div>
        </div>
        <h1 className="l-title">{mode === "admin" ? "Admin Portal" : "Employee Sign In"}</h1>
        <p className="l-sub">Welcome back! Sign in to continue.</p>
        {err && <div className="alert-err"><Ic n="x" s={14} />{err}</div>}
        <div className="fg">
          <label className="fl">{mode === "admin" ? "Admin Email" : "Employee ID"}</label>
          <input className="fi" placeholder={mode === "admin" ? "admin@techcorp.io" : "EMP001"} value={form.id} onChange={e => setForm(f => ({ ...f, id: e.target.value }))} onBlur={lookupBranding} onKeyDown={e => e.key === "Enter" && go()} />
        </div>
        <div className="fg">
          <label className="fl">Password</label>
          <PwdIn value={form.pw} onChange={e => setForm(f => ({ ...f, pw: e.target.value }))} onKD={e => e.key === "Enter" && go()} name="password" autoComplete="current-password" />
        </div>
        <button className="btn btn-p" style={{ marginTop: 8 }} onClick={(e) => { addRipple(e); go(); }} disabled={ld}>
          {ld ? <><Spin />Signing in...</> : "Sign In →"}
        </button>
        <div className="l-switch">
          {mode === "employee"
            ? <>Admin? <button onClick={() => { setMode("admin"); setForm({ id: "", pw: "" }); setErr(""); }}>Switch to Admin Login</button></>
            : <>Employee? <button onClick={() => { setMode("employee"); setForm({ id: "", pw: "" }); setErr(""); }}>Switch to Employee Login</button></>}
        </div>
        {/* <div className="l-demo">
          <strong>Demo →</strong> Employee: <strong>EMP001</strong> / <strong>pass123</strong><br />
          Admin: <strong>admin@techcorp.io</strong> / <strong>admin123</strong>
        </div> */}
      </div>
    </div>
  );
}

// ─── FIRED ────────────────────────────────────────────────────────────────────
function Fired({ onBack }) {
  return (
    <div className="fired-wrap">
      <div className="fired-card">
        <div style={{ fontSize: 64, marginBottom: 14 }}>🚫</div>
        <div className="bdg b-fr" style={{ marginBottom: 14, fontSize: 12 }}>Access Revoked</div>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: "var(--re)", marginBottom: 10, letterSpacing: "-0.03em" }}>You Are Fired</h1>
        <p style={{ color: "var(--txt2)", fontSize: 14, lineHeight: 1.65, marginBottom: 16 }}>Your access has been revoked by the administrator. You are no longer an active employee.</p>
        <p style={{ fontSize: 13, color: "var(--txt3)", marginBottom: 26 }}>Please contact HR at <strong style={{ color: "var(--txt2)" }}>hr@mssquaretechnologies.com</strong></p>
        <button className="btn btn-s" onClick={onBack}><Ic n="out" s={15} />Back to Login</button>
      </div>
    </div>
  );
}

// ─── TOPBAR ───────────────────────────────────────────────────────────────────
function Topbar({
  user, dark, toggleDark, onLogout, onSettings, onCompanySettings, onSearch,
  emps = [], onNavigate, onSelectEmployee,
  notifications = [], unreadNotifsCount = 0, notifsSummary = {},
  onMarkNotifRead, onMarkAllNotifsRead, onDismissNotif, onClearAllNotifs, onNotificationClick,
  onUpdateUser, onRefreshNotifications
}) {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState("all");
  const [searchVal, setSearchVal] = useState("");
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 640);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Password change state
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [pwdCurrent, setPwdCurrent] = useState("");
  const [pwdNew, setPwdNew] = useState("");
  const [pwdConfirm, setPwdConfirm] = useState("");
  const [pwdShowCurrent, setPwdShowCurrent] = useState(false);
  const [pwdShowNew, setPwdShowNew] = useState(false);
  const [pwdShowConfirm, setPwdShowConfirm] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);

  const ref = useRef();
  const notifRef = useRef();
  const searchRef = useRef();
  const fileInputRef = useRef();

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, JPEG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Photo size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result;
      const t = localStorage.getItem("ams_token");
      try {
        setPhotoUploading(true);
        const res = await apiCall('/auth/change-photo', 'PUT', { photo: base64 }, t);
        if (res && res.photo !== undefined) {
          const updated = { ...user, photo: res.photo };
          if (onUpdateUser) onUpdateUser(updated);
          localStorage.setItem("ams_user", JSON.stringify(updated));
          if (onRefreshNotifications) onRefreshNotifications();
        }
      } catch (err) {
        alert(err.message || 'Failed to update photo.');
      } finally {
        setPhotoUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async () => {
    const t = localStorage.getItem("ams_token");
    try {
      setPhotoUploading(true);
      await apiCall('/auth/change-photo', 'PUT', { photo: null }, t);
      const updated = { ...user, photo: null };
      if (onUpdateUser) onUpdateUser(updated);
      localStorage.setItem("ams_user", JSON.stringify(updated));
      if (onRefreshNotifications) onRefreshNotifications();
    } catch (err) {
      alert(err.message || 'Failed to remove photo.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError("");
    setPwdMsg("");
    if (!pwdCurrent) {
      setPwdError("Please enter your current password.");
      return;
    }
    if (!pwdNew || pwdNew.length < 4) {
      setPwdError("New password must be at least 4 characters long.");
      return;
    }
    if (pwdNew !== pwdConfirm) {
      setPwdError("New passwords do not match.");
      return;
    }

    const t = localStorage.getItem("ams_token");
    setPwdLoading(true);
    try {
      const res = await apiCall('/auth/change-password', 'PUT', { currentPassword: pwdCurrent, newPassword: pwdNew }, t);
      setPwdMsg(res.msg || 'Password updated successfully!');
      setPwdCurrent("");
      setPwdNew("");
      setPwdConfirm("");
      if (onRefreshNotifications) onRefreshNotifications();
      setTimeout(() => {
        setPwdModalOpen(false);
        setPwdMsg("");
      }, 1600);
    } catch (err) {
      setPwdError(err.message || 'Failed to change password.');
    } finally {
      setPwdLoading(false);
    }
  };

  useEffect(() => {
    const h = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target) && !isMobile) {
        // close desktop search if clicked outside
      }
    };
    const onResize = () => {
      const mobile = window.innerWidth < 640;
      setIsMobile(mobile);
      if (!mobile) setMobileSearchOpen(false);
    };
    document.addEventListener("mousedown", h);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", h);
      window.removeEventListener("resize", onResize);
    };
  }, [isMobile]);

  const todayFormatted = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  const matchingResults = (emps || []).filter(e => {
    if (!searchVal || !searchVal.trim()) return false;
    const q = searchVal.toLowerCase().trim();
    const name = (e.name || "").toLowerCase();
    const id = (e.id || "").toLowerCase();
    const dept = (e.department || "").toLowerCase();
    const email = (e.email || "").toLowerCase();
    return name.includes(q) || id.includes(q) || dept.includes(q) || email.includes(q);
  }).slice(0, 10);

  const handleSelectEmp = (emp) => {
    setSearchVal("");
    setMobileSearchOpen(false);
    if (onSearch) onSearch("");
    if (onSelectEmployee) {
      onSelectEmployee(emp);
    } else if (onNavigate) {
      onNavigate("admin-attendance");
    }
  };

  const handleCloseSearch = () => {
    setSearchVal("");
    setMobileSearchOpen(false);
    if (onSearch) onSearch("");
  };

  return (
    <>
      <div className="topbar" style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 200, height: 66,
        background: dark ? "rgba(36, 35, 32, 0.88)" : "rgba(237, 233, 226, 0.86)",
        backdropFilter: "saturate(1.35) blur(18px)", WebkitBackdropFilter: "saturate(1.35) blur(18px)",
        borderBottom: `1px solid ${dark ? "rgba(245, 242, 235, 0.08)" : "rgba(30, 29, 26, 0.07)"}`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: isMobile ? "0 12px" : "0 22px",
        boxShadow: dark ? "0 8px 28px rgba(10,9,8,0.44)" : "0 8px 24px rgba(164,158,148,0.22)"
      }}>
        {/* MOBILE FULL-WIDTH ACTIVE SEARCH BAR */}
        {isMobile && mobileSearchOpen ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", height: "100%" }}>
            <button
              onClick={handleCloseSearch}
              style={{
                width: 36, height: 36, borderRadius: 10, border: "none",
                background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                color: "var(--txt)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0
              }}
              title="Close search"
            >
              <Ic n="x" s={16} />
            </button>
            <div style={{
              flex: 1, display: "flex", alignItems: "center", gap: 8,
              background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
              border: `1px solid ${dark ? "rgba(212,107,62,0.3)" : "rgba(194,81,45,0.25)"}`,
              borderRadius: 14, padding: "8px 12px"
            }}>
              <Ic n="search" s={16} c="var(--ac)" />
              <input
                autoFocus
                type="text"
                placeholder="Search employees by name, ID, dept..."
                value={searchVal}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchVal(val);
                  if (onSearch) onSearch(val);
                }}
                style={{
                  background: "transparent", border: "none", outline: "none", width: "100%",
                  fontSize: 13, fontWeight: 700, color: "var(--txt)", fontFamily: "'DM Sans', sans-serif"
                }}
              />
              {searchVal ? (
                <span
                  onClick={() => { setSearchVal(""); if (onSearch) onSearch(""); }}
                  style={{ fontSize: 13, cursor: "pointer", color: "var(--txt3)", fontWeight: 900, padding: "2px 4px" }}
                >✕</span>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            {/* Brand & Logo */}
            <div className="tb-brand" style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
              <div className={`tb-logo ${!user.companyLogo ? 'has-bg' : ''}`} style={{
                width: isMobile ? 36 : 40, height: isMobile ? 36 : 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
                overflow: "hidden", background: "linear-gradient(135deg,#c2512d,#d46b3e)",
                boxShadow: "0 4px 16px rgba(194,81,45,0.38)", border: "1px solid rgba(255,255,255,0.2)"
              }}>
                {user.companyLogo
                  ? <img src={user.companyLogo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : <div style={{ fontSize: isMobile ? 16 : 18, fontWeight: 900, color: "#fff", fontFamily: "'Inter', sans-serif" }}>A</div>}
              </div>
              <div>
                <div style={{ fontSize: isMobile ? 15 : 16, fontWeight: 900, letterSpacing: "-0.03em", color: "var(--txt)", lineHeight: 1.1 }}>
                  {user.companyName || "AttendOS"}
                </div>
                <div className="hide-mobile" style={{ fontSize: 10, fontWeight: 600, color: "var(--txt3)", letterSpacing: "0.02em" }}>
                  Smart Attendance System
                </div>
              </div>
            </div>

            {/* Mobile Middle Search Trigger Pill */}
            {isMobile && user.role === "admin" && (
              <div
                onClick={() => setMobileSearchOpen(true)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  margin: "0 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                  border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
                  borderRadius: 12,
                  padding: "7px 10px",
                  cursor: "pointer",
                  color: "var(--txt3)",
                  transition: "all 0.2s ease"
                }}
              >
                <Ic n="search" s={14} c="var(--ac)" />
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--txt3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {searchVal ? searchVal : "Search..."}
                </span>
              </div>
            )}

            {/* Desktop Global Search Bar (⌘K) */}
            {!isMobile && user.role === "admin" && (
              <div ref={searchRef} className="global-search-wrap" style={{ flex: 1, maxWidth: 420, margin: "0 20px", position: "relative" }}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  background: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                  border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
                  borderRadius: 14, padding: "8px 14px", transition: "all 0.2s ease"
                }}>
                  <Ic n="search" s={15} c="var(--txt3)" />
                  <input
                    type="text"
                    placeholder="Search employees by name, ID, or department..."
                    value={searchVal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchVal(val);
                      if (onSearch) onSearch(val);
                    }}
                    style={{
                      background: "transparent", border: "none", outline: "none", width: "100%",
                      fontSize: 12, fontWeight: 600, color: "var(--txt)", fontFamily: "'DM Sans', sans-serif"
                    }}
                  />
                  {searchVal ? (
                    <span
                      onClick={() => { setSearchVal(""); if (onSearch) onSearch(""); }}
                      style={{ fontSize: 12, cursor: "pointer", color: "var(--txt3)", fontWeight: 800 }}
                    >✕</span>
                  ) : (
                    <span style={{
                      fontSize: 10, fontWeight: 800, color: "var(--txt3)",
                      background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                      border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                      borderRadius: 6, padding: "2px 6px", fontFamily: "'IBM Plex Mono', monospace", flexShrink: 0
                    }}>⌘K</span>
                  )}
                </div>

                {/* Desktop Search Dropdown Popover */}
                {searchVal.trim() !== "" && (
                  <div style={{
                    position: "absolute", top: "calc(100% + 8px)", left: 0, right: 0,
                    background: dark ? "rgba(40, 39, 36, 0.98)" : "#f1ede6",
                    backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
                    border: `1px solid ${dark ? "rgba(229, 131, 98, 0.28)" : "rgba(30, 29, 26, 0.09)"}`,
                    borderRadius: 20, boxShadow: "var(--sh2)",
                    padding: "12px", zIndex: 1000, overflow: "hidden",
                    animation: "nmModalPop 0.24s cubic-bezier(0.34, 1.56, 0.64, 1)"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, padding: "0 4px" }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>
                        Matching Employees ({matchingResults.length})
                      </span>
                      <span
                        onClick={() => { setSearchVal(""); if (onSearch) onSearch(""); }}
                        style={{ fontSize: 10, color: "var(--ac)", fontWeight: 700, cursor: "pointer" }}
                      >Close ✕</span>
                    </div>

                    <div style={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
                      {matchingResults.length > 0 ? (
                        matchingResults.map(emp => (
                          <div
                            key={emp.id}
                            onClick={() => handleSelectEmp(emp)}
                            style={{
                              display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                              borderRadius: 12, cursor: "pointer", transition: "all 0.15s ease",
                              background: dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                              border: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)"}`
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.background = dark ? "rgba(229,131,98,0.14)" : "rgba(205,99,63,0.09)";
                              e.currentTarget.style.borderColor = "var(--acg)";
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.background = dark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)";
                              e.currentTarget.style.borderColor = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
                            }}
                          >
                            <div style={{ width: 34, height: 34, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "2px solid rgba(212,107,62,0.3)" }}>
                              {emp.photo
                                ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900, color: "#fff" }}>{emp.avatar || emp.name?.slice(0, 2).toUpperCase()}</div>}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 800, color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emp.name}</div>
                              <div style={{ fontSize: 10, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace" }}>{emp.id} · {emp.department || "General"}</div>
                            </div>
                            <span style={{
                              fontSize: 9, fontWeight: 800, padding: "2px 7px", borderRadius: 6,
                              background: emp.status === "active" ? "rgba(0,229,168,0.15)" : "rgba(248,113,113,0.15)",
                              color: emp.status === "active" ? "#246353" : "#f87171",
                              border: emp.status === "active" ? "1px solid rgba(0,229,168,0.3)" : "1px solid rgba(248,113,113,0.3)"
                            }}>
                              {emp.status || "active"}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div style={{ padding: "16px", textAlign: "center", color: "var(--txt3)", fontSize: 12 }}>
                          🔍 No employees found for "{searchVal}"
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Right Navbar Controls */}
            <div className="tb-right" style={{ display: "flex", alignItems: "center", gap: isMobile ? 6 : 10, flexShrink: 0 }}>
              {/* Live Clock & Date Pill (Desktop only) */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1.2 }} className="hide-mobile">
                <Clock />
                <span style={{ fontSize: 10, fontWeight: 700, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace", marginTop: 2 }}>
                  {todayFormatted}
                </span>
              </div>

              {/* Theme Toggle Button */}
              <button
                className="icon-btn"
                onClick={toggleDark}
                title={dark ? "Switch to Light mode" : "Switch to Dark mode"}
                style={{
                  width: isMobile ? 34 : 38, height: isMobile ? 34 : 38, borderRadius: 12,
                  border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                  background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                  color: dark ? "#fbbf24" : "#c2512d", cursor: "pointer", transition: "all 0.2s ease"
                }}
              >
                <Ic n={dark ? "sun" : "moon"} s={15} />
              </button>

              {/* Notification Bell Button & Real-time Dropdown */}
              <div style={{ position: "relative" }} ref={notifRef}>
                <button
                  className="icon-btn"
                  title="Notifications"
                  onClick={() => setNotifOpen(x => !x)}
                  style={{
                    width: isMobile ? 34 : 38, height: isMobile ? 34 : 38, borderRadius: 12,
                    border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                    background: notifOpen
                      ? (dark ? "rgba(194,81,45,0.25)" : "rgba(194,81,45,0.15)")
                      : (dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)"),
                    color: notifOpen ? "var(--ac)" : "var(--txt2)", cursor: "pointer", transition: "all 0.2s ease",
                    display: "flex", alignItems: "center", justifyContent: "center"
                  }}
                >
                  <Ic n="bell" s={15} />
                </button>
                {unreadNotifsCount > 0 && (
                  <span className="notif-badge-pulse" style={{
                    position: "absolute", top: -3, right: -3,
                    minWidth: 16, height: 16, borderRadius: 99,
                    background: "linear-gradient(135deg, #d86d4a, #b84d2d)",
                    color: "#fff", fontSize: 9, fontWeight: 900,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    padding: "0 4px", border: `2px solid ${dark ? "#242320" : "#ede9e2"}`,
                    boxShadow: "0 0 10px rgba(205,99,63,0.55)", pointerEvents: "none"
                  }}>
                    {unreadNotifsCount > 99 ? '99+' : unreadNotifsCount}
                  </span>
                )}

                {/* Mobile Backdrop Overlay */}
                {isMobile && notifOpen && (
                  <div
                    onClick={() => setNotifOpen(false)}
                    style={{
                      position: "fixed", inset: 0,
                      background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)",
                      zIndex: 99990
                    }}
                  />
                )}

                {/* NOTIFICATIONS DROPDOWN PANEL */}
                {notifOpen && (
                  <div style={{
                    position: isMobile ? "fixed" : "absolute",
                    top: isMobile ? 64 : "calc(100% + 12px)",
                    left: isMobile ? 10 : "auto",
                    right: isMobile ? 10 : 0,
                    width: isMobile ? "auto" : 390,
                    maxWidth: isMobile ? "none" : 420,
                    maxHeight: isMobile ? "calc(88vh - 64px)" : "none",
                    display: "flex", flexDirection: "column",
                    background: dark ? "rgba(16, 20, 36, 0.98)" : "#ffffff",
                    backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
                    border: `1px solid ${dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)"}`,
                    borderRadius: isMobile ? 20 : 22,
                    boxShadow: isMobile ? "0 24px 70px rgba(0,0,0,0.75)" : "0 20px 60px rgba(0,0,0,0.55)",
                    overflow: "hidden", zIndex: 99999,
                    animation: "fadeUp 0.2s cubic-bezier(0.25, 1, 0.35, 1)"
                  }}>
                    {/* Header */}
                    <div style={{
                      padding: isMobile ? "12px 14px" : "16px 18px 12px",
                      borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
                      background: dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)",
                      display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: 8,
                          background: "linear-gradient(135deg,rgba(194,81,45,0.2),rgba(212,107,62,0.15))",
                          color: "var(--ac)", display: "flex", alignItems: "center", justifyContent: "center",
                          flexShrink: 0
                        }}>
                          <Ic n="bell" s={14} />
                        </div>
                        <span style={{ fontSize: isMobile ? 14 : 15, fontWeight: 900, color: "var(--txt)" }}>Notifications</span>
                        {unreadNotifsCount > 0 && (
                          <span style={{
                            fontSize: 10, fontWeight: 900, background: "rgba(239,68,68,0.15)",
                            color: "#ef4444", border: "1px solid rgba(239,68,68,0.25)",
                            padding: "1px 7px", borderRadius: 99
                          }}>
                            {unreadNotifsCount} new
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {unreadNotifsCount > 0 && (
                          <button
                            onClick={onMarkAllNotifsRead}
                            style={{
                              background: "none", border: "none", color: "var(--ac)",
                              fontSize: 11, fontWeight: 800, cursor: "pointer", padding: "4px 6px",
                              borderRadius: 6, transition: "background 0.2s"
                            }}
                            title="Mark all as read"
                          >
                            ✓ Read All
                          </button>
                        )}
                        {notifications.length > 0 && (
                          <button
                            onClick={onClearAllNotifs}
                            style={{
                              background: "none", border: "none", color: "var(--txt3)",
                              fontSize: 11, fontWeight: 800, cursor: "pointer", padding: "4px 6px",
                              borderRadius: 6, transition: "background 0.2s"
                            }}
                            title="Clear all notifications"
                          >
                            🗑️ Clear
                          </button>
                        )}
                        {isMobile && (
                          <button
                            onClick={() => setNotifOpen(false)}
                            style={{
                              background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                              border: "none", color: "var(--txt2)",
                              width: 26, height: 26, borderRadius: "50%",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 12, fontWeight: 900, cursor: "pointer", marginLeft: 2
                            }}
                            title="Close"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Filter Tabs */}
                    <div style={{
                      display: "flex", gap: 6, padding: isMobile ? "8px 10px" : "10px 14px",
                      borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
                      background: dark ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.02)",
                      overflowX: "auto", flexShrink: 0, scrollbarWidth: "none"
                    }}>
                      {[
                        { id: "all", label: "All", count: notifications.length },
                        { id: "alerts", label: "🚨 Alerts", count: notifsSummary?.alerts || 0 },
                        { id: "leaves", label: "📋 Leaves", count: notifsSummary?.leaves || 0 },
                        { id: "attendance", label: "⏱️ Attendance", count: notifsSummary?.attendance || 0 },
                      ].map(tab => (
                        <button
                          key={tab.id}
                          onClick={() => setNotifFilter(tab.id)}
                          style={{
                            background: notifFilter === tab.id
                              ? "var(--ac)"
                              : (dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"),
                            color: notifFilter === tab.id ? "#ffffff" : "var(--txt2)",
                            border: "none", padding: "4px 10px", borderRadius: 99,
                            fontSize: 11, fontWeight: 800, cursor: "pointer",
                            whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 4,
                            transition: "all 0.2s ease", flexShrink: 0
                          }}
                        >
                          <span>{tab.label}</span>
                          <span style={{
                            fontSize: 9, opacity: 0.8, background: notifFilter === tab.id ? "rgba(255,255,255,0.25)" : "transparent",
                            padding: "0 4px", borderRadius: 99
                          }}>
                            {tab.count}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Notification Items List */}
                    <div style={{
                      maxHeight: isMobile ? "calc(88vh - 175px)" : 380,
                      overflowY: "auto", padding: isMobile ? "6px 8px" : "8px 10px",
                      display: "flex", flexDirection: "column", gap: 6, flex: 1
                    }}>
                      {(() => {
                        const filtered = notifications.filter(n => notifFilter === "all" || n.category === notifFilter);
                        if (filtered.length === 0) {
                          return (
                            <div style={{ textAlign: "center", padding: "32px 16px" }}>
                              <div style={{ fontSize: 30, marginBottom: 6 }}>🎉</div>
                              <div style={{ fontSize: 13, fontWeight: 900, color: "var(--txt)" }}>All Caught Up!</div>
                              <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 2 }}>No notifications in this category.</div>
                            </div>
                          );
                        }

                        return filtered.map(n => {
                          const iconConfig = {
                            absence_alert: { icon: "🚨", bg: "rgba(239,68,68,0.14)", color: "#ef4444", border: "rgba(239,68,68,0.3)" },
                            leave_overstay: { icon: "⚠️", bg: "rgba(245,158,11,0.14)", color: "#f59e0b", border: "rgba(245,158,11,0.3)" },
                            leave: { icon: "📋", bg: "rgba(194,81,45,0.14)", color: "#c2512d", border: "rgba(194,81,45,0.3)" },
                            late_arrival: { icon: "⏰", bg: "rgba(251,191,36,0.14)", color: "#fbbf24", border: "rgba(251,191,36,0.3)" },
                            punch_in: { icon: "✅", bg: "rgba(34,197,94,0.14)", color: "#22c55e", border: "rgba(34,197,94,0.3)" },
                            punch_out: { icon: "🏁", bg: "rgba(45,125,105,0.14)", color: "var(--gr)", border: "rgba(45,125,105,0.3)" },
                            punch_out_reminder: { icon: "⏳", bg: "rgba(245,158,11,0.14)", color: "#f59e0b", border: "rgba(245,158,11,0.3)" },
                            half_day: { icon: "⏱️", bg: "rgba(251,191,36,0.14)", color: "#fbbf24", border: "rgba(251,191,36,0.3)" },
                            lunch_overstay: { icon: "🍽️", bg: "rgba(249,115,22,0.14)", color: "#f97316", border: "rgba(249,115,22,0.3)" },
                            leave_approved: { icon: "🌴", bg: "rgba(34,197,94,0.14)", color: "#22c55e", border: "rgba(34,197,94,0.3)" },
                            leave_rejected: { icon: "❌", bg: "rgba(239,68,68,0.14)", color: "#ef4444", border: "rgba(239,68,68,0.3)" },
                            milestone: { icon: "🏆", bg: "rgba(234,179,8,0.14)", color: "#eab308", border: "rgba(234,179,8,0.3)" },
                            vacation: { icon: "🏖️", bg: "rgba(205,99,63,0.14)", color: "var(--ac)", border: "rgba(205,99,63,0.3)" }
                          }[n.type] || { icon: "🔔", bg: "rgba(194,81,45,0.14)", color: "var(--ac)", border: "rgba(194,81,45,0.3)" };

                          return (
                            <div
                              key={n.id}
                              className="notif-item"
                              style={{
                                display: "flex", alignItems: "flex-start", gap: 10,
                                padding: isMobile ? "9px 10px" : "10px 12px",
                                borderRadius: 14,
                                background: n.isRead
                                  ? (dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)")
                                  : (dark ? "linear-gradient(135deg,rgba(194,81,45,0.14),rgba(212,107,62,0.06))" : "linear-gradient(135deg,rgba(194,81,45,0.08),rgba(212,107,62,0.04))"),
                                border: n.isRead
                                  ? (dark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)")
                                  : "1px solid rgba(194,81,45,0.25)",
                                cursor: "pointer", position: "relative"
                              }}
                              onClick={() => {
                                if (onNotificationClick) onNotificationClick(n);
                                setNotifOpen(false);
                              }}
                            >
                              {/* Type Icon / Avatar */}
                              <div style={{
                                width: 34, height: 34, borderRadius: 10,
                                background: iconConfig.bg, border: `1px solid ${iconConfig.border}`,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 15, flexShrink: 0, marginTop: 1
                              }}>
                                {iconConfig.icon}
                              </div>

                              {/* Content */}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4, marginBottom: 2 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                                    <div style={{
                                      fontSize: 12, fontWeight: 900, color: "var(--txt)", lineHeight: 1.2,
                                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                                    }}>
                                      {n.title}
                                    </div>
                                    {!n.isRead && (
                                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#ef4444", flexShrink: 0, boxShadow: "0 0 6px #ef4444" }} />
                                    )}
                                  </div>
                                  <span style={{ fontSize: 9, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace", whiteSpace: "nowrap", flexShrink: 0 }}>
                                    {fmtRelativeTime(n.time)}
                                  </span>
                                </div>
                                <div style={{ fontSize: 11, color: "var(--txt2)", lineHeight: 1.35, wordBreak: "break-word" }}>
                                  {n.message}
                                </div>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
                                  <span style={{ fontSize: 9.5, fontWeight: 800, color: "var(--ac)" }}>
                                    View Details →
                                  </span>
                                  {/* Dismiss button */}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (onDismissNotif) onDismissNotif(n.id);
                                    }}
                                    style={{
                                      background: "none", border: "none", color: "var(--txt3)",
                                      fontSize: 11, cursor: "pointer", padding: "1px 4px", borderRadius: 4
                                    }}
                                    title="Dismiss"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Dropdown Pill (Expanded on Mobile) */}
              <div className="drop-wrap" ref={ref}>
                <div
                  className="tb-user"
                  onClick={() => setOpen(x => !x)}
                  style={{
                    display: "flex", alignItems: "center", gap: 7,
                    padding: isMobile ? "4px 9px 4px 4px" : "5px 12px 5px 6px",
                    borderRadius: 14, border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                    background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                    cursor: "pointer", transition: "all 0.2s ease", flexShrink: 0
                  }}
                >
                  {user.photo
                    ? <img src={user.photo} alt="av" style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover", border: "1.5px solid var(--ac)", flexShrink: 0 }} />
                    : <div className="tb-av" style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900, flexShrink: 0 }}>{user.avatar}</div>}
                  <div style={{ textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <div style={{
                      fontSize: isMobile ? 11 : 12,
                      fontWeight: 900,
                      color: "var(--txt)",
                      lineHeight: 1.15,
                      maxWidth: isMobile ? 65 : 120,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap"
                    }}>
                      {user.name}
                    </div>
                    <div style={{
                      fontSize: 8.5,
                      color: "var(--txt3)",
                      fontWeight: 700,
                      marginTop: 1,
                      fontFamily: "'IBM Plex Mono',monospace",
                      lineHeight: 1
                    }}>
                      {user.role === "admin" ? "Admin" : user.id}
                    </div>
                  </div>
                  <span style={{ fontSize: 9, color: "var(--txt3)", marginLeft: 1 }}>▾</span>
                </div>

                {/* REDESIGNED RESPONSIVE PROFILE DROPDOWN */}
                {open && (
                  <div className="drop-panel" style={{
                    position: "absolute", top: "calc(100% + 12px)",
                    right: isMobile ? -10 : 0,
                    width: isMobile ? "calc(100vw - 28px)" : 320,
                    maxWidth: 340,
                    background: dark ? "rgba(16, 20, 36, 0.98)" : "#ffffff",
                    backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
                    border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                    borderRadius: 22, boxShadow: "0 20px 60px rgba(0,0,0,0.55)",
                    overflow: "hidden", zIndex: 99999
                  }}>
                    {/* Hidden Photo Input */}
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: "none" }}
                      accept="image/*"
                      onChange={handlePhotoUpload}
                    />

                    {/* Profile Header */}
                    <div style={{
                      padding: "18px 16px 14px",
                      borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
                      background: dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)"
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        {/* Avatar with Camera Badge */}
                        <div style={{ position: "relative", flexShrink: 0 }}>
                          {user.photo ? (
                            <img
                              src={user.photo}
                              alt="av"
                              style={{
                                width: 52, height: 52, borderRadius: "50%",
                                objectFit: "cover", border: "2px solid var(--ac)", display: "block"
                              }}
                            />
                          ) : (
                            <div style={{
                              width: 52, height: 52, borderRadius: "50%",
                              background: "linear-gradient(135deg,#c2512d,#d46b3e)",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 18, fontWeight: 900, color: "#fff", flexShrink: 0
                            }}>
                              {user.avatar}
                            </div>
                          )}
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            title="Change photo"
                            style={{
                              position: "absolute", bottom: -2, right: -2,
                              width: 22, height: 22, borderRadius: "50%",
                              background: "var(--ac)", border: `2px solid ${dark ? "#101424" : "#ffffff"}`,
                              color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 10, cursor: "pointer", boxShadow: "0 2px 6px rgba(0,0,0,0.4)"
                            }}
                          >
                            📷
                          </button>
                        </div>

                        {/* Name & Details */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontSize: 14, fontWeight: 900, color: "var(--txt)",
                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                          }}>
                            {user.name}
                          </div>
                          <div style={{
                            fontSize: 11, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace",
                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                            marginTop: 1
                          }} title={user.email}>
                            {user.email}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                            <span className={`bdg ${user.role === "admin" ? "b-pn" : "b-ac"}`} style={{ fontSize: 9.5, padding: "1px 7px", borderRadius: 99 }}>
                              {user.role === "admin" ? "👑 Admin" : "👤 Employee"}
                            </span>
                            <span style={{ fontSize: 9.5, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace" }}>
                              {user.id}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Photo management action pills */}
                      <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={photoUploading}
                          style={{
                            flex: 1, padding: "5px 8px", borderRadius: 8,
                            background: dark ? "rgba(194,81,45,0.15)" : "rgba(194,81,45,0.08)",
                            border: "1px solid rgba(194,81,45,0.25)", color: "var(--ac)",
                            fontSize: 11, fontWeight: 800, cursor: photoUploading ? "wait" : "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center", gap: 4
                          }}
                        >
                          <span>📷</span> {photoUploading ? "Uploading..." : (user.photo ? "Change Photo" : "Upload Photo")}
                        </button>
                        {user.photo && (
                          <button
                            onClick={handleRemovePhoto}
                            disabled={photoUploading}
                            style={{
                              padding: "5px 8px", borderRadius: 8,
                              background: dark ? "rgba(239,68,68,0.15)" : "rgba(239,68,68,0.08)",
                              border: "1px solid rgba(239,68,68,0.25)", color: "#ef4444",
                              fontSize: 11, fontWeight: 800, cursor: photoUploading ? "wait" : "pointer"
                            }}
                            title="Remove photo"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div style={{ padding: "6px 8px" }}>
                      {/* Password Change Button */}
                      <div
                        className="drop-item"
                        onClick={() => { setPwdModalOpen(true); setOpen(false); }}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "var(--txt)" }}
                      >
                        <span style={{ fontSize: 14 }}>🔐</span> Change Password
                      </div>

                      {user.role === "admin" ? (
                        <>
                          <div
                            className="drop-item"
                            onClick={() => { onSettings(); setOpen(false); }}
                            style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "var(--txt)" }}
                          >
                            <Ic n="gear" s={14} /> Portal Settings
                          </div>
                          <div
                            className="drop-item"
                            onClick={() => { onCompanySettings(); setOpen(false); }}
                            style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "var(--txt)" }}
                          >
                            <Ic n="briefcase" s={14} /> Company Branding
                          </div>
                        </>
                      ) : (
                        <>
                          <div
                            className="drop-item"
                            onClick={() => { if (onNavigate) onNavigate("leave"); setOpen(false); }}
                            style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "var(--txt)" }}
                          >
                            <span style={{ fontSize: 14 }}>🌴</span> My Leave Requests
                          </div>
                          <div
                            className="drop-item"
                            onClick={() => { if (onNavigate) onNavigate("history"); setOpen(false); }}
                            style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "var(--txt)" }}
                          >
                            <span style={{ fontSize: 14 }}>⏱️</span> Punch & Attendance History
                          </div>
                        </>
                      )}

                      <div style={{ height: 1, background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)", margin: "4px 0" }} />

                      <div
                        className="drop-item red"
                        onClick={onLogout}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 10, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "#f87171" }}
                      >
                        <Ic n="out" s={14} /> Sign Out
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── CHANGE PASSWORD MODAL ── */}
      {pwdModalOpen && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 999999,
          background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 16
        }}>
          <div style={{
            background: dark ? "rgba(18, 22, 38, 0.98)" : "#ffffff",
            border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
            borderRadius: 24, padding: "26px 24px", width: "100%", maxWidth: 400,
            boxShadow: "0 24px 64px rgba(0,0,0,0.6)", position: "relative"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "linear-gradient(135deg,rgba(194,81,45,0.2),rgba(212,107,62,0.15))",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
                }}>
                  🔐
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "var(--txt)" }}>Change Password</h3>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--txt3)" }}>Update your account security credentials</p>
                </div>
              </div>
              <button
                onClick={() => { setPwdModalOpen(false); setPwdError(""); setPwdMsg(""); }}
                style={{ background: "none", border: "none", color: "var(--txt3)", fontSize: 18, cursor: "pointer", padding: "2px 6px" }}
              >
                ✕
              </button>
            </div>

            {pwdError && (
              <div style={{ padding: "8px 12px", borderRadius: 10, background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)", color: "#ef4444", fontSize: 12, fontWeight: 700, marginBottom: 12 }}>
                ⚠️ {pwdError}
              </div>
            )}
            {pwdMsg && (
              <div style={{ padding: "8px 12px", borderRadius: 10, background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", color: "#22c55e", fontSize: 12, fontWeight: 700, marginBottom: 12 }}>
                ✅ {pwdMsg}
              </div>
            )}

            <form onSubmit={handleChangePassword}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "var(--txt2)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>
                  Current Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type={pwdShowCurrent ? "text" : "password"}
                    value={pwdCurrent}
                    onChange={e => setPwdCurrent(e.target.value)}
                    placeholder="Enter current password"
                    required
                    style={{
                      width: "100%", padding: "10px 38px 10px 12px", borderRadius: 12,
                      border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                      background: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)",
                      color: "var(--txt)", fontSize: 13, outline: "none", boxSizing: "border-box"
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPwdShowCurrent(!pwdShowCurrent)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--txt3)", cursor: "pointer" }}
                  >
                    {pwdShowCurrent ? "👁️" : "👁️‍🗨️"}
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "var(--txt2)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>
                  New Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type={pwdShowNew ? "text" : "password"}
                    value={pwdNew}
                    onChange={e => setPwdNew(e.target.value)}
                    placeholder="Min 4 characters"
                    required
                    style={{
                      width: "100%", padding: "10px 38px 10px 12px", borderRadius: 12,
                      border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                      background: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)",
                      color: "var(--txt)", fontSize: 13, outline: "none", boxSizing: "border-box"
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPwdShowNew(!pwdShowNew)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--txt3)", cursor: "pointer" }}
                  >
                    {pwdShowNew ? "👁️" : "👁️‍🗨️"}
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "var(--txt2)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>
                  Confirm New Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type={pwdShowConfirm ? "text" : "password"}
                    value={pwdConfirm}
                    onChange={e => setPwdConfirm(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                    style={{
                      width: "100%", padding: "10px 38px 10px 12px", borderRadius: 12,
                      border: `1px solid ${dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                      background: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)",
                      color: "var(--txt)", fontSize: 13, outline: "none", boxSizing: "border-box"
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setPwdShowConfirm(!pwdShowConfirm)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "var(--txt3)", cursor: "pointer" }}
                  >
                    {pwdShowConfirm ? "👁️" : "👁️‍🗨️"}
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => { setPwdModalOpen(false); setPwdError(""); setPwdMsg(""); }}
                  style={{
                    flex: 1, padding: "10px", borderRadius: 12, border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
                    background: "none", color: "var(--txt2)", fontSize: 13, fontWeight: 800, cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pwdLoading}
                  style={{
                    flex: 2, padding: "10px", borderRadius: 12, border: "none",
                    background: "linear-gradient(135deg, #c2512d, #c2512d)", color: "#fff",
                    fontSize: 13, fontWeight: 900, cursor: pwdLoading ? "wait" : "pointer",
                    boxShadow: "0 4px 16px rgba(194,81,45,0.35)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6
                  }}
                >
                  {pwdLoading ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOBILE FULL-SCREEN LIVE SEARCH DROPDOWN OVERLAY */}
      {isMobile && mobileSearchOpen && (
        <div style={{
          position: "fixed", top: 66, left: 0, right: 0, bottom: 0,
          background: dark ? "rgba(36, 35, 32, 0.97)" : "rgba(237, 233, 226, 0.97)",
          backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
          zIndex: 99999, overflowY: "auto", padding: "16px 14px 80px",
          display: "flex", flexDirection: "column", gap: 8,
          animation: "fadeUp 0.2s cubic-bezier(0.25, 1, 0.35, 1)"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, padding: "0 4px" }}>
            <span style={{ fontSize: 11, fontWeight: 900, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>
              {searchVal ? `Results (${matchingResults.length})` : "Active Employees"}
            </span>
            <span
              onClick={handleCloseSearch}
              style={{ fontSize: 12, color: "var(--ac)", fontWeight: 800, cursor: "pointer" }}
            >Close ✕</span>
          </div>

          {matchingResults.length > 0 ? (
            matchingResults.map(emp => (
              <div
                key={emp.id}
                onClick={() => handleSelectEmp(emp)}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                  padding: "12px 14px", borderRadius: 16, cursor: "pointer",
                  background: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.02)",
                  border: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)", transition: "all 0.15s ease"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                  <div style={{ width: 42, height: 42, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "2px solid rgba(212,107,62,0.3)" }}>
                    {emp.photo
                      ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 900, color: "#fff" }}>{emp.avatar || emp.name?.slice(0, 2).toUpperCase()}</div>}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {emp.name}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 10, color: "var(--ac)", fontFamily: "'IBM Plex Mono',monospace", fontWeight: 700, background: "rgba(194,81,45,0.1)", padding: "1px 6px", borderRadius: 4 }}>
                        {emp.id}
                      </span>
                      <span style={{ fontSize: 11, color: "var(--txt3)", fontWeight: 600 }}>
                        {emp.department || "General"}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span style={{
                    fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 6,
                    background: emp.status === "active" ? "rgba(0,229,168,0.15)" : "rgba(248,113,113,0.15)",
                    color: emp.status === "active" ? "#246353" : "#f87171",
                    border: emp.status === "active" ? "1px solid rgba(0,229,168,0.3)" : "1px solid rgba(248,113,113,0.3)"
                  }}>
                    {emp.status || "active"}
                  </span>
                  <span style={{ color: "var(--txt3)", fontSize: 14, fontWeight: 800 }}>→</span>
                </div>
              </div>
            ))
          ) : (
            <div style={{ padding: "36px 16px", textAlign: "center", color: "var(--txt3)" }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🔍</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "var(--txt)" }}>No employees found</div>
              <div style={{ fontSize: 12, marginTop: 4, color: "var(--txt3)" }}>No matching results for "{searchVal}"</div>
            </div>
          )}
        </div>
      )}
    </>
  );
}


function EmpSidebarStatus({ token }) {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    if (!token) { setStatus(null); return; }
    const today = getTodayStr();
    apiCall("/attendance/my", "GET", null, token)
      .then(att => {
        const list = Array.isArray(att) ? att : [];
        const rec = list.find(r => r.date === today);
        setStatus(rec ? rec.status : "Not Marked");
      }).catch(() => setStatus(null));
  }, [token]);
  const cfg = {
    "Present": { color: "var(--gr)", bg: "var(--grd)", border: "var(--grb)", icon: "✅" },
    "Late": { color: "var(--ye)", bg: "var(--yed)", border: "var(--yeb)", icon: "⏰" },
    "Absent": { color: "var(--re)", bg: "var(--red)", border: "var(--reb)", icon: "❌" },
    "Half Day": { color: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "🕑" },
    "On Leave": { color: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "🏖️" },
    "Not Marked": { color: "var(--txt3)", bg: "var(--card2)", border: "var(--bdr)", icon: "⏳" },
    "Vacation": { color: "var(--gr)", bg: "var(--grd)", border: "var(--grb)", icon: "🌴" },
  };
  const c = cfg[status] || cfg["Not Marked"];
  return (
    <div style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: "10px 12px" }}>
      <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 5 }}>Today's Status</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 14 }}>{c.icon}</span>
        <span style={{ fontSize: 12, fontWeight: 900, color: c.color }}>{status || "Loading..."}</span>
      </div>
    </div>
  );
}

function SidebarWeather() {
  const [data, setData] = useState(null);
  const [city, setCity] = useState("Locating...");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;

    const loadWeather = (lat, lon) => {
      // Primary: Open-Meteo (free, no key)
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`)
        .then(r => { if (!r.ok) throw new Error("meteo-fail"); return r.json(); })
        .then(d => {
          if (!dead) {
            if (d && d.current_weather) setData(d.current_weather);
            else throw new Error("no-data");
          }
        })
        .catch(() => {
          // Fallback: wttr.in (free, no key, always works)
          fetch(`https://wttr.in/${lat},${lon}?format=j1`)
            .then(r => r.json())
            .then(d => {
              if (!dead && d.current_condition && d.current_condition[0]) {
                const c = d.current_condition[0];
                setData({
                  temperature: parseFloat(c.temp_C),
                  windspeed: parseFloat(c.windspeedKmph),
                  weathercode: parseInt(c.weatherCode),
                });
              } else if (!dead) setFailed(true);
            })
            .catch(() => { if (!dead) setFailed(true); });
        });
    };

    const useHyderabad = () => {
      if (dead) return;
      setCity("Hyderabad");
      loadWeather(17.385, 78.4867);
    };

    if (!navigator.geolocation) { useHyderabad(); return; }

    // 5 second fallback timer
    const timer = setTimeout(useHyderabad, 5000);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer);
        if (dead) return;
        const { latitude, longitude } = pos.coords;
        setCity("Your Area");
        loadWeather(latitude, longitude);
        // Try to get precise city name
        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`)
          .then(r => r.json())
          .then(d => {
            if (dead) return;
            const name = d.address?.city || d.address?.town || d.address?.village || d.address?.county || d.address?.state;
            if (name) setCity(name);
          })
          .catch(() => { });
      },
      () => { clearTimeout(timer); useHyderabad(); },
      { timeout: 8000, maximumAge: 300000, enableHighAccuracy: false }
    );

    return () => { dead = true; clearTimeout(timer); };
  }, []);

  const getWeatherIcon = (code) => {
    // wttr.in codes (e.g. 113=sunny, 116=partly cloudy, etc.)
    if (code === 113) return "☀️";
    if (code === 116) return "⛅";
    if ([119, 122].includes(code)) return "☁️";
    if ([143, 248, 260].includes(code)) return "🌫️";
    if ([176, 263, 266, 281, 284, 293, 296, 299, 302, 305, 308, 353, 356, 359].includes(code)) return "🌧️";
    if ([179, 182, 185, 311, 314, 317, 320, 323, 326, 329, 332, 335, 338, 350, 362, 365, 368, 371, 374, 377].includes(code)) return "❄️";
    if ([386, 389, 392, 395].includes(code)) return "⛈️";
    // Open-Meteo codes (0-99)
    if (code === 0) return "☀️";
    if (code <= 3) return "⛅";
    if (code <= 48) return "🌫️";
    if (code <= 67) return "🌧️";
    if (code <= 77) return "❄️";
    if (code <= 82) return "🌦️";
    return "⛈️";
  };

  const isLocating = city === "Locating...";
  const code = data ? (data.weathercode ?? data.weather_code ?? 0) : 0;

  return (
    <div style={{ background: "linear-gradient(135deg,var(--grd),var(--acg2))", border: "1px solid var(--grb)", borderRadius: 14, padding: "10px 12px", boxShadow: "var(--in-sm)" }}>
      <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 5 }}>
        {isLocating ? "📡 Locating..." : `📍 ${city} Weather`}
      </div>
      {data ? (
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 18 }}>{getWeatherIcon(code)}</span>
          <div>
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--gr)", fontFamily: "'IBM Plex Mono',monospace" }}>{Math.round(data.temperature)}°C</div>
            <div style={{ fontSize: 9, color: "var(--txt3)", marginTop: 1 }}>{data.windspeed} km/h wind</div>
          </div>
        </div>
      ) : failed ? (
        <div style={{ fontSize: 10, color: "var(--txt3)" }}>⚠️ Weather unavailable</div>
      ) : (
        <div style={{ fontSize: 11, color: "var(--txt3)" }}>
          {isLocating ? "Getting location..." : "Loading weather..."}
        </div>
      )}
    </div>
  );
}

const QUOTES = [
  "Success is not final, failure is not fatal.",
  "Work hard in silence, let success make noise.",
  "Dream big. Start small. Act now.",
  "Every expert was once a beginner.",
  "Focus on progress, not perfection.",
  "Your only limit is your mind.",
  "Push yourself because no one else will.",
  "Great things never come from comfort zones.",
  "Don't watch the clock; do what it does. Keep going.",
  "Believe you can and you're halfway there.",
];

function SidebarQuote() {
  const quote = QUOTES[new Date().getDay() % QUOTES.length];
  return (
    <div style={{ background: "linear-gradient(135deg,rgba(194,81,45,0.07),rgba(212,107,62,0.04))", border: "1px solid rgba(194,81,45,0.12)", borderRadius: 12, padding: "10px 12px" }}>
      <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 5 }}>Daily Quote</div>
      <div style={{ fontSize: 10, color: "var(--txt2)", lineHeight: 1.5, fontStyle: "italic" }}>"{quote}"</div>
    </div>
  );
}

// ─── BOTTOM NAV ───────────────────────────────────────────────────────────────
const BNav = React.memo(function BNav({ active, setActive, role, pendingLeaves, seenLeaves, dark }) {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 900);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  useEffect(() => {
    if (!isMobile) return;

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.pageYOffset || document.documentElement.scrollTop || 0;
          const diff = currentY - lastScrollY.current;

          // If near top of page, always expand to full form
          if (currentY <= 30) {
            setIsCollapsed(false);
          } else if (diff > 10 && currentY > 50) {
            // Scrolling down -> collapse to mini-dock
            setIsCollapsed(true);
          } else if (diff < -6) {
            // Scrolling up -> expand back to full dock
            setIsCollapsed(false);
          }

          lastScrollY.current = Math.max(0, currentY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isMobile]);

  const empTabs = useMemo(() => [
    { id: "dashboard", label: "Home", icon: <Ic n="home" s={20} /> },
    { id: "attendance", label: "Attend", icon: <Ic n="clock" s={20} /> },
    { id: "leave", label: "Leave", icon: <Ic n="doc" s={20} /> },
    { id: "history", label: "History", icon: <Ic n="hist" s={20} /> },
    { id: "about", label: "About", icon: <Ic n="info" s={20} /> }
  ], []);

  const adminTabs = useMemo(() => [
    { id: "admin-dashboard", label: "Home", icon: <Ic n="home" s={20} /> },
    { id: "admin-employees", label: "Staff", icon: <Ic n="users" s={20} /> },
    { id: "admin-allemployees", label: "All Emp", icon: <Ic n="users" s={20} /> },
    { id: "admin-attendance", label: "Records", icon: <Ic n="clock" s={20} /> },
    {
      id: "admin-leaves",
      label: "Leaves",
      badge: pendingLeaves > 0 ? pendingLeaves : undefined,
      icon: <Ic n="doc" s={20} />
    }
  ], [pendingLeaves]);

  const tabs = role === "admin" ? adminTabs : empTabs;

  const handleSelectTab = useCallback((item) => {
    setActive(item.id);
  }, [setActive]);

  if (!isMobile) return null;

  return (
    <div
      className={`portal-mobile-dock-wrapper ${isCollapsed ? "collapsed" : ""} ${dark ? "portal-mobile-dock-dark" : "portal-mobile-dock-light"}`}
      style={{
        position: "fixed",
        bottom: isCollapsed
          ? "calc(12px + env(safe-area-inset-bottom, 0px) * 0.3)"
          : "calc(21px + env(safe-area-inset-bottom, 0px) * 0.3)",
        left: 0,
        right: 0,
        zIndex: 200,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        transition: "bottom 0.35s cubic-bezier(0.25, 1, 0.35, 1)",
      }}
      onClick={() => {
        if (isCollapsed) setIsCollapsed(false);
      }}
    >
      <div
        style={{
          pointerEvents: "auto",
          touchAction: "none",
          width: isCollapsed ? "min(320px, calc(100vw - 32px))" : "min(398px, calc(100vw - 24px))",
          flexShrink: 0,
        }}
      >
        <LiquidGlassNav
          variant="dock"
          items={tabs}
          activeId={active}
          onSelect={handleSelectTab}
          id="portal-mobile-liquid-nav"
          collapsed={isCollapsed}
          darkMode={dark}
          fadeGradient={true}
        />
      </div>
    </div>
  );
});

// ─── EMP DASHBOARD ────────────────────────────────────────────────────────────
function EmpDash({ user, token, setActive, onUserUpdate, planInfo, dk }) {
  const [att, setAtt] = useState([]);
  const [myLeaves, setMyLeaves] = useState([]);
  const [ld, setLd] = useState(true);
  const [photoPreview, setPhotoPreview] = useState(user?.photo || null);
  const [photoFile, setPhotoFile] = useState(null);
  const [phOk, setPhOk] = useState("");
  const [phErr, setPhErr] = useState("");
  const [phLd, setPhLd] = useState(false);
  const [showFaceScanModal, setShowFaceScanModal] = useState(false);
  const [showSelfEnrollModal, setShowSelfEnrollModal] = useState(false);
  const [passPromptModal, setPassPromptModal] = useState(false);
  const [empPassInput, setEmpPassInput] = useState("");
  const [hasFaceEnrolled, setHasFaceEnrolled] = useState(!!user?.faceDescriptor);

  const hasFaceIdFeature = !planInfo || planInfo.features?.aiRecognition !== false;
  const fileRef = useRef();

  useEffect(() => {
    Promise.all([
      apiCall("/attendance/my", "GET", null, token).catch(() => []),
      apiCall("/leave", "GET", null, token).catch(() => [])
    ]).then(([a, l]) => {
      setAtt(a || []);
      const userLeaves = (l || []).filter(item => item.employeeId === user?.id || item.employeeName === user?.name);
      setMyLeaves(userLeaves);
    }).finally(() => setLd(false));
  }, [token, user]);

  useEffect(() => {
    if (!photoFile) setPhotoPreview(user?.photo || null);
  }, [user?.photo]);

  const handleFaceCheckin = async (descriptor) => {
    try {
      const res = await apiCall("/attendance/face-checkin", "POST", { descriptor }, token);
      setAtt(p => [res, ...p]);
      alert("✅ AI Face Check-in Successful! Status: " + res.status);
      setShowFaceScanModal(false);
    } catch (e) {
      alert("❌ " + (e.message || "Face check-in failed"));
    }
  };

  const handleSelfEnrollFace = async (descriptor) => {
    try {
      await apiCall("/auth/employee/my-face", "PUT", { descriptor, password: empPassInput }, token);
      alert("✅ Face ID enrolled successfully!");
      setHasFaceEnrolled(true);
      setShowSelfEnrollModal(false);
      setEmpPassInput("");
    } catch (e) {
      alert("❌ " + (e.message || "Face enrollment failed"));
    }
  };

  const onPhotoSelect = (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setPhErr("Image must be under 5MB."); return; }
    if (!file.type.startsWith("image/")) { setPhErr("Please select an image file."); return; }
    setPhErr("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX = 100;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.6);
        setPhotoPreview(compressed); setPhotoFile(compressed);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const savePhoto = async () => {
    if (!photoFile) { setPhErr("Please select a photo first."); return; }
    setPhErr(""); setPhOk(""); setPhLd(true);
    try {
      const res = await apiCall("/auth/employee/photo", "PUT", { photo: photoFile }, token);
      const updated = { ...user, photo: res.photo };
      localStorage.setItem("ams_user", JSON.stringify(updated));
      if (onUserUpdate) onUserUpdate(updated);
      setPhOk("Photo updated!"); setPhotoFile(null);
    } catch (e) { setPhErr(e.message); } finally { setPhLd(false); }
  };

  const removePhoto = async () => {
    setPhErr(""); setPhOk(""); setPhLd(true);
    try {
      await apiCall("/auth/employee/photo", "PUT", { photo: "" }, token);
      const updated = { ...user, photo: null };
      localStorage.setItem("ams_user", JSON.stringify(updated));
      if (onUserUpdate) onUserUpdate(updated);
      setPhotoPreview(null); setPhotoFile(null); setPhOk("Photo removed.");
    } catch (e) { setPhErr(e.message); } finally { setPhLd(false); }
  };

  if (ld) return <Ld />;

  const p = att.filter(a => a.status === "Present").length;
  const l = att.filter(a => a.status === "Late").length;
  const ab = att.filter(a => a.status === "Absent").length;
  const hd = att.filter(a => a.status === "Half Day").length;
  const rate = att.length ? Math.round(((p + l + hd * 0.5) / att.length) * 100) : 0;
  const approvedLeavesCount = myLeaves.filter(lev => lev.status === "Approved").length;

  const hr = new Date().getHours();
  const today = att.find(r => r.date === getTodayStr());

  // Calculate average working hours for employee
  const completedRecs = att.filter(a => a.checkIn && a.checkOut);
  let avgHoursStr = "N/A";
  if (completedRecs.length > 0) {
    let totalMinutes = 0;
    completedRecs.forEach(r => {
      const [inH, inM] = r.checkIn.split(":").map(Number);
      const [outH, outM] = r.checkOut.split(":").map(Number);
      const diff = (outH * 60 + outM) - (inH * 60 + inM);
      if (diff > 0) totalMinutes += diff;
    });
    const avgM = Math.round(totalMinutes / completedRecs.length);
    const hrs = Math.floor(avgM / 60);
    const mins = avgM % 60;
    avgHoursStr = `${hrs}h ${mins}m`;
  }

  // Last 7 days personal trend
  const last7 = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const rec = att.find(a => a.date === dateStr);
    return {
      day: d.toLocaleDateString("en-IN", { weekday: "short" }),
      status: rec ? rec.status : "Absent",
      checkIn: rec?.checkIn || null,
      val: rec ? (rec.status === "Present" ? 100 : rec.status === "Late" ? 80 : rec.status === "Half Day" ? 50 : 20) : 0
    };
  });

  const cardBg = dk ? "var(--card)" : "var(--card)";
  const cardBorder = dk ? "rgba(245,242,235,0.08)" : "rgba(255,255,255,0.75)";
  const cardShadow = "var(--sh)";

  return (
    <div className="page" style={{ width: "100%", maxWidth: 1200, margin: "0 auto" }}>
      {/* ── 1. WARM NEUMORPHIC HERO BANNER + QUICK ACTIONS CARD ── */}
      <div style={{
        display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 16, marginBottom: 20
      }} className="hero-grid-row">
        {/* Welcome Banner */}
        <div style={{
          borderRadius: 28, padding: "28px 24px 24px",
          background: dk
            ? "linear-gradient(135deg, #3c2b25 0%, #2f2a26 48%, #213731 100%)"
            : "linear-gradient(135deg, #df8a68 0%, #cd6944 48%, #3c8874 100%)",
          position: "relative", overflow: "hidden",
          border: dk ? "1px solid rgba(245, 242, 235, 0.09)" : "1px solid rgba(255, 255, 255, 0.35)",
          boxShadow: dk ? "12px 12px 26px #141311, -8px -8px 20px #33312d" : "10px 10px 26px rgba(176,162,148,0.45), -6px -6px 18px rgba(255,255,255,0.72)"
        }}>
          {/* Floating orbital motion graphics */}
          <div style={{ position: "absolute", top: -48, right: 24, width: 146, height: 146, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 55%, transparent 80%)", filter: "blur(14px)", animation: "heroPulse 6.5s ease-in-out infinite" }} />
          <div style={{ position: "absolute", top: -38, right: -34, width: 184, height: 184, borderRadius: "50%", border: "1.5px dashed rgba(255,255,255,0.28)", animation: "nmOrbitSpin 28s linear infinite", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: -40, right: 32, width: 112, height: 112, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.22)", animation: "nmOrbitSpinRev 22s linear infinite", pointerEvents: "none" }} />
          <div className="hero-shine" />

          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.86)", letterSpacing: ".02em", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
              <span>{hr < 12 ? "☀️" : hr < 17 ? "🌤️" : "🌙"}</span>
              {hr < 12 ? "Good Morning" : hr < 17 ? "Good Afternoon" : "Good Evening"}
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700, color: "#fff", letterSpacing: "-0.035em", lineHeight: 1.2, marginBottom: 8 }}>
              Welcome back, <span style={{ color: "#fff7ec" }}>{(user?.name || "Employee").split(" ")[0]}! 👋</span>
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.80)", fontWeight: 500, maxWidth: 360, lineHeight: 1.5 }}>
              Here's your attendance overview and daily activity summary.
            </div>
          </div>
        </div>

        {/* Quick Actions Card */}
        <div style={{
          borderRadius: 26, padding: "20px 20px",
          background: cardBg,
          backdropFilter: "blur(20px)",
          border: `1px solid ${cardBorder}`,
          boxShadow: cardShadow,
          display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: "var(--txt)", marginBottom: 12 }}>
            Quick Actions
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button
              onClick={() => setActive("attendance")}
              style={{
                padding: "9px 10px", borderRadius: 12, border: "1px solid rgba(0,229,168,0.25)",
                background: "rgba(0,229,168,0.08)", color: "var(--gr)",
                fontSize: 11, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6
              }}
            >
              ⏱️ Mark Attendance
            </button>
            <button
              onClick={() => setActive("leave")}
              style={{
                padding: "9px 10px", borderRadius: 12, border: "1px solid rgba(255,190,0,0.25)",
                background: "rgba(255,190,0,0.08)", color: "#ffbe00",
                fontSize: 11, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6
              }}
            >
              📅 Apply Leave
            </button>
            <button
              onClick={() => setActive("leave")}
              style={{
                padding: "9px 10px", borderRadius: 12, border: "1px solid rgba(212,107,62,0.25)",
                background: "rgba(212,107,62,0.08)", color: "var(--ac)",
                fontSize: 11, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6
              }}
            >
              📋 View My Leaves
            </button>
            <button
              onClick={() => setActive("history")}
              style={{
                padding: "9px 10px", borderRadius: 12, border: "1px solid var(--grb)",
                background: "var(--grd)", color: "var(--gr)",
                fontSize: 11, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 6
              }}
            >
              📜 View History
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. KPI CARDS ROW (5 CARDS MATCHING REFERENCE IMAGE 2) ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12, marginBottom: 20 }} className="stats-row emp-stats-row">
        {[
          { label: "Total Days", val: att.length, color: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "cal" },
          { label: "Present", val: p, sub: `${att.length ? Math.round((p / att.length) * 100) : 0}%`, color: "var(--gr)", bg: "var(--grd)", border: "var(--grb)", icon: "ok" },
          { label: "Late", val: l, sub: `${att.length ? Math.round((l / att.length) * 100) : 0}%`, color: "var(--ye)", bg: "var(--yed)", border: "var(--yeb)", icon: "clock" },
          { label: "Absent", val: ab, sub: `${att.length ? Math.round((ab / att.length) * 100) : 0}%`, color: "var(--re)", bg: "var(--red)", border: "var(--reb)", icon: "x" },
          { label: "Leaves Taken", val: approvedLeavesCount, sub: `${att.length ? Math.round((approvedLeavesCount / Math.max(att.length, 1)) * 100) : 0}%`, color: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "doc" },
        ].map((card) => (
          <div key={card.label} style={{
            background: cardBg,
            border: `1px solid ${cardBorder}`, borderRadius: 18, padding: "18px 14px",
            boxShadow: cardShadow,
            transition: "all 0.2s ease"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: card.bg, border: `1px solid ${card.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Ic n={card.icon} s={15} c={card.color} />
              </div>
              {card.sub && <span style={{ fontSize: 10, fontWeight: 800, color: card.color, background: `${card.color}18`, padding: "2px 6px", borderRadius: 6 }}>{card.sub}</span>}
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: "var(--txt)", lineHeight: 1, marginBottom: 4 }}>
              {card.val}
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".04em" }}>
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* ── 3. MIDDLE ROW (MY ATTENDANCE BAR CHART, TODAY'S STATUS, RECENT ACTIVITY) ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 14, marginBottom: 20 }} className="analytics-3col-row">
        {/* My Attendance (Last 7 Days Bar Chart) */}
        <div style={{
          background: cardBg,
          border: `1px solid ${cardBorder}`, borderRadius: 22, padding: "20px 18px",
          boxShadow: cardShadow, display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)" }}>My Attendance (Last 7 Days)</div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "var(--txt3)", background: dk ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)", padding: "3px 8px", borderRadius: 8 }}>7 Days</span>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120, padding: "0 2px" }}>
            {last7.map((d, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div style={{ width: "100%", height: 100, display: "flex", flexDirection: "column", justifyContent: "flex-end", borderRadius: 8, overflow: "hidden", background: dk ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)" }}>
                  <div style={{
                    width: "100%", height: `${d.val}%`,
                    background: d.status === "Present" ? "linear-gradient(180deg,#246353,#059669)" : d.status === "Late" ? "linear-gradient(180deg,#ffbe00,#d97706)" : "linear-gradient(180deg,#ff6b6b,#dc2626)",
                    borderRadius: "6px 6px 0 0", transition: "all 0.4s ease"
                  }} />
                </div>
                <div style={{ fontSize: 9, color: "var(--txt3)", fontWeight: 800 }}>{d.day}</div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--txt2)", fontWeight: 700 }}>
              <div style={{ width: 8, height: 8, borderRadius: 99, background: "#246353" }} /> Present
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--txt2)", fontWeight: 700 }}>
              <div style={{ width: 8, height: 8, borderRadius: 99, background: "#ffbe00" }} /> Late
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--txt2)", fontWeight: 700 }}>
              <div style={{ width: 8, height: 8, borderRadius: 99, background: "#ff6b6b" }} /> Absent
            </div>
          </div>
        </div>

        {/* Today's Status Card */}
        <div style={{
          background: cardBg,
          border: `1px solid ${cardBorder}`, borderRadius: 22, padding: "20px 18px",
          boxShadow: cardShadow, display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)" }}>Today's Status</div>
            {today ? <Bdg s={today.status} /> : <span className="bdg b-a">Not Marked</span>}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            <div style={{ background: dk ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", border: `1px solid ${cardBorder}`, borderRadius: 14, padding: "12px", textAlign: "center" }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", marginBottom: 4 }}>Check In</div>
              <div style={{ fontSize: 18, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: today?.checkIn ? "#246353" : "var(--txt3)" }}>
                {today?.checkIn ? fmtTime(today.checkIn) : "--:--"}
              </div>
            </div>
            <div style={{ background: dk ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", border: `1px solid ${cardBorder}`, borderRadius: 14, padding: "12px", textAlign: "center" }}>
              <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", marginBottom: 4 }}>Check Out</div>
              <div style={{ fontSize: 18, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: today?.checkOut ? "#ff6b6b" : "var(--txt3)" }}>
                {today?.checkOut ? fmtTime(today.checkOut) : "--:--"}
              </div>
            </div>
          </div>

          {!today?.checkIn ? (
            <button
              onClick={() => setShowFaceScanModal(true)}
              style={{
                width: "100%", padding: "12px", borderRadius: 14, border: "none", cursor: "pointer",
                background: "linear-gradient(135deg, #c2512d, #d46b3e)", color: "#fff",
                fontSize: 12, fontWeight: 900, boxShadow: "0 6px 20px rgba(194,81,45,0.35)"
              }}
            >
              📷 AI Face Check-in 🤖
            </button>
          ) : (
            <button
              onClick={() => setActive("attendance")}
              style={{
                width: "100%", padding: "10px", borderRadius: 14, border: "1px solid rgba(36,99,83,0.3)",
                background: "rgba(36,99,83,0.1)", color: "var(--ac)",
                fontSize: 11, fontWeight: 800, cursor: "pointer"
              }}
            >
              View My Attendance →
            </button>
          )}
        </div>

        {/* Recent Activity Panel */}
        <div style={{
          background: cardBg,
          border: `1px solid ${cardBorder}`, borderRadius: 22, padding: "20px 18px",
          boxShadow: cardShadow
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)" }}>Recent Activity</div>
            <span onClick={() => setActive("history")} style={{ fontSize: 10, color: "var(--ac)", fontWeight: 800, cursor: "pointer" }}>View All →</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {att.slice(0, 3).map((r, i) => (
              <div key={r.id || i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 12, background: dk ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: `1px solid ${cardBorder}` }}>
                <div style={{ width: 8, height: 8, borderRadius: 99, background: r.status === "Present" ? "#246353" : r.status === "Late" ? "#ffbe00" : "#ff6b6b", flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: "var(--txt)" }}>{r.status} check-in</div>
                  <div style={{ fontSize: 10, color: "var(--txt3)" }}>{fmtDate(r.date)} {r.checkIn ? `• ${fmtTime(r.checkIn)}` : ""}</div>
                </div>
              </div>
            ))}
            {att.length === 0 && <div style={{ fontSize: 11, color: "var(--txt3)", textAlign: "center", padding: "16px" }}>No activity yet</div>}
          </div>
        </div>
      </div>

      {/* ── 4. BOTTOM SPARKLINE CARDS ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }} className="bottom-sparkline-row">
        {[
          { label: "This Month", val: `${rate}%`, title: "Attendance Rate", color: "#d46b3e", points: "0,20 15,14 30,18 45,8 60,12 75,5 90,10" },
          { label: "Avg. Working Hours", val: avgHoursStr, title: "Daily Average", color: "#e0714d", points: "0,18 15,10 30,14 45,6 60,16 75,8 90,4" },
          { label: "Leaves Taken", val: `${approvedLeavesCount}`, title: "Approved Leaves", color: "#246353", points: "0,22 15,20 30,22 45,22 60,18 75,20 90,22" },
          { label: "Overtime", val: "N/A", title: "Monthly OT", color: "#f97316", points: "0,18 15,14 30,16 45,8 60,12 75,4 90,8" },
        ].map((card, i) => (
          <div key={`emp_spark_${i}`} style={{
            background: cardBg,
            border: `1px solid ${cardBorder}`, borderRadius: 18, padding: "16px 16px",
            boxShadow: cardShadow, display: "flex", flexDirection: "column", justifyContent: "space-between"
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 4, marginBottom: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", lineHeight: 1.2 }}>{card.label}</span>
              <span style={{ fontSize: 9, fontWeight: 700, color: card.color, background: `${card.color}15`, padding: "2px 6px", borderRadius: 6, whiteSpace: "nowrap", flexShrink: 0 }}>{card.title}</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
              <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: "var(--txt)" }}>
                {card.val}
              </div>
              <svg width={70} height={26} viewBox="0 0 90 26" style={{ overflow: "visible" }}>
                <polyline fill="none" stroke={card.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={card.points} />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


// ─── GEOFENCE CONFIG ─────────────────────────────────────────────────────────
const OFFICE_LAT = 26.870200;
const OFFICE_LNG = 80.982200;
const OFFICE_RADIUS_M = 150;

const getDistanceMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const checkLocation = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) { reject("Location not supported by your browser."); return; }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const dist = Math.round(getDistanceMeters(pos.coords.latitude, pos.coords.longitude, OFFICE_LAT, OFFICE_LNG));
      if (dist <= OFFICE_RADIUS_M) resolve();
      else reject(`You are ${dist}m away from office. Must be within ${OFFICE_RADIUS_M}m to mark attendance.`);
    },
    (err) => {
      if (err.code === 1) reject("Location permission denied. Please allow location access.");
      else if (err.code === 2) reject("Location unavailable. Please check your GPS.");
      else reject("Could not get your location. Please try again.");
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
});

function MarkAttend({ user, token }) {
  const [rec, setRec] = useState(null); const [ld, setLd] = useState(true);
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const [locLd, setLocLd] = useState(false);

  const [lunchMsg, setLunchMsg] = useState("");
  const [lunchErr, setLunchErr] = useState("");

  const hLunchOut = async () => {
    setLunchErr(""); setLocLd(true);
    try {
      await checkLocation();
      const r = await apiCall("/attendance/lunch-out", "POST", {}, token);
      setRec(r); setLunchMsg(`🍽️ Lunch break started at ${fmtTime(r.lunchOut)}`);
    } catch (e) {
      const m = typeof e === "string" ? e : e.message;
      if (m === "LUNCH_TOO_EARLY") setLunchErr("⏰ Afternoon mark allowed after 1:00 PM.");
      else if (m === "LUNCH_TOO_LATE") setLunchErr("🚫 After 2:10 PM Noon mark will not allow. Half Day marked.");
      else setLunchErr(m);
    }
    finally { setLocLd(false); }
  };

  const hLunchIn = async () => {
    setLunchErr(""); setLocLd(true);
    try {
      await checkLocation();
      const r = await apiCall("/attendance/lunch-in", "POST", {}, token);
      setRec(r);
      if (r.lunchLateWarning) {
        setLunchErr(`⚠️ You are late! you came at ${fmtTime(r.lunchIn)} — lunch break ends at 2:00 PM.`);
      } else {
        setLunchMsg(`✓ Back from lunch at ${fmtTime(r.lunchIn)}`);
      }
    } catch (e) { setLunchErr(typeof e === "string" ? e : e.message); }
    finally { setLocLd(false); }
  };

  useEffect(() => {
    if (!token) { setLd(false); return; }
    apiCall("/attendance/my", "GET", null, token)
      .then(d => { const list = Array.isArray(d) ? d : []; setRec(list.find(r => r.date === getTodayStr()) || null); })
      .catch(() => setRec(null))
      .finally(() => setLd(false));
  }, [token]);
  const hIn = async () => {
    setErr(""); setLocLd(true);
    try {
      await checkLocation();
      const r = await apiCall("/attendance/checkin", "POST", { employeeName: user.name, department: user.department }, token);
      setRec(r);
      if (r.isHalfDayCheckin) setMsg(`✓ Checked in at ${fmtTime(r.checkIn)} — Marked Half Day`);
      else if (r.status === "Late") setMsg(`✓ Checked in at ${fmtTime(r.checkIn)} — Marked Late`);
      else setMsg(`✓ Checked in at ${fmtTime(r.checkIn)} — Present`);
    } catch (e) {
      const msg = typeof e === "string" ? e : e.message;
      if (msg === "TOO_EARLY") setErr("⏰ Check-in allowed at 10 AM, You are to early!");
      else if (msg === "CHECKIN_BLOCKED") setErr("⏰ Check-in time over! you are not permitted to Check-in after 10:30. Marked Half Day.");
      else setErr(msg);
    }
    finally { setLocLd(false); }
  };
  const hOut = async () => {
    setErr(""); setLocLd(true);
    try {
      await checkLocation();
      const r = await apiCall("/attendance/checkout", "PUT", {}, token);
      setRec(r);
      if (r.earlyCheckout) setMsg(`✓ Checked out at ${fmtTime(r.checkOut)} — Marked Half Day`);
      else setMsg(`✓ Checked out at ${fmtTime(r.checkOut)}`);
    } catch (e) { setErr(typeof e === "string" ? e : e.message); }
    finally { setLocLd(false); }
  };

  if (ld) return <Ld />;
  return (
    <div className="page">
      <div className="ph"><div className="ph-t">Mark Attendance</div><div className="ph-s">Record your check-in and check-out for today.</div></div>
      {msg && <div className="alert-ok"><Ic n="ok" s={14} />{msg}</div>}
      {err && <div className="alert-err"><Ic n="x" s={14} />{err}</div>}
      <div className="card">
        <div className="today-top">
          <div><div className="today-ttl">{fmtDate(getTodayStr())}</div><div className="today-sub">Office 10:00 AM · Grace 10 min</div></div>
          {rec ? <Bdg s={rec.status} /> : <span className="bdg b-a">Not Marked</span>}
        </div>
        <div style={{ background: "linear-gradient(145deg,rgba(194,81,45,0.08),rgba(34,212,160,0.05))", border: "1px solid rgba(194,81,45,0.18)", borderRadius: 22, padding: "22px 18px 18px", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -50, right: -40, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle,rgba(194,81,45,0.18) 0%,transparent 70%)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: -40, left: 10, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle,rgba(34,212,160,0.12) 0%,transparent 70%)", pointerEvents: "none" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1px 1fr", marginBottom: 18, background: "rgba(255,255,255,0.04)", border: "1px solid var(--bdr)", borderRadius: 18, overflow: "hidden" }}>
            <div style={{ padding: "18px 14px", textAlign: "center" }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(34,212,160,0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
                <Ic n="clock" s={15} c="var(--gr)" />
              </div>
              <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>Check In</div>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 22, fontWeight: 700, color: rec?.checkIn ? "var(--gr)" : "var(--txt3)", letterSpacing: "-0.02em", marginBottom: 5 }}>{rec?.checkIn ? fmtTime(rec.checkIn) : "--:--"}</div>
              <div style={{ fontSize: 10, color: "var(--txt3)", fontWeight: 600 }}>Before 10:10 = Present</div>
            </div>
            <div style={{ background: "var(--bdr)" }} />
            <div style={{ padding: "18px 14px", textAlign: "center" }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(248,113,113,0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
                <Ic n="out" s={15} c="var(--re)" />
              </div>
              <div style={{ fontSize: 9, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>Check Out</div>
              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 22, fontWeight: 700, color: rec?.checkOut ? "var(--re)" : "var(--txt3)", letterSpacing: "-0.02em", marginBottom: 5 }}>{rec?.checkOut ? fmtTime(rec.checkOut) : "--:--"}</div>
              <div style={{ fontSize: 10, color: "var(--txt3)", fontWeight: 600 }}>Mark when leaving</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button
              style={{ padding: "clamp(10px,3vw,15px) clamp(6px,2vw,10px)", borderRadius: 16, border: "none", cursor: !!rec?.checkIn ? "not-allowed" : "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: "clamp(11px,3vw,14px)", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "all .22s", background: !!rec?.checkIn ? "rgba(255,255,255,0.06)" : "linear-gradient(135deg,#0bcc8e,#06a06e)", color: !!rec?.checkIn ? "var(--txt3)" : "#fff", boxShadow: !!rec?.checkIn ? "none" : "0 8px 24px rgba(11,204,142,0.28)", opacity: !!rec?.checkIn ? 0.5 : 1, overflow: "hidden" }}
              onClick={(e) => { if (!rec?.checkIn) { addRipple(e); hIn(); } }}
              disabled={!!rec?.checkIn || locLd}
            >
              <span style={{ width: 22, height: 22, borderRadius: 7, background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Ic n="ok" s={13} c="#fff" /></span>
              {rec?.checkIn ? "Checked In ✓" : "Mark Attendance"}
            </button>
            <button
              style={{ padding: "15px 10px", borderRadius: 16, border: (!rec?.checkIn || !!rec?.checkOut) ? "1px solid var(--bdr)" : "1px solid rgba(248,113,113,0.35)", cursor: (!rec?.checkIn || !!rec?.checkOut) ? "not-allowed" : "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "all .22s", background: rec?.checkIn && !rec?.checkOut ? "rgba(248,113,113,0.14)" : "rgba(255,255,255,0.04)", color: rec?.checkIn && !rec?.checkOut ? "var(--re)" : "var(--txt3)", opacity: (!rec?.checkIn || !!rec?.checkOut) ? 0.45 : 1, overflow: "hidden" }}
              onClick={(e) => { if (rec?.checkIn && !rec?.checkOut) { addRipple(e); hOut(); } }}
              disabled={!rec?.checkIn || !!rec?.checkOut || locLd}
            >
              <span style={{ width: 22, height: 22, borderRadius: 7, background: "rgba(248,113,113,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Ic n="out" s={13} c="var(--re)" /></span>
              {rec?.checkOut ? "Checked Out ✓" : "Mark Leaving"}
            </button>
          </div>
        </div>
        {/* Lunch Break Card */}
        {rec?.checkIn && !rec?.checkOut && !(rec?.status === "Half Day" && rec?.checkIn >= "14:00") && (
          <div className="card" style={{ marginTop: 16 }}>
            <div className="today-top">
              <div>
                <div className="today-ttl">🍽️ Lunch Return</div>
                <div className="today-sub">Back by 2:00 PM · Late after 2:10 PM</div>
              </div>
              {rec?.lunchIn
                ? <span className="bdg b-p">Back ✓</span>
                : <span className="bdg b-pn">Not Marked</span>}
            </div>
            {lunchMsg && <div className="alert-ok" style={{ marginBottom: 12 }}><Ic n="ok" s={14} />{lunchMsg}</div>}
            {lunchErr && <div className="alert-err" style={{ marginBottom: 12 }}><Ic n="x" s={14} />{lunchErr}</div>}
            <div className="timebox-row">
              <div className="timebox">
                <div className="timebox-lbl">Lunch In</div>
                <div className="timebox-val" style={{ color: rec?.lunchIn ? (rec?.lunchLate ? "var(--ye)" : "var(--gr)") : "var(--txt3)" }}>
                  {rec?.lunchIn ? fmtTime(rec.lunchIn) : "--:--"}
                </div>
                <div className="timebox-hint">Back by 2:00 PM</div>
              </div>
              <div className="timebox">
                <div className="timebox-lbl">Status</div>
                <div className="timebox-val" style={{ fontSize: 14, color: rec?.lunchIn ? (rec?.lunchLate ? "var(--ye)" : "var(--gr)") : "var(--txt3)" }}>
                  {rec?.lunchIn ? (rec?.lunchLate ? "Late 🕑" : "On Time ✓") : "Pending"}
                </div>
                <div className="timebox-hint">Late if after 2:10 PM</div>
              </div>
            </div>
            <button className="big-btn btn-in" onClick={(e) => { addRipple(e); hLunchIn(); }}
              disabled={!!rec?.lunchIn || locLd}
              style={{ marginTop: 4 }}>
              <Ic n="ok" s={18} c="#fff" />{rec?.lunchIn ? "Afternoon Attendance Marked ✓" : "Afternoon Mark"}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

// ─── LEAVE ────────────────────────────────────────────────────────────────────
function LeavePg({ user, token }) {
  const [leaves, setLeaves] = useState([]); const [ld, setLd] = useState(true);
  const [form, setForm] = useState({ title: "", startDate: "", endDate: "", reason: "" });
  const [ok, setOk] = useState(false); const [err, setErr] = useState("");
  useEffect(() => {
    if (!token) { setLd(false); return; }
    apiCall("/leave/my", "GET", null, token)
      .then(d => setLeaves(Array.isArray(d) ? d : []))
      .catch(() => setLeaves([]))
      .finally(() => setLd(false));
  }, [token]);
  const sub = async () => {
    setErr("");
    if (!form.title || !form.startDate || !form.reason) { setErr("Please fill all required fields."); return; }
    if (form.endDate && form.endDate < form.startDate) { setErr("End date cannot be before start date."); return; }
    try { const l = await apiCall("/leave", "POST", { ...form, employeeName: user.name }, token); setLeaves(p => [l, ...p]); setForm({ title: "", startDate: "", endDate: "", reason: "" }); setOk(true); setTimeout(() => setOk(false), 4000); } catch (e) { setErr(e.message); }
  };
  if (ld) return <Ld />;
  return (
    <div className="page">
      <div className="ph"><div className="ph-t">Apply for Leave</div><div className="ph-s">Submit a request for admin approval.</div></div>
      {ok && <div className="alert-ok"><Ic n="ok" s={14} />Request submitted! Admin will review shortly.</div>}
      {err && <div className="alert-err"><Ic n="x" s={14} />{err}</div>}
      <div style={{ background: "linear-gradient(135deg,rgba(194,81,45,0.07),rgba(212,107,62,0.03))", border: "1px solid rgba(194,81,45,0.18)", borderRadius: 22, padding: 26, marginBottom: 20, boxShadow: "var(--sh)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 130, height: 130, borderRadius: "50%", background: "radial-gradient(circle,rgba(194,81,45,0.12) 0%,transparent 70%)", pointerEvents: "none" }} />
        <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 16, display: "flex", alignItems: "center", gap: 8, color: "var(--txt)" }}>
          <span style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Ic n="doc" s={15} c="var(--ac)" /></span>
          New Leave Request
        </div>
        <div className="fgrid">
          <div className="fg fgf"><label className="fl">Title *</label><input className="fi" placeholder="e.g. Medical Leave, Family Event..." value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
          <div className="fg"><label className="fl">Start Date *</label><input type="date" className="fi" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
          <div className="fg"><label className="fl">End Date (optional)</label><input type="date" className="fi" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></div>
          <div className="fg fgf"><label className="fl">Reason *</label><textarea className="fta" placeholder="Briefly explain..." value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></div>
        </div>
        <button className="btn btn-p" style={{ width: "auto" }} onClick={sub}><Ic n="plus" s={15} />Submit Request</button>
      </div>
      <div style={{ background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 22, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--bdr)", background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 14, fontWeight: 900 }}>My Leave History</div>
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--txt3)", background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: 99, padding: "3px 10px" }}>{leaves.length} requests</span>
        </div>
        <div className="table-wrap"><table><thead><tr><th>Title</th><th>Dates</th><th>Status</th><th>Submitted</th></tr></thead>
          <tbody>
            {leaves.map(l => <tr key={l.id}><td style={{ fontWeight: 800 }}>{l.title}</td><td className="mono">{l.startDate}{l.endDate !== l.startDate ? ` → ${l.endDate}` : ""}</td><td><Bdg s={l.status} /></td><td className="mono" style={{ color: "var(--txt3)" }}>{l.submittedAt}</td></tr>)}
            {leaves.length === 0 && <tr><td colSpan={4}><EmptyState icon="🌴" title="No leave requests" sub="Apply for leave from the form above." /></td></tr>}
          </tbody>
        </table></div>
      </div>
    </div>
  );
}

// ─── HISTORY ─────────────────────────────────────────────────────────────────
// ─── HISTORY PAGE — Replace entire HistPg function with this ─────────────────
function HistPg({ token, user }) {
  const [att, setAtt] = useState([]); const [q, setQ] = useState(""); const [ld, setLd] = useState(true);
  const [view, setView] = useState("history");
  const [selMonth, setSelMonth] = useState(() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
  });
  useEffect(() => {
    if (!token) { setLd(false); return; }
    apiCall("/attendance/my", "GET", null, token)
      .then(d => setAtt(Array.isArray(d) ? d : []))
      .catch(() => setAtt([]))
      .finally(() => setLd(false));
  }, [token]);
  const rows = att.filter(a => !q || a.date.includes(q) || a.status.toLowerCase().includes(q.toLowerCase()));

  const [yr, mo] = selMonth.split("-");
  const monthAtt = att.filter(a => a.date.startsWith(selMonth));
  const present = monthAtt.filter(a => a.status === "Present").length;
  const late = monthAtt.filter(a => a.status === "Late").length;
  const halfDay = monthAtt.filter(a => a.status === "Half Day").length;
  const absent = monthAtt.filter(a => a.status === "Absent").length;
  const onLeave = monthAtt.filter(a => a.status === "On Leave").length;
  const total = monthAtt.length;
  const rate = total ? Math.round(((present + late + halfDay * 0.5) / total) * 100) : 0;
  const checkins = monthAtt.filter(a => a.checkIn);
  const avgCheckin = checkins.length ? (() => {
    const sum = checkins.reduce((acc, a) => { const [h, m] = a.checkIn.split(":").map(Number); return acc + h * 60 + m; }, 0);
    const avg = Math.round(sum / checkins.length);
    const hh = Math.floor(avg / 60), mm = avg % 60;
    return `${hh > 12 ? hh - 12 : hh}:${String(mm).padStart(2, "0")} ${hh >= 12 ? "PM" : "AM"}`;
  })() : "—";
  const checkouts = monthAtt.filter(a => a.checkOut);
  const avgCheckout = checkouts.length ? (() => {
    const sum = checkouts.reduce((acc, a) => { const [h, m] = a.checkOut.split(":").map(Number); return acc + h * 60 + m; }, 0);
    const avg = Math.round(sum / checkouts.length);
    const hh = Math.floor(avg / 60), mm = avg % 60;
    return `${hh > 12 ? hh - 12 : hh}:${String(mm).padStart(2, "0")} ${hh >= 12 ? "PM" : "AM"}`;
  })() : "—";
  const bestStreak = (() => {
    const sorted = [...monthAtt].sort((a, b) => a.date.localeCompare(b.date));
    let best = 0, cur = 0;
    sorted.forEach(a => { if (["Present", "Late"].includes(a.status)) { cur++; best = Math.max(best, cur); } else cur = 0; });
    return best;
  })();

  if (ld) return <Ld />;
  return (
    <div className="page">
      {/* ── Page Header with toggle buttons ── */}
      <div className="ph">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div className="ph-t">History</div>
            <div className="ph-s">{view === "history" ? "Your complete attendance record." : "Monthly attendance summary & report."}</div>
          </div>
          <div style={{ display: "flex", gap: 6, background: "rgba(194,81,45,0.08)", border: "1px solid rgba(194,81,45,0.18)", borderRadius: 14, padding: 4 }}>
            <button
              onClick={() => setView("history")}
              style={{ padding: "8px 16px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 800, transition: "all .2s", background: view === "history" ? "linear-gradient(135deg,#c2512d,#d46b3e)" : "transparent", color: view === "history" ? "#fff" : "var(--txt3)", boxShadow: view === "history" ? "0 4px 12px rgba(194,81,45,0.3)" : "none", display: "flex", alignItems: "center", gap: 6 }}>
              <Ic n="hist" s={13} c={view === "history" ? "#fff" : "var(--txt3)"} /> Records
            </button>
            <button
              onClick={() => setView("report")}
              style={{ padding: "8px 16px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 800, transition: "all .2s", background: view === "report" ? "linear-gradient(135deg,#c2512d,#d46b3e)" : "transparent", color: view === "report" ? "#fff" : "var(--txt3)", boxShadow: view === "report" ? "0 4px 12px rgba(194,81,45,0.3)" : "none", display: "flex", alignItems: "center", gap: 6 }}>
              <Ic n="cal" s={13} c={view === "report" ? "#fff" : "var(--txt3)"} /> Report
            </button>
          </div>
        </div>
      </div>

      {/* ══════════════ REPORT VIEW ══════════════ */}
      {view === "report" && (
        <div>
          {/* Month Selector */}
          <div style={{ background: "linear-gradient(135deg,rgba(194,81,45,0.08),rgba(212,107,62,0.04))", border: "1px solid rgba(194,81,45,0.18)", borderRadius: 18, padding: "16px 20px", marginBottom: 16, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Ic n="cal" s={15} c="var(--ac)" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 2 }}>Select Month</div>
              <div style={{ fontSize: 11, color: "var(--txt3)" }}>View detailed attendance report for any month</div>
            </div>
            <input type="month" className="fi" style={{ width: "auto", padding: "8px 14px", background: "var(--card)", border: "1px solid rgba(194,81,45,0.25)", borderRadius: 12, fontSize: 13, fontWeight: 700, color: "var(--txt)" }} value={selMonth} onChange={e => setSelMonth(e.target.value)} />
          </div>

          {/* ── Stat Cards Row ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 16 }}>
            {[
              { l: "Present", v: present, c: "var(--gr)", bg: "var(--grd)", border: "var(--grb)", icon: "✅" },
              { l: "Late", v: late, c: "var(--ye)", bg: "var(--yed)", border: "var(--yeb)", icon: "⏰" },
              { l: "Half Day", v: halfDay, c: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "🕑" },
              { l: "Absent", v: absent, c: "var(--re)", bg: "var(--red)", border: "var(--reb)", icon: "❌" },
              { l: "On Leave", v: onLeave, c: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "🏖️" },
              { l: "Total", v: total, c: "var(--txt)", bg: "var(--card2)", border: "var(--bdr)", icon: "📊" },
            ].map(s => (
              <div key={s.l} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 18, padding: "18px 12px", textAlign: "center", position: "relative", overflow: "hidden", transition: "transform .2s,box-shadow .2s", cursor: "default" }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = `0 8px 24px ${s.border}`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
                <div style={{ position: "absolute", top: -20, right: -20, width: 70, height: 70, borderRadius: "50%", background: `radial-gradient(circle,${s.bg} 0%,transparent 70%)`, pointerEvents: "none" }} />
                <div style={{ fontSize: 20, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: s.c, fontFamily: "'IBM Plex Mono',monospace", lineHeight: 1, textShadow: `0 0 20px ${s.c}44` }}>{s.v}</div>
                <div style={{ fontSize: 10, fontWeight: 800, color: s.c, marginTop: 6, textTransform: "uppercase", letterSpacing: ".06em", opacity: 0.85 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* ── Attendance Rate Card ── */}
          <div style={{ background: "linear-gradient(145deg,rgba(194,81,45,0.08),rgba(34,212,160,0.05))", border: "1px solid rgba(194,81,45,0.2)", borderRadius: 22, padding: "22px 20px", marginBottom: 16, position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: -40, right: -40, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle,rgba(194,81,45,0.15) 0%,transparent 70%)", pointerEvents: "none" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 900 }}>Attendance Rate</div>
                <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 2 }}>{present} Present · {late} Late · {halfDay} Half Day</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 32, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: rate >= 85 ? "var(--gr)" : rate >= 70 ? "var(--ye)" : "var(--re)", lineHeight: 1 }}>{rate}%</div>
                <div style={{ fontSize: 10, color: "var(--txt3)", fontWeight: 700, marginTop: 4 }}>{rate >= 85 ? "🟢 Excellent" : rate >= 70 ? "🟡 Good" : "🔴 Needs Improvement"}</div>
              </div>
            </div>
            <div style={{ height: 10, background: "var(--card2)", boxShadow: "var(--in-sm)", borderRadius: 99, overflow: "hidden", marginBottom: 14 }}>
              <div style={{ height: "100%", borderRadius: 99, transition: "width .9s cubic-bezier(.34,1.56,.64,1)", width: `${rate}%`, background: rate >= 85 ? "linear-gradient(90deg,#38957e,#266b59)" : rate >= 70 ? "linear-gradient(90deg,#e0a344,#b57322)" : "linear-gradient(90deg,#d9645c,#b43e37)" }} />
            </div>
            {/* Insight boxes */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
              {[
                { l: "Avg Check-in", v: avgCheckin, ic: "clock" },
                { l: "Avg Check-out", v: avgCheckout, ic: "out" },
                { l: "Best Streak", v: `${bestStreak} days`, ic: "ok" },
              ].map(s => (
                <div key={s.l} style={{ textAlign: "center", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "12px 8px" }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: "rgba(194,81,45,0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px" }}>
                    <Ic n={s.ic} s={13} c="var(--ac)" />
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: "var(--ac)", marginBottom: 3 }}>{s.v}</div>
                  <div style={{ fontSize: 9, color: "var(--txt3)", textTransform: "uppercase", fontWeight: 700, letterSpacing: ".04em" }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Monthly Records Table ── */}
          <div style={{ background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 22, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--bdr)", background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Ic n="cal" s={15} c="var(--ac)" />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 900 }}>{MONTHS[parseInt(mo) - 1]} {yr}</div>
                  <div style={{ fontSize: 11, color: "var(--txt3)" }}>{monthAtt.length} records</div>
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--txt3)", background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: 99, padding: "3px 10px" }}>{total} total days</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr style={{ background: "linear-gradient(135deg,rgba(194,81,45,0.04),transparent)" }}>
                    <th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...monthAtt].sort((a, b) => a.date.localeCompare(b.date)).map(r => {
                    const hrs = r.checkIn && r.checkOut ? (() => {
                      const [ih, im] = r.checkIn.split(":").map(Number);
                      const [oh, om] = r.checkOut.split(":").map(Number);
                      const d = (oh * 60 + om) - (ih * 60 + im);
                      return d > 0 ? `${Math.floor(d / 60)}h ${d % 60}m` : "—";
                    })() : "—";
                    return (
                      <tr key={r.id}>
                        <td className="mono" style={{ fontWeight: 700 }}>{fmtDate(r.date)}</td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: r.checkIn ? "rgba(34,212,160,0.1)" : "transparent", border: r.checkIn ? "1px solid rgba(34,212,160,0.2)" : "none", borderRadius: 8, padding: r.checkIn ? "3px 8px" : "0", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: r.checkIn ? "var(--gr)" : "var(--txt3)" }}>
                            {r.checkIn && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--gr)", flexShrink: 0 }} />}
                            {fmtTime(r.checkIn)}
                          </span>
                        </td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: r.checkOut ? "rgba(248,113,113,0.1)" : "transparent", border: r.checkOut ? "1px solid rgba(248,113,113,0.2)" : "none", borderRadius: 8, padding: r.checkOut ? "3px 8px" : "0", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: r.checkOut ? "var(--re)" : "var(--txt3)" }}>
                            {r.checkOut && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--re)", flexShrink: 0 }} />}
                            {fmtTime(r.checkOut)}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: hrs !== "—" ? "var(--ac)" : "var(--txt3)", background: hrs !== "—" ? "rgba(194,81,45,0.08)" : "transparent", border: hrs !== "—" ? "1px solid rgba(194,81,45,0.15)" : "none", borderRadius: 8, padding: hrs !== "—" ? "3px 8px" : "0" }}>
                            {hrs}
                          </span>
                        </td>
                        <td><Bdg s={r.status} /></td>
                      </tr>
                    );
                  })}
                  {monthAtt.length === 0 && <tr><td colSpan={5}><EmptyState icon="📅" title="No records this month" sub="No attendance marked for selected month." /></td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════ HISTORY (ALL RECORDS) VIEW ══════════════ */}
      {view === "history" && (
        <div>
          {/* Quick Stats Strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 }}>
            {[
              { l: "Total", v: att.length, c: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)" },
              { l: "Present", v: att.filter(a => a.status === "Present").length, c: "var(--gr)", bg: "var(--grd)", border: "var(--grb)" },
              { l: "Late", v: att.filter(a => a.status === "Late").length, c: "var(--ye)", bg: "var(--yed)", border: "var(--yeb)" },
              { l: "Absent", v: att.filter(a => ["Absent", "Half Day"].includes(a.status)).length, c: "var(--re)", bg: "var(--red)", border: "var(--reb)" },
            ].map(s => (
              <div key={s.l} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 16, padding: "14px 12px", textAlign: "center", transition: "transform .2s", cursor: "default" }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "none"}>
                <div style={{ fontSize: 24, fontWeight: 900, color: s.c, fontFamily: "'IBM Plex Mono',monospace", lineHeight: 1 }}>{s.v}</div>
                <div style={{ fontSize: 10, fontWeight: 800, color: s.c, marginTop: 5, textTransform: "uppercase", letterSpacing: ".06em", opacity: 0.8 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* All Records Table */}
          <div style={{ background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 22, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--bdr)", background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Ic n="hist" s={15} c="var(--ac)" />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 900 }}>All Records</div>
                  <div style={{ fontSize: 11, color: "var(--txt3)" }}>{rows.length} entries found</div>
                </div>
              </div>
              {/* Search bar */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(194,81,45,0.06)", border: "1px solid rgba(194,81,45,0.18)", borderRadius: 12, padding: "8px 12px", minWidth: 200 }}>
                <Ic n="search" s={13} c="var(--txt3)" />
                <input className="sinp" placeholder="Search date or status..." value={q} onChange={e => setQ(e.target.value)} style={{ background: "none", border: "none", outline: "none", color: "var(--txt)", fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, width: "100%" }} />
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr style={{ background: "linear-gradient(135deg,rgba(194,81,45,0.04),transparent)" }}>
                    <th>Date</th><th>In</th><th>Out</th><th>Lunch In</th><th>Hours</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => {
                    const h = r.checkIn && r.checkOut ? (() => {
                      const [ih, im] = r.checkIn.split(":").map(Number);
                      const [oh, om] = r.checkOut.split(":").map(Number);
                      const d = (oh * 60 + om) - (ih * 60 + im);
                      return d > 0 ? `${Math.floor(d / 60)}h ${d % 60}m` : "—";
                    })() : "—";
                    return (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 700 }} className="mono">{fmtDate(r.date)}</td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: r.checkIn ? "rgba(34,212,160,0.1)" : "transparent", border: r.checkIn ? "1px solid rgba(34,212,160,0.2)" : "none", borderRadius: 8, padding: r.checkIn ? "3px 8px" : "0", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: r.checkIn ? "var(--gr)" : "var(--txt3)" }}>
                            {r.checkIn && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--gr)", flexShrink: 0 }} />}
                            {fmtTime(r.checkIn)}
                          </span>
                        </td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: r.checkOut ? "rgba(248,113,113,0.1)" : "transparent", border: r.checkOut ? "1px solid rgba(248,113,113,0.2)" : "none", borderRadius: 8, padding: r.checkOut ? "3px 8px" : "0", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: r.checkOut ? "var(--re)" : "var(--txt3)" }}>
                            {r.checkOut && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--re)", flexShrink: 0 }} />}
                            {fmtTime(r.checkOut)}
                          </span>
                        </td>
                        <td>
                          {r.lunchIn
                            ? <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <span style={{ background: r.lunchLate ? "rgba(251,191,36,0.1)" : "rgba(34,212,160,0.1)", border: r.lunchLate ? "1px solid rgba(251,191,36,0.2)" : "1px solid rgba(34,212,160,0.2)", borderRadius: 8, padding: "3px 8px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: r.lunchLate ? "var(--ye)" : "var(--gr)" }}>{fmtTime(r.lunchIn)}</span>
                              {r.lunchLate && <span className="bdg b-l" style={{ fontSize: 9, padding: "1px 6px" }}>Late</span>}
                            </span>
                            : <span className="mono" style={{ color: "var(--txt3)", fontSize: 12 }}>—</span>}
                        </td>
                        <td>
                          <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, color: h !== "—" ? "var(--ac)" : "var(--txt3)", background: h !== "—" ? "rgba(194,81,45,0.08)" : "transparent", border: h !== "—" ? "1px solid rgba(194,81,45,0.15)" : "none", borderRadius: 8, padding: h !== "—" ? "3px 8px" : "0" }}>
                            {h}
                          </span>
                        </td>
                        <td><Bdg s={r.status} /></td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && (
                    <tr><td colSpan={6}>
                      <EmptyState icon="🔍" title="No records found" sub="Try a different search or check another month." />
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AboutPg({ user, token }) {
  const [aboutData, setAboutData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    const t = token || localStorage.getItem("ams_token");
    if (t) {
      apiCall('/auth/company/about', 'GET', null, t)
        .then(data => setAboutData(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const companyName = aboutData?.companyName || user.companyName || "AttendOS Organization";
  const companyLogo = aboutData?.companyLogo || user.companyLogo || null;
  const tagline = aboutData?.tagline || "Employee Attendance & Workplace Portal";
  const aboutText = aboutData?.aboutText || "Welcome to our organization portal. We strive for excellence, teamwork, and innovation in every project we deliver.";
  const website = aboutData?.website || "";
  const location = aboutData?.location || "";
  const phone = aboutData?.phone || "";
  const email = aboutData?.email || "";
  const officeHours = aboutData?.officeHours || "Monday – Friday, 9:30 AM – 6:30 PM";
  const industry = aboutData?.industry || "Information Technology & Services";

  const copyToClipboard = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Parse guidelines
  const instructionsList = (() => {
    if (aboutData?.instructions && aboutData.instructions.trim()) {
      const lines = aboutData.instructions.split('\n').filter(l => l.trim());
      return lines.map((line, idx) => {
        const parts = line.split(':');
        if (parts.length > 1) {
          return { emoji: "📌", title: parts[0].replace(/^[-*•\d.]+\s*/, '').trim(), desc: parts.slice(1).join(':').trim() };
        }
        return { emoji: "📌", title: `Guideline #${idx + 1}`, desc: line.replace(/^[-*•\d.]+\s*/, '').trim() };
      });
    }
    return [
      { emoji: "🕙", title: "Office Arrival", desc: "Please arrive on time as per your designated shift hours." },
      { emoji: "✅", title: "Check-In Rules", desc: "Mark attendance upon arrival. Late punch-ins may be flagged by HR." },
      { emoji: "🍽️", title: "Lunch Break", desc: "Mark lunch out and return accurately to ensure exact work duration tracking." },
      { emoji: "🕖", title: "Check-Out", desc: "Remember to mark check-out before leaving the workplace." },
      { emoji: "📅", title: "Leave Requests", desc: "Apply for leaves in advance via the Leave section for manager approval." },
      { emoji: "📸", title: "Profile & Security", desc: "Keep your profile photo up to date and your login credentials confidential." },
    ];
  })();

  return (
    <div className="page" style={{ paddingBottom: 60 }}>

      {/* ── 1. ULTRA-MODERN HERO BANNER ── */}
      <div style={{
        borderRadius: 28, padding: "34px 28px", marginBottom: 24,
        background: "linear-gradient(135deg, #3c2b25 0%, #2f2a26 45%, #213731 80%, #cd633f 100%)",
        position: "relative", overflow: "hidden",
        boxShadow: "var(--sh2)"
      }}>
        {/* Glowing Orbs */}
        <div style={{ position: "absolute", top: -80, right: -50, width: 260, height: 260, borderRadius: "50%", background: "radial-gradient(circle,rgba(229,131,98,0.30),transparent 70%)", filter: "blur(10px)", pointerEvents: "none", animation: "heroPulse 8s ease-in-out infinite" }} />
        <div style={{ position: "absolute", bottom: -60, left: "20%", width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle,rgba(100,198,173,0.22),transparent 70%)", filter: "blur(12px)", pointerEvents: "none", animation: "heroPulse 9s ease-in-out infinite", animationDelay: "-4s" }} />
        <div className="hero-shine" />

        <div style={{ position: "relative", zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            {/* Logo Frame */}
            <div style={{
              width: 72, height: 72, borderRadius: 20,
              background: "#ffffff", padding: 6,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 12px 32px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.4)",
              flexShrink: 0, overflow: "hidden"
            }}>
              {companyLogo ? (
                <img src={companyLogo} alt={companyName} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              ) : (
                <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#c2512d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, color: "#fff", fontWeight: 900, borderRadius: 14 }}>
                  🏢
                </div>
              )}
            </div>

            {/* Title & Metadata */}
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 900, color: "#ffffff", letterSpacing: "-0.02em", lineHeight: 1.15 }}>
                  {companyName}
                </span>
                <span style={{
                  fontSize: 10, fontWeight: 900, background: "rgba(34,197,94,0.2)",
                  color: "#4ade80", border: "1px solid rgba(74,222,128,0.35)",
                  padding: "2px 8px", borderRadius: 99, display: "inline-flex", alignItems: "center", gap: 4
                }}>
                  ✓ Verified Organization
                </span>
              </div>
              <div style={{ fontSize: 13.5, color: "rgba(255,255,255,0.85)", fontWeight: 700 }}>
                {tagline}
              </div>
            </div>
          </div>

          {/* Quick Badges Bar */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
            {industry && (
              <span style={{
                fontSize: 11, fontWeight: 800, color: "rgba(255,255,255,0.9)",
                background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.18)",
                padding: "4px 12px", borderRadius: 99, backdropFilter: "blur(6px)"
              }}>
                💼 {industry}
              </span>
            )}
            {officeHours && (
              <span style={{
                fontSize: 11, fontWeight: 800, color: "rgba(255,255,255,0.9)",
                background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.18)",
                padding: "4px 12px", borderRadius: 99, backdropFilter: "blur(6px)"
              }}>
                ⏱️ {officeHours}
              </span>
            )}
            {location && (
              <span style={{
                fontSize: 11, fontWeight: 800, color: "rgba(255,255,255,0.9)",
                background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.18)",
                padding: "4px 12px", borderRadius: 99, backdropFilter: "blur(6px)"
              }}>
                📍 {location}
              </span>
            )}
          </div>

          {/* About Bio */}
          {aboutText && (
            <div style={{
              marginTop: 18, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.12)",
              fontSize: 13.5, color: "rgba(255,255,255,0.92)", lineHeight: 1.65, fontWeight: 500
            }}>
              {aboutText}
            </div>
          )}
        </div>
      </div>

      {/* ── 2. INTERACTIVE CONTACT & DETAILS GRID ── */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>🌐</span>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900, color: "var(--txt)" }}>Organization Hub & Contact</h3>
          </div>
          {aboutData?.updatedAt && (
            <span style={{ fontSize: 11, color: "var(--txt3)", fontWeight: 700 }}>
              🗓️ Updated: {new Date(aboutData.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
          {/* Website Card */}
          <div style={{
            background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)",
            borderRadius: 18, padding: "16px 18px", boxShadow: "var(--sh)",
            display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 16 }}>🌐</span>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em" }}>Official Website</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "var(--txt)", wordBreak: "break-all" }}>
                {website || "—"}
              </div>
            </div>
            {website && (
              <a
                href={website.startsWith("http") ? website : `https://${website}`}
                target="_blank" rel="noreferrer"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5,
                  fontWeight: 900, color: "var(--ac)", textDecoration: "none", alignSelf: "flex-start"
                }}
              >
                Visit Website ↗
              </a>
            )}
          </div>

          {/* Location Card */}
          <div style={{
            background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)",
            borderRadius: 18, padding: "16px 18px", boxShadow: "var(--sh)",
            display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 16 }}>📍</span>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em" }}>Head Office</span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: "var(--txt)", wordBreak: "break-word" }}>
                {location || "—"}
              </div>
            </div>
            {location && (
              <button
                onClick={() => copyToClipboard(location, 'loc')}
                style={{
                  background: "none", border: "none", color: copiedKey === 'loc' ? "#22c55e" : "var(--ac)",
                  fontSize: 11.5, fontWeight: 900, cursor: "pointer", padding: 0, textAlign: "left", display: "inline-flex", alignItems: "center", gap: 4
                }}
              >
                {copiedKey === 'loc' ? "✓ Copied!" : "📋 Copy Address"}
              </button>
            )}
          </div>

          {/* HR Email Card */}
          <div style={{
            background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)",
            borderRadius: 18, padding: "16px 18px", boxShadow: "var(--sh)",
            display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 16 }}>✉️</span>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em" }}>HR Support Email</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "var(--txt)", wordBreak: "break-all" }}>
                {email || "—"}
              </div>
            </div>
            {email && (
              <a
                href={`mailto:${email}`}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5,
                  fontWeight: 900, color: "var(--ac)", textDecoration: "none", alignSelf: "flex-start"
                }}
              >
                Send Email ↗
              </a>
            )}
          </div>

          {/* Support Phone Card */}
          <div style={{
            background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)",
            borderRadius: 18, padding: "16px 18px", boxShadow: "var(--sh)",
            display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12
          }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 16 }}>📞</span>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".06em" }}>Support Phone</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "var(--txt)", wordBreak: "break-all" }}>
                {phone || "—"}
              </div>
            </div>
            {phone && (
              <a
                href={`tel:${phone}`}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5,
                  fontWeight: 900, color: "var(--ac)", textDecoration: "none", alignSelf: "flex-start"
                }}
              >
                Call Office ↗
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── 3. WORKPLACE GUIDELINES & POLICIES ── */}
      <div style={{
        background: "var(--card)", border: "1px solid rgba(194,81,45,0.16)",
        borderRadius: 24, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)"
      }}>
        <div style={{
          padding: "18px 22px", borderBottom: "1px solid var(--bdr)",
          background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)",
          display: "flex", alignItems: "center", gap: 12
        }}>
          <div style={{ width: 36, height: 36, borderRadius: 12, background: "rgba(194,81,45,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
            📋
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, color: "var(--txt)" }}>Employee Guidelines & Work Policies</div>
            <div style={{ fontSize: 11.5, color: "var(--txt3)" }}>Official workplace instructions & attendance discipline rules</div>
          </div>
        </div>

        <div style={{ padding: "18px 22px", display: "flex", flexDirection: "column", gap: 10 }}>
          {instructionsList.map((item, i) => (
            <div
              key={i}
              style={{
                display: "flex", gap: 14, padding: "14px 16px",
                background: "linear-gradient(135deg,rgba(194,81,45,0.04),rgba(212,107,62,0.02))",
                borderRadius: 16, border: "1px solid rgba(194,81,45,0.09)", alignItems: "flex-start",
                transition: "all .2s ease", cursor: "default"
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "linear-gradient(135deg,rgba(194,81,45,0.08),rgba(212,107,62,0.04))";
                e.currentTarget.style.borderColor = "rgba(194,81,45,0.22)";
                e.currentTarget.style.transform = "translateX(4px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "linear-gradient(135deg,rgba(194,81,45,0.04),rgba(212,107,62,0.02))";
                e.currentTarget.style.borderColor = "rgba(194,81,45,0.09)";
                e.currentTarget.style.transform = "none";
              }}
            >
              <div style={{
                width: 38, height: 38, borderRadius: 12, background: "rgba(194,81,45,0.1)",
                border: "1px solid rgba(194,81,45,0.18)", display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 18, flexShrink: 0
              }}>
                {item.emoji}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)", marginBottom: 3 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--txt2)", lineHeight: 1.6 }}>
                  {item.desc}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Branding */}
      <div style={{ textAlign: "center", padding: "14px 0 10px", color: "var(--txt3)", fontSize: 12, fontWeight: 700 }}>
        {companyName} · Attendance Portal Powered by AttendOS
      </div>
    </div>
  );
}

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
function AdminHome({ token, user, dk, onNavigate, searchQuery = "", highlightEmpId = null }) {
  const [att, setAtt] = useState([]);
  const [emps, setEmps] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [ld, setLd] = useState(true);

  useEffect(() => {
    if (!token) { setLd(false); return; }
    Promise.all([
      apiCall("/attendance", "GET", null, token).catch(() => []),
      apiCall("/auth/employees", "GET", null, token).catch(() => []),
      apiCall("/leave", "GET", null, token).catch(() => [])
    ]).then(([a, e, l]) => {
      setAtt(Array.isArray(a) ? a : []);
      setEmps(Array.isArray(e) ? e : []);
      setLeaves(Array.isArray(l) ? l : []);
    }).catch(() => {}).finally(() => setLd(false));
  }, [token]);

  if (ld) return <Ld />;

  const today = getTodayStr();
  const tr = att.filter(a => a.date === today);
  const ae = emps.filter(e => e.status === "active");
  const filteredAe = (searchQuery && searchQuery.trim() ? emps : ae).filter((emp) => {
    if (!searchQuery || !searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const r = tr.find(a => a.employeeId === emp.id);
    const nameMatch = emp.name ? emp.name.toLowerCase().includes(q) : false;
    const idMatch = emp.id ? emp.id.toLowerCase().includes(q) : false;
    const deptMatch = emp.department ? emp.department.toLowerCase().includes(q) : false;
    const statusMatch = r?.status ? r.status.toLowerCase().includes(q) : false;
    return nameMatch || idMatch || deptMatch || statusMatch;
  });
  const pT = tr.filter(a => a.status === "Present").length;
  const lT = tr.filter(a => a.status === "Late").length;
  const hdT = tr.filter(a => a.status === "Half Day").length;
  const abT = tr.filter(a => a.status === "Absent").length;
  const olT = tr.filter(a => a.status === "On Leave").length;
  const pl = leaves.filter(l => l.status === "Pending").length;

  // Last 7 days trend
  const last7 = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayRecs = att.filter(a => a.date === dateStr);
    return {
      day: d.toLocaleDateString("en-IN", { weekday: "short" }),
      Present: dayRecs.filter(a => a.status === "Present").length,
      Late: dayRecs.filter(a => a.status === "Late").length,
      Absent: dayRecs.filter(a => a.status === "Absent").length,
      HalfDay: dayRecs.filter(a => a.status === "Half Day").length,
    };
  });

  const maxVal = Math.max(...last7.map(d => d.Present + d.Late + d.Absent + d.HalfDay), 1);

  // Donut chart data
  const pieData = [
    { name: "Present", value: pT, color: "#246353" },
    { name: "Late", value: lT, color: "#ffbe00" },
    { name: "Absent", value: abT, color: "#ff6b6b" },
    { name: "On Leave", value: olT, color: "#d46b3e" },
  ];

  // Real calculations for bottom analytics
  const overallRate = att.length ? Math.round((att.filter(a => a.status === "Present" || a.status === "Late").length / att.length) * 100) : 0;
  
  // Calculate average working hours from completed records
  const completedRecs = att.filter(a => a.checkIn && a.checkOut);
  let avgHoursStr = "N/A";
  if (completedRecs.length > 0) {
    let totalMinutes = 0;
    completedRecs.forEach(r => {
      const [inH, inM] = r.checkIn.split(":").map(Number);
      const [outH, outM] = r.checkOut.split(":").map(Number);
      const diff = (outH * 60 + outM) - (inH * 60 + inM);
      if (diff > 0) totalMinutes += diff;
    });
    const avgM = Math.round(totalMinutes / completedRecs.length);
    const hrs = Math.floor(avgM / 60);
    const mins = avgM % 60;
    avgHoursStr = `${hrs}h ${mins}m`;
  }

  const approvedLeaves = leaves.filter(l => l.status === "Approved").length;

  // Real Activity Stream
  const realActivities = [
    ...tr.filter(a => a.checkIn).map(a => ({
      title: `${a.employeeName || a.employeeId} marked attendance`,
      desc: `${a.status} check-in at ${fmtTime(a.checkIn)}`,
      time: fmtTime(a.checkIn),
      color: a.status === "Present" ? "#246353" : a.status === "Late" ? "#ffbe00" : "#ff6b6b"
    })),
    ...leaves.slice(0, 4).map(l => ({
      title: `Leave: ${l.employeeName || l.employeeId}`,
      desc: `${l.reason || "Leave request"} (${l.status})`,
      time: l.startDate ? fmtDate(l.startDate) : "Recently",
      color: l.status === "Approved" ? "#246353" : l.status === "Pending" ? "#d46b3e" : "#ff6b6b"
    }))
  ].slice(0, 3);

  const handleDownloadTodayPDF = async () => {
    const res = await downloadAttendancePDF({
      empData: { name: "All Employees", id: "ALL", department: "" },
      records: tr,
      monthStr: today,
      periodTitle: fmtDate(today),
      companyName: user?.companyName || "AttendOS"
    });
    if (!res.ok) alert("PDF download karne mein dikkat aayi: " + res.error);
  };

  const cardBg = "var(--card)";
  const cardBorder = dk ? "rgba(245,242,235,0.08)" : "rgba(255,255,255,0.75)";
  const cardShadow = "var(--sh)";

  return (
    <div className="page" style={{ width: "100%", maxWidth: 1200, margin: "0 auto" }}>
      {/* ── 1. WARM NEUMORPHIC HERO BANNER + DAILY QUOTE CARD ── */}
      <div style={{
        display: "grid", gridTemplateColumns: "1.7fr 1fr", gap: 16, marginBottom: 20
      }} className="hero-grid-row">
        {/* Left Welcome Banner */}
        <div style={{
          borderRadius: 28, padding: "28px 24px 24px",
          background: dk
            ? "linear-gradient(135deg, #3c2b25 0%, #2f2a26 48%, #213731 100%)"
            : "linear-gradient(135deg, #df8a68 0%, #cd6944 48%, #3c8874 100%)",
          position: "relative", overflow: "hidden",
          border: dk ? "1px solid rgba(245, 242, 235, 0.09)" : "1px solid rgba(255, 255, 255, 0.35)",
          boxShadow: dk ? "12px 12px 26px #141311, -8px -8px 20px #33312d" : "10px 10px 26px rgba(176,162,148,0.45), -6px -6px 18px rgba(255,255,255,0.72)"
        }}>
          {/* Floating orbital motion graphics */}
          <div style={{ position: "absolute", top: -48, right: 24, width: 150, height: 150, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 55%, transparent 80%)", filter: "blur(16px)", animation: "heroPulse 6.5s ease-in-out infinite" }} />
          <div style={{ position: "absolute", top: -38, right: -34, width: 192, height: 192, borderRadius: "50%", border: "1.5px dashed rgba(255,255,255,0.28)", animation: "nmOrbitSpin 28s linear infinite", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: -44, right: 38, width: 120, height: 120, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.22)", animation: "nmOrbitSpinRev 22s linear infinite", pointerEvents: "none" }} />
          <div className="hero-shine" />

          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.88)", letterSpacing: ".02em", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
              Welcome back, Admin! 👋
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700, color: "#fff", letterSpacing: "-0.035em", lineHeight: 1.2, marginBottom: 8 }}>
              Here's what's happening today!
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.80)", fontWeight: 500, maxWidth: 380, lineHeight: 1.5 }}>
              Stay on top of your team's attendance, performance, and daily check-in records in real-time.
            </div>
          </div>
        </div>

        {/* Right Daily Quote Card */}
        <div style={{
          borderRadius: 28, padding: "22px 20px",
          background: "var(--card)",
          border: `1px solid ${cardBorder}`,
          boxShadow: cardShadow,
          position: "relative", overflow: "hidden",
          display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <div style={{
            position: "absolute", inset: 0, opacity: dk ? 0.14 : 0.10,
            background: "radial-gradient(circle at 85% 15%, var(--ac) 0%, transparent 60%), radial-gradient(circle at 15% 85%, var(--gr) 0%, transparent 60%)",
            pointerEvents: "none"
          }} />
          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>Daily Quote</span>
              <span style={{ fontSize: 16 }}>"</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--txt)", lineHeight: 1.5, fontStyle: "italic", marginBottom: 12 }}>
              "Success is the sum of small efforts, repeated day in and day out."
            </div>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--ac)", textAlign: "right" }}>
              — Robert Collier
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. KPI CARDS ROW (4 FLOATING 3D CARDS) ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 20 }} className="stats-row">
        {[
          { icon: "users", label: "Total Employees", val: ae.length, sub: "+0 this month", color: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)" },
          { icon: "ok", label: "Present Today", val: pT, sub: `${ae.length ? Math.round((pT / ae.length) * 100) : 0}% of total`, color: "var(--gr)", bg: "var(--grd)", border: "var(--grb)" },
          { icon: "clock", label: "Late Today", val: lT, sub: `${pT ? Math.round((lT / pT) * 100) : 0}% of present`, color: "var(--ye)", bg: "var(--yed)", border: "var(--yeb)" },
          { icon: "cal", label: "On Leave", val: olT, sub: `${ae.length ? Math.round((olT / ae.length) * 100) : 0}% of total`, color: "var(--re)", bg: "var(--red)", border: "var(--reb)" },
        ].map((card) => (
          <div key={card.label} style={{
            background: cardBg,
            border: `1px solid ${dk ? card.border : cardBorder}`,
            borderRadius: 20, padding: "20px 18px",
            boxShadow: cardShadow,
            transition: "all 0.25s ease", cursor: "default", position: "relative", overflow: "hidden"
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 14, background: card.bg,
                border: `1px solid ${card.border}`, display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: `0 4px 14px ${card.color}25`
              }}>
                <Ic n={card.icon} s={18} c={card.color} />
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, color: "var(--txt3)", background: dk ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)", padding: "3px 8px", borderRadius: 8 }}>
                {card.sub}
              </span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: "var(--txt)", lineHeight: 1, marginBottom: 6 }}>
              {card.val}
            </div>
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".04em" }}>
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* ── 3. MIDDLE ANALYTICS SECTION (3 COLUMNS) ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 14, marginBottom: 20 }} className="analytics-3col-row">
        {/* Column 1: Attendance Overview (Last 7 Days Bar Chart) */}
        <div style={{
          background: cardBg,
          border: `1px solid ${cardBorder}`,
          borderRadius: 22, padding: "20px 18px",
          boxShadow: cardShadow,
          display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)" }}>Attendance Overview</div>
              <div style={{ fontSize: 10, color: "var(--txt3)", fontWeight: 600, marginTop: 2 }}>Last 7 Days</div>
            </div>
            <span style={{ fontSize: 10, fontWeight: 800, color: "var(--txt2)", background: dk ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)", border: `1px solid ${cardBorder}`, borderRadius: 8, padding: "3px 8px" }}>
              Last 7 Days ▾
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 130, padding: "0 2px" }}>
            {last7.map((d, i) => {
              const total = d.Present + d.Late + d.HalfDay + d.Absent;
              const h = total === 0 ? 0 : Math.round((total / maxVal) * 108);
              const pH = total === 0 ? 0 : Math.round((d.Present / total) * h);
              const lH = total === 0 ? 0 : Math.round((d.Late / total) * h);
              const hdH = total === 0 ? 0 : Math.round((d.HalfDay / total) * h);
              const aH = h - pH - lH - hdH;
              const delay = `${i * 70}ms`;
              return (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 108, gap: 1.5, borderRadius: 8, overflow: "hidden", position: "relative" }}>
                    {total === 0
                      ? <div style={{ width: "100%", height: 6, background: dk ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)", borderRadius: 6 }} />
                      : <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 1.5, animation: `barGrow .6s cubic-bezier(.34,1.56,.64,1) ${delay} both` }}>
                        {aH > 0 && <div style={{ width: "100%", height: aH, background: "linear-gradient(180deg,#ff6b6b,#dc2626)", borderRadius: aH === h ? "6px 6px 3px 3px" : "0" }} />}
                        {hdH > 0 && <div style={{ width: "100%", height: hdH, background: "linear-gradient(180deg,#f97316,#c2410c)" }} />}
                        {lH > 0 && <div style={{ width: "100%", height: lH, background: "linear-gradient(180deg,#ffbe00,#d97706)" }} />}
                        {pH > 0 && <div style={{ width: "100%", height: pH, background: "linear-gradient(180deg,#246353,#059669)", borderRadius: pH === h ? "6px 6px 3px 3px" : "3px 3px 0 0" }} />}
                      </div>
                    }
                  </div>
                  <div style={{ fontSize: 9, color: "var(--txt3)", fontWeight: 800 }}>{d.day}</div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap", justifyContent: "space-between" }}>
            {[{ c: "#246353", l: "Present" }, { c: "#ffbe00", l: "Late" }, { c: "#f97316", l: "Half Day" }, { c: "#ff6b6b", l: "Absent" }].map(x => (
              <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--txt2)", fontWeight: 700 }}>
                <div style={{ width: 8, height: 8, borderRadius: 99, background: x.c, boxShadow: `0 0 6px ${x.c}` }} />
                {x.l}
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Today's Summary Donut Chart */}
        <div style={{
          background: cardBg,
          border: `1px solid ${cardBorder}`,
          borderRadius: 22, padding: "20px 18px",
          boxShadow: cardShadow,
          display: "flex", flexDirection: "column", justifyContent: "space-between"
        }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)", marginBottom: 12 }}>
            Today's Summary
          </div>

          {/* ── Live Attendance Insight (Single Source of Truth) ── */}
          {(() => {
            let insight = {
              type: "nodata", title: "No Attendance Data",
              sub: "No attendance has been recorded today yet.", detail: null,
              icon: "📋", color: "#d46b3e",
              bg: dk ? "rgba(212, 107, 62, 0.08)" : "rgba(212, 107, 62, 0.06)",
              border: dk ? "rgba(212, 107, 62, 0.25)" : "rgba(212, 107, 62, 0.2)"
            };

            const hasRecords = tr.length > 0 || pT > 0 || lT > 0 || abT > 0 || olT > 0 || hdT > 0;

            if (!hasRecords || ae.length === 0) {
              insight = {
                type: "nodata", title: "No Attendance Data",
                sub: "No attendance has been recorded today yet.", detail: null,
                icon: "📋", color: "#d46b3e",
                bg: dk ? "rgba(212, 107, 62, 0.08)" : "rgba(212, 107, 62, 0.06)",
                border: dk ? "rgba(212, 107, 62, 0.25)" : "rgba(212, 107, 62, 0.2)"
              };
            } else if (lT > 0) {
              const isSingle = lT === 1;
              insight = {
                type: "late", title: "Needs Attention",
                sub: `${lT} employee${isSingle ? "" : "s"} arrived late today.`,
                detail: `Consider checking ${isSingle ? "their attendance record" : "their attendance records"}.`,
                icon: "⚠️", color: "#ffbe00",
                bg: dk ? "rgba(255, 190, 0, 0.12)" : "rgba(255, 190, 0, 0.08)",
                border: dk ? "rgba(255, 190, 0, 0.3)" : "rgba(255, 190, 0, 0.25)"
              };
            } else if (abT > 0) {
              const isSingle = abT === 1;
              insight = {
                type: "absent", title: "Attendance Alert",
                sub: `${abT} employee${isSingle ? " is" : "s are"} absent today.`,
                detail: "Review today's attendance records for details.",
                icon: "🚨", color: "#ff6b6b",
                bg: dk ? "rgba(255, 107, 107, 0.12)" : "rgba(255, 107, 107, 0.08)",
                border: dk ? "rgba(255, 107, 107, 0.3)" : "rgba(255, 107, 107, 0.25)"
              };
            } else if (olT > 0) {
              const isSingle = olT === 1;
              insight = {
                type: "leave", title: "Leave Update",
                sub: `${olT} employee${isSingle ? " is" : "s are"} on leave today.`,
                detail: "Attendance is currently on track.",
                icon: "🌴", color: "#d46b3e",
                bg: dk ? "rgba(212, 107, 62, 0.12)" : "rgba(212, 107, 62, 0.08)",
                border: dk ? "rgba(212, 107, 62, 0.3)" : "rgba(212, 107, 62, 0.25)"
              };
            } else if (pT > 0 || hdT > 0) {
              insight = {
                type: "allclear", title: "All Clear",
                sub: "Everyone is present and on time today.",
                detail: null,
                icon: "✅", color: "#246353",
                bg: dk ? "rgba(0, 229, 168, 0.12)" : "rgba(0, 229, 168, 0.08)",
                border: dk ? "rgba(0, 229, 168, 0.3)" : "rgba(0, 229, 168, 0.25)"
              };
            }

            return (
              <div key={insight.type} style={{
                background: insight.bg, border: `1px solid ${insight.border}`,
                borderRadius: 16, padding: "11px 13px", marginBottom: 14,
                animation: "fadeUp .3s ease", display: "flex", alignItems: "flex-start", gap: 10
              }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 9,
                  background: `${insight.color}22`, border: `1px solid ${insight.color}44`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 15, flexShrink: 0
                }}>
                  {insight.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 900, color: insight.color, letterSpacing: ".01em", marginBottom: 1 }}>
                    {insight.title}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--txt)", lineHeight: 1.35 }}>
                    {insight.sub}
                  </div>
                  {insight.detail && (
                    <div style={{ fontSize: 10, fontWeight: 600, color: "var(--txt2)", marginTop: 2 }}>
                      {insight.detail}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flexShrink: 0, margin: "0 auto" }}>
              <div style={{
                width: 114, height: 114, borderRadius: "50%",
                background: (() => {
                  let total = pieData.reduce((s, d) => s + d.value, 0);
                  if (total === 0) return dk ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
                  let deg = -90;
                  return `conic-gradient(${pieData.filter(d => d.value > 0).map(d => {
                    const pct = (d.value / total) * 360;
                    const s = `${d.color} ${deg}deg ${deg + pct}deg`;
                    deg += pct; return s;
                  }).join(",")})`;
                })(),
                boxShadow: "var(--sh-sm)",
                animation: "donutSpin .85s cubic-bezier(.34,1.56,.64,1)"
              }} />
              <div style={{
                position: "absolute", inset: "18%", borderRadius: "50%",
                background: "var(--card)",
                display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column",
                boxShadow: "var(--in-sm)"
              }}>
                <div style={{ fontSize: 20, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: "var(--txt)", lineHeight: 1 }}>{ae.length}</div>
                <div style={{ fontSize: 8, color: "var(--txt3)", fontWeight: 800, letterSpacing: ".08em", marginTop: 2 }}>TOTAL</div>
              </div>
            </div>

            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, minWidth: 100 }}>
              {[
                { name: "Present", val: pT, color: "#246353" },
                { name: "Late", val: lT, color: "#ffbe00" },
                { name: "Absent", val: abT, color: "#ff6b6b" },
                { name: "On Leave", val: olT, color: "#d46b3e" },
              ].map(d => (
                <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 99, background: d.color, boxShadow: `0 0 6px ${d.color}` }} />
                  <div style={{ flex: 1, fontSize: 11, color: "var(--txt2)", fontWeight: 700 }}>{d.name}</div>
                  <div style={{ fontSize: 13, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: d.color }}>{d.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Column 3: Quick Actions & Recent Activity */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Quick Actions Card */}
          <div style={{
            background: cardBg,
            border: `1px solid ${cardBorder}`,
            borderRadius: 20, padding: "16px 16px",
            boxShadow: cardShadow
          }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: "var(--txt)", marginBottom: 10 }}>
              Quick Actions
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button
                onClick={() => onNavigate("admin-employees")}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 12,
                  background: dk ? "rgba(36,99,83,0.08)" : "rgba(36,99,83,0.06)",
                  border: "1px solid rgba(36,99,83,0.2)", color: "var(--txt)",
                  fontSize: 11, fontWeight: 800, cursor: "pointer", transition: "all 0.2s ease"
                }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
              >
                <span style={{ fontSize: 14 }}>➕</span> Add Employee
              </button>
              <button
                onClick={() => onNavigate("admin-attendance")}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 12,
                  background: dk ? "rgba(0,229,168,0.08)" : "rgba(0,229,168,0.06)",
                  border: "1px solid rgba(0,229,168,0.2)", color: "var(--txt)",
                  fontSize: 11, fontWeight: 800, cursor: "pointer", transition: "all 0.2s ease"
                }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
              >
                <span style={{ fontSize: 14 }}>⏱️</span> Mark Attendance
              </button>
              <button
                onClick={() => onNavigate("admin-leaves")}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 12,
                  background: dk ? "rgba(255,190,0,0.08)" : "rgba(255,190,0,0.06)",
                  border: "1px solid rgba(255,190,0,0.2)", color: "var(--txt)",
                  fontSize: 11, fontWeight: 800, cursor: "pointer", transition: "all 0.2s ease"
                }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
              >
                <span style={{ fontSize: 14 }}>📅</span> Add Leave
              </button>
              <button
                onClick={handleDownloadTodayPDF}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 12,
                  background: dk ? "rgba(212,107,62,0.08)" : "rgba(212,107,62,0.06)",
                  border: "1px solid rgba(212,107,62,0.2)", color: "var(--txt)",
                  fontSize: 11, fontWeight: 800, cursor: "pointer", transition: "all 0.2s ease"
                }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
                onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
              >
                <span style={{ fontSize: 14 }}>📊</span> Generate Report
              </button>
            </div>
          </div>

          {/* Recent Activity Card */}
          <div style={{
            background: cardBg,
            border: `1px solid ${cardBorder}`,
            borderRadius: 20, padding: "16px 16px",
            boxShadow: cardShadow, flex: 1
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: "var(--txt)" }}>Recent Activity</div>
              <span onClick={() => onNavigate("admin-attendance")} style={{ fontSize: 10, color: "var(--ac)", fontWeight: 800, cursor: "pointer" }}>View All →</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {realActivities.map((act, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 99, background: act.color, marginTop: 4, boxShadow: `0 0 6px ${act.color}`, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{act.title}</div>
                    <div style={{ fontSize: 10, color: "var(--txt3)" }}>{act.desc}</div>
                  </div>
                  <span style={{ fontSize: 9, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace" }}>{act.time}</span>
                </div>
              ))}
              {realActivities.length === 0 && (
                <div style={{ textAlign: "center", padding: "16px 0", color: "var(--txt3)", fontSize: 11 }}>No recent activity</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. TODAY'S ATTENDANCE TABLE ── */}
      <div style={{
        background: cardBg,
        border: `1px solid ${cardBorder}`,
        borderRadius: 22, overflow: "hidden", marginBottom: 20,
        boxShadow: cardShadow
      }}>
        <div style={{
          padding: "16px 20px", borderBottom: `1px solid ${cardBorder}`,
          display: "flex", alignItems: "center", justifyContent: "space-between"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)" }}>Today's Attendance</div>
            <span style={{ fontSize: 11, color: "var(--txt3)", fontWeight: 700 }}>• {fmtDate(today)}</span>
            <span style={{ fontSize: 10, fontWeight: 800, color: "var(--ac)", background: "rgba(36,99,83,0.1)", border: "1px solid rgba(36,99,83,0.2)", borderRadius: 99, padding: "2px 8px" }}>{ae.length} employees</span>
          </div>
          <button onClick={() => onNavigate("admin-attendance")} style={{ background: "none", border: "none", fontSize: 11, fontWeight: 800, color: "var(--ac)", cursor: "pointer" }}>
            View All Attendance →
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr style={{ background: dk ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)" }}>
                <th style={{ padding: "12px 18px", fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>EMPLOYEE</th>
                <th style={{ padding: "12px 18px", fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }} className="hide-mobile">DEPARTMENT</th>
                <th style={{ padding: "12px 18px", fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>CHECK IN</th>
                <th style={{ padding: "12px 18px", fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }} className="hide-mobile">CHECK OUT</th>
                <th style={{ padding: "12px 18px", fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>STATUS</th>
                <th style={{ padding: "12px 18px", fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em", textAlign: "right" }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredAe.map((emp) => {
                const r = tr.find(a => a.employeeId === emp.id);
                const isHighlighted = highlightEmpId && (emp.id.toLowerCase() === highlightEmpId.toLowerCase() || emp.name?.toLowerCase().includes(highlightEmpId.toLowerCase()));
                return (
                  <tr key={emp.id} style={{
                    borderTop: `1px solid ${cardBorder}`, transition: "all .15s",
                    background: isHighlighted ? "linear-gradient(135deg,rgba(194,81,45,0.18),rgba(212,107,62,0.1))" : "transparent",
                    boxShadow: isHighlighted ? "inset 0 0 0 2px var(--ac), 0 0 16px rgba(194,81,45,0.3)" : "none"
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = isHighlighted ? "rgba(194,81,45,0.22)" : dk ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)"}
                    onMouseLeave={e => e.currentTarget.style.background = isHighlighted ? "rgba(194,81,45,0.18)" : "transparent"}>
                    <td style={{ padding: "12px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: isHighlighted ? "2px solid var(--ac)" : "2px solid rgba(212,107,62,0.3)", boxShadow: isHighlighted ? "0 0 10px rgba(194,81,45,0.5)" : "none" }}>
                          {emp.photo
                            ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900, color: "#fff" }}>{emp.avatar}</div>}
                        </div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <div style={{ fontWeight: 800, fontSize: 13, color: "var(--txt)" }}>{emp.name}</div>
                            {isHighlighted && (
                              <span style={{ fontSize: 9, fontWeight: 900, background: "var(--ac)", color: "#fff", padding: "1px 5px", borderRadius: 4, textTransform: "uppercase" }}>
                                ⭐ Selected
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace" }}>{emp.id}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 18px" }} className="hide-mobile">
                      <span style={{ background: "rgba(212,107,62,0.1)", border: "1px solid rgba(212,107,62,0.2)", borderRadius: 8, padding: "3px 9px", fontSize: 11, fontWeight: 700, color: "var(--ac)" }}>
                        {emp.department || "General"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 18px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, fontWeight: 700, color: r?.checkIn ? "#246353" : "var(--txt3)" }}>
                      {fmtTime(r?.checkIn || null)}
                    </td>
                    <td style={{ padding: "12px 18px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12, fontWeight: 700, color: r?.checkOut ? "#ff6b6b" : "var(--txt3)" }} className="hide-mobile">
                      {fmtTime(r?.checkOut || null)}
                    </td>
                    <td style={{ padding: "12px 18px" }}>
                      <Bdg s={r?.status || "Absent"} />
                    </td>
                    <td style={{ padding: "12px 18px", textAlign: "right" }}>
                      <button onClick={() => onNavigate("admin-attendance")} style={{ background: "none", border: "none", color: "var(--txt3)", cursor: "pointer", fontSize: 16, padding: "4px 8px", borderRadius: 6 }}>
                        ⋮
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredAe.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div style={{ textAlign: "center", padding: "28px 16px", color: "var(--txt3)", fontSize: 13 }}>
                      {searchQuery ? `🔍 No employees found matching "${searchQuery}"` : "No active employees found"}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. BOTTOM ANALYTICS CARDS (4 CARDS WITH SPARK LINES) ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }} className="bottom-sparkline-row">
        {[
          { label: "This Month", val: `${overallRate}%`, title: "Attendance Rate", color: "#d46b3e", points: "0,20 15,14 30,18 45,8 60,12 75,5 90,10" },
          { label: "Avg. Working Hours", val: avgHoursStr, title: "Daily Average", color: "#e0714d", points: "0,18 15,10 30,14 45,6 60,16 75,8 90,4" },
          { label: "Leaves Taken", val: `${approvedLeaves}`, title: "Approved Leaves", color: "#246353", points: "0,22 15,20 30,22 45,22 60,18 75,20 90,22" },
          { label: "Overtime", val: "N/A", title: "Monthly OT", color: "#f97316", points: "0,18 15,14 30,16 45,8 60,12 75,4 90,8" },
        ].map((card, i) => (
          <div key={`admin_spark_${i}`} style={{
            background: cardBg,
            border: `1px solid ${cardBorder}`,
            borderRadius: 18, padding: "16px 16px",
            boxShadow: cardShadow,
            display: "flex", flexDirection: "column", justifyContent: "space-between"
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 4, marginBottom: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", lineHeight: 1.2 }}>{card.label}</span>
              <span style={{ fontSize: 9, fontWeight: 700, color: card.color, background: `${card.color}15`, padding: "2px 6px", borderRadius: 6, whiteSpace: "nowrap", flexShrink: 0 }}>{card.title}</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
              <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: "var(--txt)" }}>
                {card.val}
              </div>
              {/* Sparkline SVG */}
              <svg width={70} height={26} viewBox="0 0 90 26" style={{ overflow: "visible" }}>
                <polyline
                  fill="none"
                  stroke={card.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={card.points}
                />
              </svg>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ADMIN EMPLOYEES ──────────────────────────────────────────────────────────
function AdminEmps({ token, user, planInfo, highlightEmpId = null }) {
  const [emps, setEmps] = useState([]); const [att, setAtt] = useState([]); const [q, setQ] = useState(highlightEmpId || "");
  const [showAdd, setShowAdd] = useState(false); const [firePop, setFirePop] = useState(null);
  const [delPop, setDelPop] = useState(null);
  const [enrollEmpPop, setEnrollEmpPop] = useState(null);
  const [ld, setLd] = useState(true); const [addErr, setAddErr] = useState(""); const [addOk, setAddOk] = useState("");
  const [form, setForm] = useState({ id: "", name: "", phone: "", password: "", department: "Engineering" });
  useEffect(() => { 
    if (!token) { setLd(false); return; }
    Promise.all([
      apiCall("/auth/employees", "GET", null, token).catch(() => []), 
      apiCall("/attendance", "GET", null, token).catch(() => [])
    ]).then(([e, a]) => { 
      setEmps(Array.isArray(e) ? e : []); 
      setAtt(Array.isArray(a) ? a : []); 
    }).catch(() => {}).finally(() => setLd(false)); 
  }, [token]);

  useEffect(() => {
    if (highlightEmpId) setQ(highlightEmpId);
  }, [highlightEmpId]);

  const activeCount = emps.filter(e => e.status === "active").length;
  const limit = planInfo?.employeeLimit ?? -1;
  const isLimitReached = limit !== -1 && activeCount >= limit;
  const hasFaceId = !planInfo || planInfo.features?.aiRecognition !== false;

  const handleEnrollFace = async (descriptor) => {
    if (!enrollEmpPop) return;
    if (!hasFaceId) {
      alert(`AI Face Recognition is not included in the ${planInfo?.planName || 'Starter'} plan. Please upgrade to Pro or Enterprise.`);
      return;
    }
    try {
      await apiCall(`/auth/employees/${enrollEmpPop.id}/face`, "PUT", { descriptor }, token);
      setAddOk(`Face ID enrolled successfully for ${enrollEmpPop.name}!`);
      setTimeout(() => setAddOk(""), 5000);
      setEnrollEmpPop(null);
    } catch (e) {
      alert("Face enrollment failed: " + e.message);
    }
  };
  const add = async () => {
    setAddErr("");
    if (isLimitReached) {
      setAddErr(`Your ${planInfo?.planName || 'Starter'} plan permits a maximum of ${limit} active employees. Please upgrade to Pro or Enterprise.`);
      return;
    }
    if (!form.id || !form.name || !form.password) { setAddErr("ID, Name & Password required."); return; }
    if (form.password.length < 4) { setAddErr("Password min 4 chars."); return; }
    try { const e = await apiCall("/auth/employees", "POST", form, token); setEmps(p => [e, ...p]); setForm({ id: "", name: "", phone: "", password: "", department: "Engineering" }); setShowAdd(false); setAddOk(`${e.name} (${e.id}) added! Share ID & password with them.`); setTimeout(() => setAddOk(""), 6000); } catch (e) { setAddErr(e.message); }
  };
  const fire = async (emp) => { try { await apiCall(`/auth/employees/${emp.id}/fire`, "PUT", {}, token); setEmps(p => p.map(e => e.id === emp.id ? { ...e, status: "fired" } : e)); setFirePop(null); } catch (e) { alert(e.message); } };
  const reinstate = async (id) => { try { await apiCall(`/auth/employees/${id}/reactivate`, "PUT", {}, token); setEmps(p => p.map(e => e.id === id ? { ...e, status: "active" } : e)); } catch (e) { alert(e.message); } };
  const permDelete = async (emp) => { try { await apiCall(`/auth/employees/${emp.id}`, "DELETE", {}, token); setEmps(p => p.filter(e => e.id !== emp.id)); setDelPop(null); setAddOk(`${emp.name} permanently deleted.`); setTimeout(() => setAddOk(""), 4000); } catch (e) { alert(e.message); } };
  const resetDevice = async (id) => { try { await apiCall(`/auth/employees/${id}/reset-device`, "PUT", {}, token); alert('Device reset successfully.'); } catch (e) { alert(e.message); } };
  const downloadEmpReport = async (emp) => {
    const now = new Date();
    const yr = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, "0");
    const myAtt = att.filter(a => a.employeeId === emp.id);
    const res = await downloadAttendancePDF({
      empData: emp,
      records: myAtt,
      monthStr: `${yr}-${mo}`,
      periodTitle: `${MONTHS[now.getMonth()]} ${yr}`,
      companyName: user?.companyName || "AttendOS"
    });
    if (!res.ok) alert("PDF download karne mein dikkat aayi: " + res.error);
  };
  const rows = emps.filter(e => !q || e.name.toLowerCase().includes(q.toLowerCase()) || e.id.toLowerCase().includes(q.toLowerCase()));
  if (ld) return <Ld />;
  return (
    <div className="page">
      <div className="ph"><div className="ph-t">Employees</div><div className="ph-s">Add, manage and remove employees.</div></div>
      {addOk && <div className="alert-ok"><Ic n="ok" s={14} />{addOk}</div>}
      <div style={{ background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 22, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--bdr)", background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n="users" s={15} c="var(--ac)" /></div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900 }}>All Employees</div>
              <div style={{ fontSize: 11, color: "var(--txt3)" }}>
                {rows.length} total · {activeCount} active
                {limit !== -1 && (
                  <span style={{ marginLeft: 6, color: isLimitReached ? "#f87171" : "#c2512d", fontWeight: 800 }}>
                    · {activeCount}/{limit} {planInfo?.planName || 'Plan'} Limit {isLimitReached ? "(Reached)" : ""}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="frow">
            <div className="sbar"><Ic n="search" s={13} c="var(--txt3)" /><input className="sinp" placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} /></div>
            {isLimitReached ? (
              <button className="btn btn-sm" style={{ background: "rgba(248,113,113,0.15)", color: "#f87171", border: "1px solid rgba(248,113,113,0.3)", boxShadow: "0 4px 12px rgba(248,113,113,0.15)", fontWeight: 800 }} onClick={() => { setAddErr(`Your ${planInfo?.planName || 'Starter'} plan permits up to ${limit} active employees. Please upgrade to Pro or Enterprise.`); setShowAdd(true); }}>
                <Ic n="plus" s={13} />Limit Reached ({activeCount}/{limit})
              </button>
            ) : (
              <button className="btn btn-g btn-sm" style={{ boxShadow: "0 4px 12px rgba(34,212,160,0.25)" }} onClick={() => { setShowAdd(true); setAddErr(""); }}><Ic n="plus" s={13} />Add Employee</button>
            )}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr style={{ background: "linear-gradient(135deg,rgba(194,81,45,0.08),rgba(212,107,62,0.04))" }}>
                <th>Employee</th><th>ID</th><th className="hide-mobile">Phone</th><th className="hide-mobile">Dept</th><th>Status</th><th className="hide-mobile">Attendance</th><th style={{ textAlign: "right", paddingRight: 18 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(emp => {
                const myA = att.filter(a => a.employeeId === emp.id);
                const pr = myA.filter(a => ["Present", "Late"].includes(a.status)).length;
                const rate = myA.length ? Math.round((pr / myA.length) * 100) : 0;
                const isFired = emp.status === "fired";
                const isHighlighted = highlightEmpId && (emp.id.toLowerCase() === highlightEmpId.toLowerCase() || emp.name?.toLowerCase().includes(highlightEmpId.toLowerCase()));
                const rateColor = rate >= 85 ? "var(--gr)" : rate >= 70 ? "var(--ye)" : "var(--re)";
                return (
                  <tr key={emp.id}
                    style={{
                      borderTop: "1px solid var(--bdr)", transition: "all .15s",
                      opacity: isFired ? 0.6 : 1,
                      background: isHighlighted ? "linear-gradient(135deg,rgba(194,81,45,0.18),rgba(212,107,62,0.1))" : isFired ? "rgba(248,113,113,0.03)" : "transparent",
                      boxShadow: isHighlighted ? "inset 0 0 0 2px var(--ac), 0 0 16px rgba(194,81,45,0.3)" : "none"
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = isHighlighted ? "rgba(194,81,45,0.22)" : "rgba(194,81,45,0.05)"}
                    onMouseLeave={e => e.currentTarget.style.background = isHighlighted ? "rgba(194,81,45,0.18)" : isFired ? "rgba(248,113,113,0.03)" : "transparent"}>

                    <td style={{ padding: "10px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: isHighlighted ? "2px solid var(--ac)" : `2px solid ${isFired ? "rgba(248,113,113,0.35)" : "rgba(194,81,45,0.3)"}`, boxShadow: isHighlighted ? "0 0 10px rgba(194,81,45,0.5)" : `0 0 0 3px ${isFired ? "rgba(248,113,113,0.08)" : "rgba(194,81,45,0.08)"}` }}>
                          {emp.photo
                            ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover", filter: isFired ? "grayscale(50%)" : "" }} />
                            : <div style={{ width: "100%", height: "100%", background: isFired ? "linear-gradient(135deg,#f87171,#dc2626)" : "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900, color: "#fff" }}>{emp.avatar}</div>}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <div style={{ fontWeight: 800, fontSize: 13, opacity: isFired ? 0.5 : 1 }}>{emp.name}</div>
                            {isHighlighted && (
                              <span style={{ fontSize: 9, fontWeight: 900, background: "var(--ac)", color: "#fff", padding: "1px 5px", borderRadius: 4, textTransform: "uppercase" }}>
                                ⭐ Selected
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10, color: "var(--txt3)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emp.email}</div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: "10px 10px" }}>
                      <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: "var(--ac)", background: "rgba(194,81,45,0.1)", border: "1px solid rgba(194,81,45,0.2)", borderRadius: 6, padding: "2px 6px", fontWeight: 700 }}>{emp.id}</span>
                    </td>

                    <td className="hide-mobile" style={{ fontSize: 12, color: "var(--txt2)", padding: "10px 10px" }}>{emp.phone || "—"}</td>

                    <td className="hide-mobile" style={{ padding: "10px 10px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "var(--txt2)", background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: 6, padding: "2px 8px" }}>{emp.department}</span>
                    </td>

                    <td style={{ padding: "10px 10px" }}><Bdg s={emp.status} /></td>

                    <td className="hide-mobile" style={{ padding: "10px 10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 70 }}>
                        <div style={{ flex: 1, minWidth: 40, height: 6, background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: 99, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${rate}%`, background: rateColor, borderRadius: 99 }} />
                        </div>
                        <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 10, color: rateColor, minWidth: 28, fontWeight: 800 }}>{rate}%</span>
                      </div>
                    </td>

                    <td style={{ padding: "10px 14px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 4, alignItems: "center", justifyContent: "flex-end" }}>
                        <button title="Download PDF Report" style={{ padding: "4px 8px", borderRadius: 7, border: "1px solid rgba(194,81,45,0.25)", background: "rgba(194,81,45,0.1)", color: "var(--ac)", fontSize: 11, fontWeight: 800, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, transition: "all .15s", fontFamily: "'DM Sans',sans-serif", flexShrink: 0 }}
                          onClick={() => downloadEmpReport(emp)}
                          onMouseEnter={e => e.currentTarget.style.background = "rgba(194,81,45,0.22)"}
                          onMouseLeave={e => e.currentTarget.style.background = "rgba(194,81,45,0.1)"}>
                          <Ic n="doc" s={10} c="var(--ac)" />
                        </button>
                        {isFired ? <>
                          <button title="Reinstate Employee" style={{ padding: "4px 8px", borderRadius: 7, border: "1px solid rgba(251,191,36,0.3)", background: "rgba(251,191,36,0.1)", color: "var(--ye)", fontSize: 11, fontWeight: 800, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, transition: "all .15s", fontFamily: "'DM Sans',sans-serif", flexShrink: 0 }}
                            onClick={() => reinstate(emp.id)}
                            onMouseEnter={e => e.currentTarget.style.background = "rgba(251,191,36,0.22)"}
                            onMouseLeave={e => e.currentTarget.style.background = "rgba(251,191,36,0.1)"}>
                            <Ic n="spin2" s={10} c="var(--ye)" />Reinstate
                          </button>
                          <button title="Delete Permanently" style={{ padding: "4px 8px", borderRadius: 7, border: "1px solid rgba(248,113,113,0.3)", background: "rgba(248,113,113,0.1)", color: "var(--re)", fontSize: 11, fontWeight: 800, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, transition: "all .15s", fontFamily: "'DM Sans',sans-serif", flexShrink: 0 }}
                            onClick={() => setDelPop(emp)}
                            onMouseEnter={e => e.currentTarget.style.background = "rgba(248,113,113,0.22)"}
                            onMouseLeave={e => e.currentTarget.style.background = "rgba(248,113,113,0.1)"}>
                            <Ic n="trash" s={10} c="var(--re)" />Delete
                          </button>
                        </> : <>
                          {hasFaceId ? (
                            <button title="Enroll Face ID" style={{ padding: "4px 9px", borderRadius: 99, border: "1px solid var(--acg)", background: "var(--acg2)", color: "var(--ac)", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, transition: "all .15s", fontFamily: "'DM Sans',sans-serif", flexShrink: 0 }}
                              onClick={() => setEnrollEmpPop(emp)}
                              onMouseEnter={e => e.currentTarget.style.background = "var(--acg)"}
                              onMouseLeave={e => e.currentTarget.style.background = "var(--acg2)"}>
                              📷 Face ID
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              title={`🔒 AI Face Recognition requires Pro or Enterprise Plan. Upgrade to Pro or Enterprise to unlock Face ID.`}
                              style={{ padding: "4px 8px", borderRadius: 7, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt3)", fontSize: 10, fontWeight: 700, cursor: "not-allowed", opacity: 0.55, display: "inline-flex", alignItems: "center", gap: 3, flexShrink: 0, pointerEvents: "auto" }}
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                            >
                              🔒 Face ID (Pro)
                            </button>
                          )}
                          <button title="Fire Employee" style={{ padding: "4px 8px", borderRadius: 7, border: "1px solid rgba(248,113,113,0.3)", background: "rgba(248,113,113,0.1)", color: "var(--re)", fontSize: 11, fontWeight: 800, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3, transition: "all .15s", fontFamily: "'DM Sans',sans-serif", flexShrink: 0 }}
                            onClick={() => setFirePop(emp)}
                            onMouseEnter={e => e.currentTarget.style.background = "rgba(248,113,113,0.22)"}
                            onMouseLeave={e => e.currentTarget.style.background = "rgba(248,113,113,0.1)"}>
                            <Ic n="trash" s={10} c="var(--re)" />Fire
                          </button>
                        </>
                        }
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={7}><EmptyState icon="🔍" title="No employees found" sub="Try a different search term." /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="m-box">
            <div className="m-title">➕ Add New Employee</div>
            {isLimitReached && (
              <div className="alert-err" style={{ marginBottom: 14, background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.25)" }}>
                🔒 <b>Plan Limit Reached:</b> Your {planInfo?.planName || 'Starter'} plan allows up to {limit} active employees. Please upgrade your subscription plan to add more.
              </div>
            )}
            {addErr && <div className="alert-err"><Ic n="x" s={13} />{addErr}</div>}
            <div className="fg"><label className="fl">Employee ID *</label><input className="fi" disabled={isLimitReached} placeholder="e.g. EMP005" value={form.id} onChange={e => setForm(f => ({ ...f, id: e.target.value.toUpperCase() }))} /></div>
            <div className="fg"><label className="fl">Full Name *</label><input className="fi" disabled={isLimitReached} placeholder="e.g. Rahul Sharma" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="fg"><label className="fl">Phone Number</label><input className="fi" disabled={isLimitReached} placeholder="9876543210" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="fg"><label className="fl">Department</label><select className="fsel" disabled={isLimitReached} value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>{["Tech Intern", "Non-Tech Intern", "Engineering", "Sales",].map(d => <option key={d}>{d}</option>)}</select></div>
            <div className="fg"><label className="fl">Login Password *</label><PwdIn disabled={isLimitReached} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Employee's password" /></div>
            {/* <div className="infobox">Employee logs in with ID: <strong>{form.id || "EMP_ID"}</strong> and this password.</div> */}
            <div className="m-foot">
              <button className="btn btn-s" onClick={() => setShowAdd(false)}>Cancel</button>
              {isLimitReached ? (
                <button className="btn btn-s" style={{ opacity: 0.6, cursor: "not-allowed", background: "rgba(248,113,113,0.2)", color: "#f87171" }} disabled>
                  🔒 Limit Reached ({activeCount}/{limit})
                </button>
              ) : (
                <button className="btn btn-p" style={{ width: "auto" }} onClick={add}><Ic n="plus" s={14} />Add Employee</button>
              )}
            </div>
          </div>
        </div>
      )}
      {delPop && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && setDelPop(null)}>
          <div className="m-box">
            <div className="m-title" style={{ color: "var(--re)" }}>🗑️ Permanently Delete?</div>
            <p style={{ fontSize: 14, color: "var(--txt2)", lineHeight: 1.7, marginBottom: 14 }}>
              You are about to <strong style={{ color: "var(--re)" }}>permanently delete</strong> <strong style={{ color: "var(--txt)" }}>{delPop.name}</strong> ({delPop.id}).<br />
              <strong style={{ color: "var(--re)" }}>This cannot be undone.</strong> All their data will be erased forever.
            </p>
            <div className="m-foot">
              <button className="btn btn-s" onClick={() => setDelPop(null)}>Cancel</button>
              <button className="btn btn-d" onClick={() => permDelete(delPop)}><Ic n="trash" s={14} />Yes, Delete Permanently</button>
            </div>
          </div>
        </div>
      )}
      {firePop && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && setFirePop(null)}>
          <div className="m-box">
            <div className="m-title" style={{ color: "var(--re)" }}>⚠️ Fire Employee?</div>
            <p style={{ fontSize: 14, color: "var(--txt2)", lineHeight: 1.7, marginBottom: 14 }}>You are about to fire <strong style={{ color: "var(--txt)" }}>{firePop.name}</strong> ({firePop.id}).<br />They will see a "You Are Fired" screen on next login. This can be reversed anytime.</p>
            <div className="m-foot"><button className="btn btn-s" onClick={() => setFirePop(null)}>Cancel</button><button className="btn btn-d" onClick={() => fire(firePop)}><Ic n="trash" s={14} />Yes, Fire</button></div>
          </div>
        </div>
      )}
      {/* Face Scanner Modal for Admin Employee Face Registration */}
      <FaceScannerModal
        isOpen={!!enrollEmpPop}
        onClose={() => setEnrollEmpPop(null)}
        onCapture={handleEnrollFace}
        mode="enroll"
        title={`Enroll Face ID: ${enrollEmpPop?.name || ""}`}
        subtitle="Position employee face in camera frame to register Face ID"
      />
    </div>
  );
}

// ─── ADMIN ATTENDANCE ─────────────────────────────────────────────────────────
function AdminAtt({ token, user, initialEmpModal = null, highlightEmpId = null, onCloseEmpModal }) {
  const [att, setAtt] = useState([]);
  const [emps, setEmps] = useState([]);
  const [q, setQ] = useState(highlightEmpId || "");
  const [df, setDf] = useState("");
  const [sf, setSf] = useState("");
  const [editM, setEditM] = useState(null);
  const [editF, setEditF] = useState({});
  const [ld, setLd] = useState(true);
  const [dlModal, setDlModal] = useState(false);
  const [dlEmp, setDlEmp] = useState("all");
  const [dlMonth, setDlMonth] = useState(() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`; });
  const [dlLoading, setDlLoading] = useState(false);
  const [dlError, setDlError] = useState("");
  const [empModal, setEmpModal] = useState(initialEmpModal);
  const [delPop, setDelPop] = useState(null);

  useEffect(() => {
    if (!token) { setLd(false); return; }
    Promise.all([
      apiCall("/attendance", "GET", null, token).catch(() => []),
      apiCall("/auth/employees", "GET", null, token).catch(() => [])
    ]).then(([a, e]) => {
      const attData = Array.isArray(a) ? a : [];
      const empData = Array.isArray(e) ? e : [];
      setAtt(attData);
      setEmps(empData);
      if (initialEmpModal) {
        const found = empData.find(x => x.id === initialEmpModal.id) || initialEmpModal;
        setEmpModal(found);
      }
    }).catch(() => {}).finally(() => setLd(false));
  }, [token]);

  useEffect(() => {
    if (initialEmpModal) {
      setEmpModal(initialEmpModal);
    }
  }, [initialEmpModal]);

  useEffect(() => {
    if (highlightEmpId) {
      setQ(highlightEmpId);
    }
  }, [highlightEmpId]);

  const dlFiltered = att.filter(a => (!dlMonth || a.date?.startsWith(dlMonth)) && (dlEmp === "all" || a.employeeId === dlEmp));

  const rows = att.filter(a =>
    (!q || a.employeeId.toLowerCase().includes(q.toLowerCase()) || a.employeeName.toLowerCase().includes(q.toLowerCase())) &&
    (!df || a.date === df) &&
    (!sf || a.status === sf)
  );

  const save = async () => {
    const u = await apiCall(`/attendance/${editM.id}`, "PUT", editF, token);
    setAtt(p => p.map(a => a.id === editM.id ? { ...a, ...u } : a));
    setEditM(null);
  };

  const deleteRecord = async (rec) => {
    try {
      await apiCall(`/attendance/${rec.id}`, "DELETE", null, token);
      setAtt(p => p.filter(a => a.id !== rec.id));
      setDelPop(null);
    } catch (e) { alert(e.message); }
  };

  const empRecords = empModal ? att.filter(a => a.employeeId === empModal.id).sort((a, b) => b.date.localeCompare(a.date)) : [];

  const downloadEmpPDF = async (empData, records, monthStr) => {
    setDlError("");
    setDlLoading(true);
    const res = await downloadAttendancePDF({
      empData,
      records,
      monthStr,
      companyName: user?.companyName || "AttendOS"
    });
    setDlLoading(false);
    if (!res.ok) {
      setDlError("PDF generate karne mein problem aayi: " + res.error);
      return false;
    }
    return true;
  };
  if (ld) return <Ld />;

  return (
    <div className="page">
      <div className="ph"><div className="ph-t">Attendance Records</div><div className="ph-s">View and manage all employee attendance.</div></div>

      <div style={{ background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 22, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--bdr)", background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n="clock" s={15} c="var(--ac)" /></div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900 }}>Attendance Records</div>
              <div style={{ fontSize: 11, color: "var(--txt3)" }}>{rows.length} records found</div>
            </div>
          </div>
          <div className="frow">
            <div className="sbar"><Ic n="search" s={13} c="var(--txt3)" /><input className="sinp" placeholder="Search employee..." value={q} onChange={e => setQ(e.target.value)} /></div>
            <input type="date" className="selbox" value={df} onChange={e => setDf(e.target.value)} />
            <select className="selbox" value={sf} onChange={e => setSf(e.target.value)}><option value="">All Status</option><option>Present</option><option>Late</option><option>Half Day</option><option>Absent</option><option>On Leave</option></select>
            <button className="btn btn-p btn-sm" style={{ width: "auto", background: "linear-gradient(135deg,var(--ac),var(--acl))", boxShadow: "0 4px 12px var(--acg)" }} onClick={() => { setDlError(""); setDlModal(true); }}><Ic n="doc" s={13} />Download PDF</button>
          </div>
        </div>
        <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
          {rows.map(r => {
            const isHighlighted = highlightEmpId && (r.employeeId.toLowerCase() === highlightEmpId.toLowerCase() || r.employeeName?.toLowerCase().includes(highlightEmpId.toLowerCase()));
            return (
              <div key={r.id} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 14,
                background: isHighlighted ? "linear-gradient(135deg,rgba(194,81,45,0.18),rgba(212,107,62,0.1))" : "linear-gradient(135deg,rgba(194,81,45,0.04),rgba(212,107,62,0.02))",
                border: isHighlighted ? "2px solid var(--ac)" : "1px solid rgba(194,81,45,0.08)",
                boxShadow: isHighlighted ? "0 0 20px rgba(194,81,45,0.35)" : "none",
                transform: isHighlighted ? "scale(1.005)" : "none",
                transition: "all .2s"
              }}
                onMouseEnter={e => { e.currentTarget.style.background = isHighlighted ? "linear-gradient(135deg,rgba(194,81,45,0.24),rgba(212,107,62,0.15))" : "linear-gradient(135deg,rgba(194,81,45,0.09),rgba(212,107,62,0.05))"; e.currentTarget.style.borderColor = "rgba(194,81,45,0.3)"; e.currentTarget.style.transform = "translateX(3px)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = isHighlighted ? "linear-gradient(135deg,rgba(194,81,45,0.18),rgba(212,107,62,0.1))" : "linear-gradient(135deg,rgba(194,81,45,0.04),rgba(212,107,62,0.02))"; e.currentTarget.style.borderColor = isHighlighted ? "var(--ac)" : "rgba(194,81,45,0.08)"; e.currentTarget.style.transform = isHighlighted ? "scale(1.005)" : "none"; }}>

                {/* Avatar */}
                <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: isHighlighted ? "2px solid var(--ac)" : "2px solid rgba(194,81,45,0.2)", boxShadow: isHighlighted ? "0 0 10px rgba(194,81,45,0.5)" : "0 2px 8px rgba(194,81,45,0.12)", cursor: "pointer" }}
                  onClick={() => setEmpModal(emps.find(e => e.id === r.employeeId) || { id: r.employeeId, name: r.employeeName, avatar: r.employeeName?.slice(0, 2).toUpperCase(), department: r.department })}>
                  {(() => { const emp = emps.find(e => e.id === r.employeeId); return emp?.photo ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 900, color: "#fff" }}>{emp?.avatar || "?"}</div>; })()}
                </div>

                {/* 2-row layout for rest */}
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>

                  {/* Row 1: Name + date + action buttons */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ac)", textDecoration: "underline dotted", cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                          onClick={() => setEmpModal(emps.find(e => e.id === r.employeeId) || { id: r.employeeId, name: r.employeeName, avatar: r.employeeName?.slice(0, 2).toUpperCase(), department: r.department })}>
                          {r.employeeName}
                        </div>
                        {isHighlighted && (
                          <span style={{ fontSize: 9, fontWeight: 900, background: "var(--ac)", color: "#fff", padding: "1px 6px", borderRadius: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>
                            ⭐ Selected
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 10, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {r.employeeId} · {fmtDate(r.date)}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                      <button className="btn btn-s btn-xs" onClick={() => { setEditM(r); setEditF({ checkIn: r.checkIn || "", checkOut: r.checkOut || "", status: r.status }); }}><Ic n="edit" s={11} /></button>
                      <button className="btn btn-d btn-xs" onClick={() => setDelPop(r)}><Ic n="trash" s={11} /></button>
                    </div>
                  </div>

                  {/* Row 2: Time pills + status */}
                  <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: r.checkIn ? "rgba(34,212,160,0.1)" : "rgba(255,255,255,0.03)", border: r.checkIn ? "1px solid rgba(34,212,160,0.22)" : "1px solid var(--bdr)", borderRadius: 8, padding: "4px 8px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: r.checkIn ? "var(--gr)" : "var(--txt3)" }}>
                      {r.checkIn && <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--gr)", flexShrink: 0 }} />}
                      {r.checkIn ? fmtTime(r.checkIn) : "—"}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: r.checkOut ? "rgba(248,113,113,0.1)" : "rgba(255,255,255,0.03)", border: r.checkOut ? "1px solid rgba(248,113,113,0.22)" : "1px solid var(--bdr)", borderRadius: 8, padding: "4px 8px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: r.checkOut ? "var(--re)" : "var(--txt3)" }}>
                      {r.checkOut && <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--re)", flexShrink: 0 }} />}
                      {r.checkOut ? fmtTime(r.checkOut) : "—"}
                    </span>
                    {r.lunchIn && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: r.lunchLate ? "rgba(251,191,36,0.1)" : "rgba(34,212,160,0.08)", border: r.lunchLate ? "1px solid rgba(251,191,36,0.22)" : "1px solid rgba(34,212,160,0.18)", borderRadius: 8, padding: "4px 8px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: r.lunchLate ? "var(--ye)" : "var(--gr)" }}>
                        🍽️ {fmtTime(r.lunchIn)}
                        {r.lunchLate && <span className="bdg b-l" style={{ fontSize: 9, padding: "1px 5px", marginLeft: 2 }}>Late</span>}
                      </span>
                    )}
                    <Bdg s={r.status} />
                    {r.markedByAdmin && <span style={{ fontSize: 9, color: "var(--txt3)", fontWeight: 700 }}>admin</span>}
                  </div>

                </div>
              </div>
            );
          })}
          {rows.length === 0 && <EmptyState icon="🔍" title="No records found" sub="Try different filters or date range." />}
        </div>
      </div>

      {/* Employee Detail Modal */}
      {empModal && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && (setEmpModal(null), onCloseEmpModal && onCloseEmpModal())}>
          <div className="m-box" style={{ maxWidth: 600 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
              <div className="av" style={{ width: 52, height: 52, fontSize: 18, flexShrink: 0, overflow: "hidden", padding: 0, border: "2px solid var(--ac)", boxShadow: "0 0 16px rgba(194,81,45,0.3)" }}>
                {empModal.photo
                  ? <img src={empModal.photo} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                  : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#fff" }}>{empModal.avatar || empModal.name?.slice(0, 2).toUpperCase()}</div>}
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                <div style={{ fontSize: 18, fontWeight: 900 }}>{empModal.name}</div>
                <div style={{ fontSize: 12, color: "var(--txt3)", display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <span style={{ fontFamily: "'IBM Plex Mono',monospace", background: "rgba(194,81,45,0.1)", padding: "1px 6px", borderRadius: 4, color: "var(--ac)", fontWeight: 700 }}>{empModal.id}</span>
                  <span>·</span>
                  <span>{empModal.department || "General"}</span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[
                  { l: "Present", v: empRecords.filter(r => r.status === "Present").length, c: "var(--gr)" },
                  { l: "Late", v: empRecords.filter(r => r.status === "Late").length, c: "var(--ye)" },
                  { l: "Total", v: empRecords.length, c: "var(--ac)" },
                ].map(s => (
                  <div key={s.l} style={{ textAlign: "center", background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: 10, padding: "8px 14px" }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: s.c, fontFamily: "'IBM Plex Mono',monospace" }}>{s.v}</div>
                    <div style={{ fontSize: 10, color: "var(--txt3)", fontWeight: 700, textTransform: "uppercase" }}>{s.l}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="table-wrap" style={{ maxHeight: 360, overflowY: "auto" }}>
              <table>
                <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th>Del</th></tr></thead>
                <tbody>
                  {empRecords.map(r => (
                    <tr key={r.id}>
                      <td className="mono">{fmtDate(r.date)}</td>
                      <td className="mono" style={{ color: r.checkIn ? "var(--gr)" : "var(--txt3)" }}>{fmtTime(r.checkIn)}</td>
                      <td className="mono" style={{ color: r.checkOut ? "var(--re)" : "var(--txt3)" }}>{fmtTime(r.checkOut)}</td>
                      <td className="mono" style={{ color: "var(--txt2)" }}>{calcHours(r.checkIn, r.checkOut) || "—"}</td>
                      <td><Bdg s={r.status} /></td>
                      <td><button className="btn btn-d btn-xs" onClick={() => setDelPop(r)}><Ic n="trash" s={11} /></button></td>
                    </tr>
                  ))}
                  {empRecords.length === 0 && <tr><td colSpan={6}><EmptyState icon="📋" title="No records" sub="This employee has no attendance records yet." /></td></tr>}
                </tbody>
              </table>
            </div>
            <div className="m-foot" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 18 }}>
              <button
                className="btn btn-p btn-sm"
                style={{ width: "auto", background: "linear-gradient(135deg,#c2512d,#d46b3e)", gap: 6 }}
                onClick={() => downloadEmpPDF(empModal, empRecords, "")}
              >
                <Ic n="doc" s={13} />Download PDF Report
              </button>
              <button className="btn btn-s" onClick={() => { setEmpModal(null); if (onCloseEmpModal) onCloseEmpModal(); }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editM && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && setEditM(null)}>
          <div className="m-box">
            <div className="m-title">Edit Attendance</div>
            <div style={{ fontSize: 12, color: "var(--txt2)", marginBottom: 16 }}>{editM.employeeName} · {fmtDate(editM.date)}</div>
            <div className="fg"><label className="fl">Check In</label><input type="time" className="fi" value={editF.checkIn} onChange={e => setEditF(f => ({ ...f, checkIn: e.target.value }))} /></div>
            <div className="fg"><label className="fl">Check Out</label><input type="time" className="fi" value={editF.checkOut} onChange={e => setEditF(f => ({ ...f, checkOut: e.target.value }))} /></div>
            <div className="fg"><label className="fl">Status</label><select className="fsel" value={editF.status} onChange={e => setEditF(f => ({ ...f, status: e.target.value }))}><option>Present</option><option>Late</option><option>Half Day</option><option>Absent</option></select></div>
            <div className="m-foot"><button className="btn btn-s" onClick={() => setEditM(null)}>Cancel</button><button className="btn btn-p" style={{ width: "auto" }} onClick={save}>Save</button></div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {delPop && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && setDelPop(null)}>
          <div className="m-box" style={{ maxWidth: 400 }}>
            <div className="m-title" style={{ color: "var(--re)" }}>🗑️ Delete Record?</div>
            <p style={{ fontSize: 14, color: "var(--txt2)", lineHeight: 1.7, marginBottom: 14 }}>
              This will permanently delete the attendance record of <strong style={{ color: "var(--txt)" }}>{delPop.employeeName}</strong> for <strong style={{ color: "var(--txt)" }}>{fmtDate(delPop.date)}</strong>.<br />
              <strong style={{ color: "var(--re)" }}>This action cannot be undone.</strong>
            </p>
            <div className="m-foot">
              <button className="btn btn-s" onClick={() => setDelPop(null)}>Cancel</button>
              <button className="btn btn-d" onClick={() => deleteRecord(delPop)}><Ic n="trash" s={14} />Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Download PDF Modal */}
      {dlModal && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && !dlLoading && setDlModal(false)}>
          <div className="m-box" style={{ maxWidth: 420 }}>
            <div className="m-title">📥 Download Attendance Report (PDF)</div>
            <p style={{ fontSize: 13, color: "var(--txt2)", marginBottom: 18, lineHeight: 1.6 }}>Downloads a clean, print-ready <strong style={{ color: "var(--txt)" }}>PDF report</strong> with summary stats and daily records.</p>
            <div className="fg"><label className="fl">Select Employee</label><select className="fsel" value={dlEmp} onChange={e => { setDlEmp(e.target.value); setDlError(""); }}><option value="all">📊 All Employees</option>{emps.map(e => <option key={e.id} value={e.id}>{e.name} ({e.id})</option>)}</select></div>
            <div className="fg"><label className="fl">Month</label><input type="month" className="fi" value={dlMonth} onChange={e => { setDlMonth(e.target.value); setDlError(""); }} /></div>
            {dlError && <div className="alert-err" style={{ marginBottom: 12 }}><Ic n="x" s={13} />{dlError}</div>}
            <div className="infobox" style={{ marginBottom: 16 }}>
              📄 <strong>{dlFiltered.length}</strong> record{dlFiltered.length === 1 ? "" : "s"} found for the selected filter.
            </div>
            <div className="m-foot">
              <button className="btn btn-s" disabled={dlLoading} onClick={() => setDlModal(false)}>Cancel</button>
              <button
                className="btn btn-p"
                style={{ width: "auto" }}
                disabled={dlLoading}
                onClick={async () => {
                  const empData = dlEmp === "all"
                    ? { name: "All Employees", id: "ALL", department: "" }
                    : (emps.find(e => e.id === dlEmp) || { name: dlEmp, id: dlEmp, department: "" });
                  const ok = await downloadEmpPDF(empData, dlFiltered, dlMonth);
                  if (ok) setDlModal(false);
                }}
              >
                {dlLoading ? <><Spin />Generating...</> : <><Ic n="doc" s={14} />Download PDF</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminLeaveCalendarView({ leaves, emps, curDate, setCurDate, today }) {
  const year = curDate.getFullYear();
  const month = curDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const monthLeaves = leaves.filter(l => {
    if (l.status !== "Approved") return false;
    const start = new Date(l.startDate + "T00:00:00");
    const end = new Date((l.endDate || l.startDate) + "T00:00:00");
    const mStart = new Date(year, month, 1);
    const mEnd = new Date(year, month + 1, 0);
    return start <= mEnd && end >= mStart;
  });

  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const onLeaveToday = leaves.filter(l => l.status === "Approved" && todayStr >= l.startDate && todayStr <= (l.endDate || l.startDate));
  const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

  const getLeavesForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return monthLeaves.filter(l => dateStr >= l.startDate && dateStr <= (l.endDate || l.startDate));
  };

  const getEmpPhoto = (id) => emps.find(e => e.id === id)?.photo || null;
  const getEmpAvatar = (id, name) => emps.find(e => e.id === id)?.avatar || name?.slice(0, 2).toUpperCase() || "?";

  return (
    <div>
      {(isCurrentMonth ? onLeaveToday : monthLeaves).length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 12, color: "var(--re)" }}>
            {isCurrentMonth ? `🏖️ On Leave Today (${onLeaveToday.length})` : `📅 ${MONTHS[month]} mein On Leave (${monthLeaves.length})`}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {(isCurrentMonth ? onLeaveToday : monthLeaves).map(l => (
              <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: "var(--rs)", padding: "8px 12px" }}>
                <div className="av" style={{ width: 28, height: 28, fontSize: 9, overflow: "hidden", padding: 0 }}>
                  {getEmpPhoto(l.employeeId) ? <img src={getEmpPhoto(l.employeeId)} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : getEmpAvatar(l.employeeId, l.employeeName)}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800 }}>{l.employeeName}</div>
                  <div style={{ fontSize: 10, color: "var(--txt3)" }}>{l.title}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <button className="btn btn-s btn-sm" onClick={() => setCurDate(new Date(year, month - 1, 1))}>← Prev</button>
          <div style={{ fontSize: 17, fontWeight: 900, color: "var(--txt)" }}>{MONTHS[month]} {year}</div>
          <button className="btn btn-s btn-sm" onClick={() => setCurDate(new Date(year, month + 1, 1))}>Next →</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 6 }}>
          {weekDays.map(d => <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 800, color: "var(--txt3)", padding: "4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayLeaves = getLeavesForDay(day);
            const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
            const isSunday = new Date(year, month, day).getDay() === 0;
            return (
              <div key={day} style={{ minHeight: 64, borderRadius: "var(--rx)", border: `1px solid ${isToday ? "var(--ac)" : "var(--bdr)"}`, background: isToday ? "var(--acg2)" : isSunday ? "var(--red)" : "var(--card2)", padding: "5px 6px" }}>
                <div style={{ fontSize: 11, fontWeight: 900, color: isToday ? "var(--ac)" : isSunday ? "var(--re)" : "var(--txt2)", marginBottom: 4, fontFamily: "'IBM Plex Mono',monospace" }}>{day}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                  {dayLeaves.slice(0, 3).map(l => (
                    <div key={l.id} title={`${l.employeeName} — ${l.title}`} style={{ width: 20, height: 20, borderRadius: "50%", overflow: "hidden", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 7, fontWeight: 900, color: "#fff", flexShrink: 0 }}>
                      {getEmpPhoto(l.employeeId) ? <img src={getEmpPhoto(l.employeeId)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : getEmpAvatar(l.employeeId, l.employeeName)}
                    </div>
                  ))}
                  {dayLeaves.length > 3 && <div style={{ width: 20, height: 20, borderRadius: "50%", background: "var(--yed)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 7, fontWeight: 900, color: "var(--ye)" }}>+{dayLeaves.length - 3}</div>}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--txt2)" }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--acg2)", border: "1px solid var(--ac)" }} /> Today</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--txt2)" }}><div style={{ width: 12, height: 12, borderRadius: 3, background: "var(--red)", border: "1px solid var(--reb)" }} /> Sunday</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--txt2)" }}><div style={{ width: 12, height: 12, borderRadius: "50%", background: "linear-gradient(135deg,#c2512d,#d46b3e)" }} /> On Leave</div>
        </div>
      </div>

      {monthLeaves.length > 0 && (
        <div className="card-sm" style={{ marginTop: 16 }}>
          <div className="card-head"><div className="card-title">This Month ({monthLeaves.length} approved)</div></div>
          <div className="table-wrap">
            <table><thead><tr><th>Employee</th><th>Title</th><th>From</th><th>To</th></tr></thead>
              <tbody>
                {monthLeaves.map(l => (
                  <tr key={l.id}>
                    <td><div className="ec"><div className="av" style={{ width: 26, height: 26, fontSize: 9, overflow: "hidden", padding: 0 }}>{getEmpPhoto(l.employeeId) ? <img src={getEmpPhoto(l.employeeId)} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : getEmpAvatar(l.employeeId, l.employeeName)}</div><div className="en">{l.employeeName}</div></div></td>
                    <td style={{ color: "var(--txt2)" }}>{l.title}</td>
                    <td className="mono">{fmtDate(l.startDate)}</td>
                    <td className="mono">{fmtDate(l.endDate || l.startDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}


// ─── ADMIN LEAVES ─────────────────────────────────────────────────────────────
function AdminLeaves({ token, onPendingUpdate }) {
  const [leaves, setLeaves] = useState([]); const [f, setF] = useState("All"); const [ld, setLd] = useState(true);
  const [reasonPop, setReasonPop] = useState(null);
  const [emps, setEmps] = useState([]);
  const [view, setView] = useState("list"); // "list" or "calendar"
  const [curDate, setCurDate] = useState(new Date());
  useEffect(() => {
    if (!token) { setLd(false); return; }
    Promise.all([
      apiCall("/leave", "GET", null, token).catch(() => []),
      apiCall("/auth/employees", "GET", null, token).catch(() => [])
    ]).then(([l, e]) => {
      const leavesData = Array.isArray(l) ? l : [];
      const empsData = Array.isArray(e) ? e : [];
      setLeaves(leavesData); 
      setEmps(empsData);
      if (onPendingUpdate) onPendingUpdate(leavesData.filter(x => x.status === "Pending").length);
    }).catch(() => {}).finally(() => setLd(false));
  }, [token]);
  const upd = async (id, status) => {
    const u = await apiCall(`/leave/${id}`, "PUT", { status }, token);
    const updated = leaves.map(l => l.id === id ? { ...l, ...u } : l);
    setLeaves(updated);
    if (onPendingUpdate) onPendingUpdate(updated.filter(x => x.status === "Pending").length);
  };
  const rows = leaves.filter(l => f === "All" || l.status === f);
  if (ld) return <Ld />;
  return (
    <div className="page">
      <div className="ph">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div><div className="ph-t">Leave Requests</div><div className="ph-s">Review and approve employee leaves.</div></div>
          <div style={{ display: "flex", gap: 6 }}>
            <button className={`btn btn-sm ${view === "list" ? "btn-p" : "btn-s"}`} onClick={() => setView("list")}><Ic n="doc" s={13} />List</button>
            <button className={`btn btn-sm ${view === "calendar" ? "btn-p" : "btn-s"}`} onClick={() => setView("calendar")}><Ic n="cal" s={13} />Calendar</button>
          </div>
        </div>
      </div>
      {view === "list" && (
        <div style={{ display: "flex", gap: 7, marginBottom: 16, flexWrap: "wrap" }}>
          {["All", "Pending", "Approved", "Rejected"].map(s => <button key={s} className={`btn ${f === s ? "btn-p" : "btn-s"} btn-sm`} onClick={() => setF(s)}>{s}{s !== "All" ? ` (${leaves.filter(l => l.status === s).length})` : ""}</button>)}
        </div>
      )}

      {view === "calendar" && <AdminLeaveCalendarView
        leaves={leaves}
        emps={emps}
        curDate={curDate}
        setCurDate={setCurDate}
        today={new Date()}
      />}



      {view === "list" && (
        <div style={{ marginBottom: 20 }}>
          {/* Stats Row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 }}>
            {[
              { label: "Total", value: leaves.length, color: "var(--ac)", bg: "var(--acg2)", border: "var(--acg)", icon: "📋" },
              { label: "Pending", value: leaves.filter(l => l.status === "Pending").length, color: "var(--ye)", bg: "var(--yed)", border: "var(--yeb)", icon: "⏳" },
              { label: "Approved", value: leaves.filter(l => l.status === "Approved").length, color: "var(--gr)", bg: "var(--grd)", border: "var(--grb)", icon: "✅" },
              { label: "Rejected", value: leaves.filter(l => l.status === "Rejected").length, color: "var(--re)", bg: "var(--red)", border: "var(--reb)", icon: "❌" },
            ].map(s => (
              <div key={s.label} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 18, padding: "16px 10px", textAlign: "center", transition: "transform .2s,box-shadow .2s", cursor: "default", position: "relative", overflow: "hidden" }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = `0 8px 24px ${s.border}`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}>
                <div style={{ position: "absolute", top: -15, right: -15, width: 55, height: 55, borderRadius: "50%", background: `radial-gradient(circle,${s.bg} 0%,transparent 70%)`, pointerEvents: "none" }} />
                <div style={{ fontSize: 18, marginBottom: 6 }}>{s.icon}</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: s.color, fontFamily: "'IBM Plex Mono',monospace", lineHeight: 1, textShadow: `0 0 20px ${s.color}55` }}>{s.value}</div>
                <div style={{ fontSize: 9, fontWeight: 800, color: s.color, marginTop: 5, textTransform: "uppercase", letterSpacing: ".08em", opacity: 0.85 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rows.map(l => {
              const emp = emps.find(e => e.id === l.employeeId);
              const isPending = l.status === "Pending";
              const isApproved = l.status === "Approved";
              const isRejected = l.status === "Rejected";
              const accentColor = isPending ? "var(--ye)" : isApproved ? "var(--gr)" : "var(--re)";
              const accentBg = isPending ? "var(--yed)" : isApproved ? "var(--grd)" : "var(--red)";
              const accentBdr = isPending ? "var(--yeb)" : isApproved ? "var(--grb)" : "var(--reb)";

              return (
                <div key={l.id} style={{
                  background: `linear-gradient(135deg,${accentBg},rgba(194,81,45,0.04))`,
                  border: `1px solid ${accentBdr}`,
                  borderRadius: 20,
                  padding: "16px 18px",
                  position: "relative",
                  overflow: "hidden",
                  transition: "transform .2s, box-shadow .2s",
                  boxShadow: `0 2px 12px ${accentBdr}`
                }}
                  onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 8px 28px ${accentBdr}`; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = `0 2px 12px ${accentBdr}`; }}>

                  {/* Left accent bar */}
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: `linear-gradient(180deg,${accentColor},${accentColor}88)`, borderRadius: "20px 0 0 20px" }} />

                  {/* Glow orb */}
                  <div style={{ position: "absolute", top: -30, right: -30, width: 100, height: 100, borderRadius: "50%", background: `radial-gradient(circle,${accentColor}18 0%,transparent 70%)`, pointerEvents: "none" }} />

                  {/* Row 1: Avatar + Name + Status + Actions */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>

                    {/* Avatar */}
                    <div style={{ width: 42, height: 42, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: `2px solid ${accentColor}55`, boxShadow: `0 0 0 3px ${accentColor}18` }}>
                      {emp?.photo
                        ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <div style={{ width: "100%", height: "100%", background: `linear-gradient(135deg,${accentColor}cc,${accentColor}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 900, color: "#fff" }}>
                          {l.employeeName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                        </div>}
                    </div>

                    {/* Name + ID */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 900, color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.employeeName}</div>
                      <div style={{ fontSize: 10, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace", marginTop: 1 }}>{l.employeeId}</div>
                    </div>

                    {/* Status badge */}
                    <Bdg s={l.status} />

                    {/* Action buttons — only for pending */}
                    {isPending && (
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button style={{ padding: "6px 12px", borderRadius: 10, border: "1px solid var(--grb)", background: "rgba(34,212,160,0.1)", color: "var(--gr)", fontSize: 11, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, transition: "all .2s", fontFamily: "'DM Sans',sans-serif" }}
                          onMouseEnter={e => { e.currentTarget.style.background = "rgba(34,212,160,0.22)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "rgba(34,212,160,0.1)"; e.currentTarget.style.transform = "none"; }}
                          onClick={() => upd(l.id, "Approved")}>
                          <Ic n="ok" s={11} c="var(--gr)" />✓
                        </button>
                        <button style={{ padding: "6px 12px", borderRadius: 10, border: "1px solid var(--reb)", background: "rgba(248,113,113,0.1)", color: "var(--re)", fontSize: 11, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, transition: "all .2s", fontFamily: "'DM Sans',sans-serif" }}
                          onMouseEnter={e => { e.currentTarget.style.background = "rgba(248,113,113,0.22)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "rgba(248,113,113,0.1)"; e.currentTarget.style.transform = "none"; }}
                          onClick={() => upd(l.id, "Rejected")}>
                          <Ic n="x" s={11} c="var(--re)" />✕
                        </button>
                      </div>
                    )}
                    {!isPending && (
                      <span style={{ fontSize: 10, color: "var(--txt3)", background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: 99, padding: "3px 10px", fontWeight: 700, flexShrink: 0 }}>Done ✓</span>
                    )}
                  </div>

                  {/* Row 2: Title chip + Dates + Reason */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", paddingLeft: 52 }}>

                    {/* Title */}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: `${accentColor}18`, border: `1px solid ${accentColor}44`, borderRadius: 8, padding: "4px 10px", fontSize: 11, fontWeight: 800, color: accentColor }}>
                      🏷️ {l.title}
                    </span>

                    {/* Date range */}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(194,81,45,0.08)", border: "1px solid rgba(194,81,45,0.18)", borderRadius: 8, padding: "4px 10px", fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: "var(--ac)", fontWeight: 700 }}>
                      📅 {l.startDate}{l.endDate && l.endDate !== l.startDate ? ` → ${l.endDate}` : ""}
                    </span>

                    {/* Reason — click to expand */}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.04)", border: "1px solid var(--bdr)", borderRadius: 8, padding: "4px 10px", fontSize: 11, color: "var(--txt3)", cursor: "pointer", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", transition: "all .2s" }}
                      onClick={() => setReasonPop(l)}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(194,81,45,0.1)"; e.currentTarget.style.color = "var(--ac)"; e.currentTarget.style.borderColor = "rgba(194,81,45,0.3)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = "var(--txt3)"; e.currentTarget.style.borderColor = "var(--bdr)"; }}>
                      💬 {l.reason || "No reason"}
                    </span>

                  </div>
                </div>
              );
            })}

            {rows.length === 0 && (
              <div style={{ background: "var(--card)", border: "1px solid var(--bdr)", borderRadius: 20, padding: "48px 20px", textAlign: "center" }}>
                <EmptyState icon="✅" title="No leave requests" sub="All caught up! No requests here." />
              </div>
            )}
          </div>
        </div>
      )}
      {reasonPop && (
        <div className="m-bg" onClick={() => setReasonPop(null)}>
          <div className="m-box" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="m-title">📋 Leave Reason</div>
            <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
              <div className="ec"><div className="av" style={{ overflow: "hidden", padding: 0 }}>
                {(() => { const emp = emps.find(e => e.id === reasonPop.employeeId); return emp?.photo ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : reasonPop.employeeName.split(" ").map(w => w[0]).join(""); })()}
              </div><div><div style={{ fontWeight: 800 }}>{reasonPop.employeeName}</div><div style={{ fontSize: 11, color: "var(--txt3)" }}>{reasonPop.title} · {reasonPop.startDate}{reasonPop.endDate !== reasonPop.startDate ? ` → ${reasonPop.endDate}` : ""}</div></div></div>
              <Bdg s={reasonPop.status} />
            </div>
            <div style={{ background: "var(--card2)", border: "1px solid var(--bdr)", borderRadius: "var(--rs)", padding: "14px 16px", fontSize: 14, color: "var(--txt)", lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {reasonPop.reason || "No reason provided."}
            </div>
            <div className="m-foot"><button className="btn btn-s" onClick={() => setReasonPop(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN ALL EMPLOYEES ──────────────────────────────────────────────────────
function AdminAllEmployees({ token }) {
  const [emps, setEmps] = useState([]);
  const [ld, setLd] = useState(true);
  const [q, setQ] = useState("");
  const [passwords, setPasswords] = useState({});
  // passwords ab DB se aayenge via plainPassword field
  const [showPwId, setShowPwId] = useState(null);
  const [changePop, setChangePop] = useState(null);
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwLd, setPwLd] = useState(false);

  useEffect(() => {
    if (!token) { setLd(false); return; }
    apiCall("/auth/employees", "GET", null, token)
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        setEmps(list);
        const pwMap = {};
        list.forEach(e => { if (e.plainPassword) pwMap[e.id] = e.plainPassword; });
        setPasswords(pwMap);
      })
      .catch(() => setEmps([]))
      .finally(() => setLd(false));
  }, [token]);

  const openChange = (emp) => {
    setChangePop(emp);
    setNewPw("");
    setPwMsg("");
  };

  const resetDevice = async (emp) => {
    try {
      await apiCall(`/auth/employees/${emp.id}/reset-device`, "PUT", {}, token);
      setEmps(p => p.map(e => e.id === emp.id ? { ...e, deviceId: null } : e));
      alert(`✅ ${emp.name} device is Reset. Now employee can login with any device.`);
    } catch (e) { alert("❌ " + e.message); }
  };
  const changePassword = async () => {
    if (!newPw || newPw.length < 4) { setPwMsg("❌ Min 4 characters required."); return; }
    setPwLd(true);
    try {
      await apiCall(`/auth/employees/${changePop.id}/password`, "PUT", { password: newPw }, token);
      setPasswords(p => ({ ...p, [changePop.id]: newPw }));
      setEmps(p => p.map(e => e.id === changePop.id ? { ...e, plainPassword: newPw } : e));
      setPwMsg("✅ Password changed!");
      setTimeout(() => { setChangePop(null); setNewPw(""); setPwMsg(""); }, 1200);
    } catch (e) { setPwMsg("❌ " + e.message); }
    finally { setPwLd(false); }
  };

  const rows = emps.filter(e => !q ||
    e.name.toLowerCase().includes(q.toLowerCase()) ||
    e.id.toLowerCase().includes(q.toLowerCase()) ||
    (e.department || "").toLowerCase().includes(q.toLowerCase())
  );

  if (ld) return <Ld />;

  return (
    <div className="page">
      <div className="ph"><div className="ph-t">All Employees</div><div className="ph-s">Employee details and password management.</div></div>
      <div style={{ background: "var(--card)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 22, overflow: "hidden", marginBottom: 20, boxShadow: "var(--sh)" }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--bdr)", background: "linear-gradient(135deg,rgba(194,81,45,0.06),transparent)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(194,81,45,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic n="users" s={15} c="var(--ac)" /></div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900 }}>All Employees</div>
              <div style={{ fontSize: 11, color: "var(--txt3)" }}>{rows.length} total · {rows.filter(e => e.status === "active").length} active</div>
            </div>
          </div>
          <div className="sbar" style={{ minWidth: 200 }}>
            <Ic n="search" s={13} c="var(--txt3)" />
            <input className="sinp" placeholder="Search name, ID, dept..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>
        <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
          {rows.map(emp => (
            <div key={emp.id} style={{ padding: "14px", borderRadius: 14, background: "linear-gradient(135deg,rgba(194,81,45,0.04),rgba(212,107,62,0.02))", border: "1px solid rgba(194,81,45,0.08)", transition: "all .2s" }}
              onMouseEnter={e => { e.currentTarget.style.background = "linear-gradient(135deg,rgba(194,81,45,0.09),rgba(212,107,62,0.05))"; e.currentTarget.style.borderColor = "rgba(194,81,45,0.18)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "linear-gradient(135deg,rgba(194,81,45,0.04),rgba(212,107,62,0.02))"; e.currentTarget.style.borderColor = "rgba(194,81,45,0.08)"; }}>

              {/* Row 1 — Avatar + Name + Status */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "2px solid rgba(194,81,45,0.2)", boxShadow: "0 2px 8px rgba(194,81,45,0.12)" }}>
                  {emp.photo
                    ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: emp.status === "fired" ? 0.5 : 1 }} />
                    : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 900, color: "#fff", opacity: emp.status === "fired" ? 0.5 : 1 }}>{emp.avatar}</div>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "var(--txt)", opacity: emp.status === "fired" ? 0.5 : 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emp.name}</div>
                  <div style={{ fontSize: 10, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace", marginTop: 1 }}>{emp.id} · {emp.department}</div>
                  {emp.phone && <div style={{ fontSize: 10, color: "var(--txt3)", marginTop: 1 }}>{emp.phone}</div>}
                </div>
                <Bdg s={emp.status} />
              </div>

              {/* Row 2 — Password + Actions */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 0 }}>
                  <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 11, color: "var(--txt2)", background: "rgba(194,81,45,0.07)", border: "1px solid rgba(194,81,45,0.15)", borderRadius: 8, padding: "4px 10px", letterSpacing: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {showPwId === emp.id ? (passwords[emp.id] || "—") : (passwords[emp.id] ? "••••••••" : "—")}
                  </span>
                  {passwords[emp.id] && (
                    <button className="icon-btn" style={{ width: 28, height: 28, flexShrink: 0 }} onClick={() => setShowPwId(p => p === emp.id ? null : emp.id)}>
                      <Ic n={showPwId === emp.id ? "eyeoff" : "eye"} s={12} />
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                  <button className="btn btn-s btn-xs" onClick={() => openChange(emp)}>
                    <Ic n="key" s={11} />Change
                  </button>
                  {emp.deviceId && (
                    <button className="btn btn-y btn-xs" onClick={() => resetDevice(emp)}>
                      <Ic n="wifi" s={11} />Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {rows.length === 0 && <EmptyState icon="👥" title="No employees found" sub="Add your first employee or try a different search." />}
        </div>
      </div>

      {/* Password Change Modal */}
      {changePop && (
        <div className="m-bg" onClick={e => e.target === e.currentTarget && setChangePop(null)}>
          <div className="m-box" style={{ maxWidth: 400 }}>
            <div className="m-title">🔑 Change Password</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18, padding: "12px 14px", background: "var(--card2)", borderRadius: "var(--rs)", border: "1px solid var(--bdr)" }}>
              <div className="av" style={{ overflow: "hidden", padding: 0 }}>
                {changePop.photo
                  ? <img src={changePop.photo} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                  : changePop.avatar}
              </div>
              <div>
                <div style={{ fontWeight: 800 }}>{changePop.name}</div>
                <div style={{ fontSize: 12, color: "var(--txt3)" }}>{changePop.id} · {changePop.department}</div>
              </div>
            </div>
            {passwords[changePop.id] && (
              <div className="fg">
                <label className="fl">Current Password</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--card2)", border: "1px solid var(--bdr2)", borderRadius: "var(--rs)", padding: "10px 14px" }}>
                  <span style={{ flex: 1, fontFamily: "'IBM Plex Mono',monospace", fontSize: 14 }}>
                    {showPwId === changePop.id ? passwords[changePop.id] : "••••••••"}
                  </span>
                  <button className="icon-btn" style={{ width: 28, height: 28 }}
                    onClick={() => setShowPwId(p => p === changePop.id ? null : changePop.id)}>
                    <Ic n={showPwId === changePop.id ? "eyeoff" : "eye"} s={13} />
                  </button>
                </div>
              </div>
            )}
            <div className="fg">
              <label className="fl">New Password</label>
              <PwdIn value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Min 4 characters" />
            </div>
            {pwMsg && (
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: pwMsg.startsWith("✅") ? "var(--gr)" : "var(--re)" }}>
                {pwMsg}
              </div>
            )}
            <div className="m-foot">
              <button className="btn btn-s" onClick={() => setChangePop(null)}>Cancel</button>
              <button className="btn btn-p" style={{ width: "auto" }} onClick={changePassword} disabled={pwLd}>
                {pwLd ? <><Spin />Saving...</> : <><Ic n="key" s={14} />Set Password</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN SETTINGS ───────────────────────────────────────────────────────────

function CompanySettings({ token, user, onUpdate }) {
  const [tab, setTab] = useState("branding"); // "branding" | "about"
  const [form, setForm] = useState({ companyName: user.companyName || "", companyLogo: user.companyLogo || "" });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [delPassword, setDelPassword] = useState("");
  const [delModal, setDelModal] = useState(false);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 860);

  // ── Company About State ──
  const [aboutForm, setAboutForm] = useState({
    companyName: user.companyName || "",
    tagline: "Employee Attendance & Workplace Portal",
    aboutText: "",
    industry: "Information Technology & Services",
    website: "",
    location: "",
    phone: "",
    email: "",
    officeHours: "Monday – Friday, 9:30 AM – 6:30 PM",
    instructions: "Office Arrival: Please arrive on time as per your designated shift hours.\nCheck-In Rules: Mark attendance upon arrival. Late punch-ins may be flagged by HR.\nLunch Break: Mark lunch out and return accurately to ensure exact work duration tracking.\nCheck-Out: Remember to mark check-out before leaving the workplace.\nLeave Requests: Apply for leaves in advance via the Leave section for manager approval.\nProfile & Security: Keep your profile photo up to date and your login credentials confidential."
  });
  const [aboutLoading, setAboutLoading] = useState(false);
  const [aboutMsg, setAboutMsg] = useState("");

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 860);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Fetch current company about details
  useEffect(() => {
    if (token) {
      apiCall('/auth/company/about', 'GET', null, token).then(data => {
        if (data) {
          setAboutForm(p => ({
            ...p,
            companyName: data.companyName || user.companyName || "",
            tagline: data.tagline || p.tagline,
            aboutText: data.aboutText || "",
            industry: data.industry || p.industry,
            website: data.website || "",
            location: data.location || "",
            phone: data.phone || "",
            email: data.email || "",
            officeHours: data.officeHours || p.officeHours,
            instructions: data.instructions || p.instructions
          }));
        }
      }).catch(() => {});
    }
  }, [token, user]);

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setMsg("Logo too large (Max 2MB)");
    const reader = new FileReader();
    reader.onload = (ev) => setForm(p => ({ ...p, companyLogo: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const saveBranding = async () => {
    setLoading(true); setMsg("");
    try {
      const r = await apiCall('/auth/company/branding', 'PUT', form, token);
      onUpdate({ ...user, companyName: r.companyName, companyLogo: r.companyLogo });
      setAboutForm(p => ({ ...p, companyName: r.companyName }));
      setMsg("Company branding saved globally!");
    } catch (e) { setMsg(e.message); }
    finally { setLoading(false); }
  };

  const saveAboutDetails = async () => {
    setAboutLoading(true); setAboutMsg("");
    try {
      const r = await apiCall('/auth/company/about', 'PUT', aboutForm, token);
      if (aboutForm.companyName && aboutForm.companyName !== user.companyName) {
        onUpdate({ ...user, companyName: aboutForm.companyName });
        setForm(p => ({ ...p, companyName: aboutForm.companyName }));
      }
      setAboutMsg("✅ Company About & Guidelines updated! Employee dashboards & notifications have been synchronized.");
    } catch (e) {
      setAboutMsg("⚠️ " + (e.message || "Failed to update about details."));
    } finally {
      setAboutLoading(false);
    }
  };

  const deleteCompany = async () => {
    if (!delPassword) return alert("Password required to delete company.");
    try {
      await apiCall('/auth/company', 'DELETE', { password: delPassword }, token);
      alert("Company deleted successfully. You will now be logged out.");
      window.location.reload();
    } catch (e) { alert(e.message); }
  };

  return (
    <div className="page" style={{ paddingBottom: 60 }}>
      {/* Header & Sub-Tabs */}
      <div className="ph" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div className="ph-t">🏢 Company Settings & About</div>
          <div className="ph-s">Customize your company branding, organization overview, and employee guidelines.</div>
        </div>

        {/* Tab Switcher */}
        <div style={{
          display: "flex", gap: 6, padding: 4, borderRadius: 14,
          background: "var(--card)", border: "1px solid var(--bdr)", boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
        }}>
          <button
            onClick={() => { setTab("branding"); setMsg(""); setAboutMsg(""); }}
            style={{
              padding: "7px 14px", borderRadius: 10, border: "none",
              background: tab === "branding" ? "var(--ac)" : "transparent",
              color: tab === "branding" ? "#ffffff" : "var(--txt2)",
              fontSize: 12.5, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
              transition: "all 0.2s ease"
            }}
          >
            🏢 Branding & Security
          </button>
          <button
            onClick={() => { setTab("about"); setMsg(""); setAboutMsg(""); }}
            style={{
              padding: "7px 14px", borderRadius: 10, border: "none",
              background: tab === "about" ? "var(--ac)" : "transparent",
              color: tab === "about" ? "#ffffff" : "var(--txt2)",
              fontSize: 12.5, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
              transition: "all 0.2s ease"
            }}
          >
            📝 Edit Company About
          </button>
        </div>
      </div>

      {tab === "branding" ? (
        /* ════════════════ TAB 1: BRANDING & DANGER ZONE ════════════════ */
        <div style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1.2fr 0.8fr",
          gap: 20,
          alignItems: "start",
          width: "100%"
        }}>
          {/* ── 1. Company Branding Card ── */}
          <div className="l-card" style={{
            background: "var(--card)", border: "1px solid rgba(194,81,45,0.16)",
            borderRadius: 20, padding: "22px 20px", boxShadow: "var(--sh)"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "linear-gradient(135deg,rgba(194,81,45,0.2),rgba(212,107,62,0.12))",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
                }}>
                  🏢
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "var(--txt)" }}>Company Branding</h3>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--txt3)" }}>Global brand appearance for employees & portal</p>
                </div>
              </div>
              <span style={{
                fontSize: 11, background: "rgba(34,197,94,0.12)", color: "#22c55e",
                border: "1px solid rgba(34,197,94,0.25)", padding: "3px 10px", borderRadius: 99, fontWeight: 800
              }}>
                ✓ Included in All Plans
              </span>
            </div>

            {msg && (
              <div style={{
                background: msg.includes("saved") ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
                color: msg.includes("saved") ? "#22c55e" : "#ef4444",
                border: `1px solid ${msg.includes("saved") ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)"}`,
                padding: "10px 14px", borderRadius: 12, marginBottom: 16, fontSize: 12.5, fontWeight: 800
              }}>
                {msg.includes("saved") ? "✅ " : "⚠️ "}{msg}
              </div>
            )}

            <div style={{ marginBottom: 16 }}>
              <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                Company Name
              </label>
              <input
                className="fi"
                value={form.companyName}
                onChange={e => setForm(p => ({ ...p, companyName: e.target.value }))}
                placeholder="e.g. Acme Corporation"
                style={{
                  width: "100%", padding: "11px 14px", borderRadius: 12,
                  border: "1px solid var(--bdr)", background: "var(--card2)",
                  fontSize: 13.5, fontWeight: 700, color: "var(--txt)", boxSizing: "border-box"
                }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>
                Company Logo
              </label>
              <div style={{
                display: "flex", alignItems: "center", gap: 16,
                padding: "14px 16px", borderRadius: 14,
                border: "1px dashed var(--bdr)", background: "var(--card2)", flexWrap: "wrap"
              }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 14, border: "1px solid var(--bdr)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  overflow: "hidden", background: "var(--bg)", flexShrink: 0,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.15)"
                }}>
                  {form.companyLogo ? (
                    <img src={form.companyLogo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain", padding: 4 }} />
                  ) : (
                    <Ic n="image" s={24} c="var(--txt3)" />
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 180 }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    style={{ fontSize: 12, cursor: "pointer", color: "var(--txt2)", width: "100%" }}
                  />
                  <div style={{ fontSize: 10.5, color: "var(--txt3)", marginTop: 6 }}>
                    Recommended: PNG, JPG, or SVG with transparent background (Max 2MB)
                  </div>
                </div>
              </div>
            </div>

            <button
              className="btn btn-p"
              style={{
                width: "100%", padding: "12px", borderRadius: 12,
                background: "linear-gradient(135deg, #c2512d, #c2512d)", color: "#fff",
                fontSize: 13.5, fontWeight: 900, cursor: loading ? "wait" : "pointer",
                boxShadow: "0 4px 16px rgba(194,81,45,0.35)", border: "none"
              }}
              onClick={saveBranding}
              disabled={loading}
            >
              {loading ? "Saving..." : "Save Branding"}
            </button>
          </div>

          {/* ── 2. Danger Zone Card ── */}
          <div className="l-card" style={{
            border: "1px solid rgba(239,68,68,0.3)",
            background: "linear-gradient(135deg, rgba(239,68,68,0.06), rgba(239,68,68,0.02))",
            borderRadius: 20, padding: "20px 20px", boxShadow: "0 4px 20px rgba(239,68,68,0.08)"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>🚨</span>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900, color: "#ef4444" }}>Danger Zone</h3>
              </div>
              <span style={{
                fontSize: 9.5, background: "rgba(239,68,68,0.15)", color: "#ef4444",
                border: "1px solid rgba(239,68,68,0.25)", padding: "2px 8px", borderRadius: 6, fontWeight: 900, textTransform: "uppercase"
              }}>
                Irreversible Action
              </span>
            </div>

            <p style={{ fontSize: 12.5, color: "var(--txt2)", lineHeight: 1.5, marginBottom: 16 }}>
              Permanently delete this company, all associated employee accounts, leaves, attendance logs, and settings. Once deleted, this data cannot be recovered.
            </p>

            <button
              className="btn btn-d"
              style={{
                padding: "10px 18px", borderRadius: 12,
                background: "rgba(239,68,68,0.12)", color: "#ef4444",
                border: "1px solid rgba(239,68,68,0.3)", fontSize: 13, fontWeight: 800,
                cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6,
                transition: "all 0.2s ease"
              }}
              onClick={() => setDelModal(true)}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.22)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.12)"; }}
            >
              <span>🗑️</span> Delete Company...
            </button>
          </div>
        </div>
      ) : (
        /* ════════════════ TAB 2: EDIT COMPANY ABOUT & GUIDELINES ════════════════ */
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 20 }}>
          {aboutMsg && (
            <div style={{
              background: aboutMsg.includes("✅") ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
              color: aboutMsg.includes("✅") ? "#22c55e" : "#ef4444",
              border: `1px solid ${aboutMsg.includes("✅") ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)"}`,
              padding: "14px 18px", borderRadius: 16, fontSize: 13.5, fontWeight: 800,
              boxShadow: "0 4px 16px rgba(0,0,0,0.1)"
            }}>
              {aboutMsg}
            </div>
          )}

          {/* 2-Column Responsive Dashboard Layout */}
          <div style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "1.15fr 0.85fr",
            gap: 22,
            alignItems: "start",
            width: "100%"
          }}>
            {/* ── LEFT COLUMN: Overview, Bio & Guidelines ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              {/* Card 1: Overview & Bio */}
              <div className="l-card" style={{
                background: "var(--card)", border: "1px solid rgba(194,81,45,0.16)",
                borderRadius: 22, padding: "24px 22px", boxShadow: "var(--sh)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: "rgba(194,81,45,0.14)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                    🏢
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 900, color: "var(--txt)" }}>Company Overview & Bio</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "var(--txt3)" }}>Global identity and mission displayed to all staff</p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14, marginBottom: 16 }}>
                  <div>
                    <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                      Company Name
                    </label>
                    <input
                      className="fi"
                      value={aboutForm.companyName}
                      onChange={e => setAboutForm(p => ({ ...p, companyName: e.target.value }))}
                      placeholder="e.g. Acme Corporation"
                      style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13.5, fontWeight: 700, boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                      Tagline / Slogan
                    </label>
                    <input
                      className="fi"
                      value={aboutForm.tagline}
                      onChange={e => setAboutForm(p => ({ ...p, tagline: e.target.value }))}
                      placeholder="e.g. Empowering Global Innovation"
                      style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13.5, fontWeight: 700, boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 6 }}>
                    Industry / Business Domain
                  </label>
                  <input
                    className="fi"
                    value={aboutForm.industry}
                    onChange={e => setAboutForm(p => ({ ...p, industry: e.target.value }))}
                    placeholder="e.g. Information Technology & Services"
                    style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13.5, fontWeight: 700, boxSizing: "border-box", marginBottom: 8 }}
                  />
                  {/* Quick Domain Tags */}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {["IT & Software", "Finance & Banking", "Healthcare", "E-Commerce", "Consulting", "Manufacturing"].map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setAboutForm(p => ({ ...p, industry: tag }))}
                        style={{
                          fontSize: 10.5, fontWeight: 800, padding: "3px 9px", borderRadius: 99,
                          border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt2)",
                          cursor: "pointer", transition: "all .15s ease"
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--ac)"; e.currentTarget.style.color = "var(--ac)"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--bdr)"; e.currentTarget.style.color = "var(--txt2)"; }}
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                    About Us / Company Bio
                  </label>
                  <textarea
                    className="fi"
                    rows={4}
                    value={aboutForm.aboutText}
                    onChange={e => setAboutForm(p => ({ ...p, aboutText: e.target.value }))}
                    placeholder="Write a brief overview about your company's mission, values, and work culture..."
                    style={{
                      width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--bdr)",
                      background: "var(--card2)", color: "var(--txt)", fontSize: 13, lineHeight: 1.6,
                      boxSizing: "border-box", resize: "vertical", fontFamily: "inherit"
                    }}
                  />
                </div>
              </div>

              {/* Card 2: Workplace Guidelines & Policies */}
              <div className="l-card" style={{
                background: "var(--card)", border: "1px solid rgba(194,81,45,0.16)",
                borderRadius: 22, padding: "24px 22px", boxShadow: "var(--sh)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: "rgba(194,81,45,0.14)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                    📋
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 900, color: "var(--txt)" }}>Employee Guidelines & Work Policies</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "var(--txt3)" }}>Rules, check-in discipline, and office culture guidelines</p>
                  </div>
                </div>

                {/* Preset Rule Quick-Add Buttons */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  {[
                    { label: "🕙 Office Timings", rule: "Office Timings: Arrive by 9:30 AM. Grace period is 15 minutes." },
                    { label: "✅ Check-In Rules", rule: "Check-In Rules: Punch-in on the portal immediately upon entering the office." },
                    { label: "🍽️ Lunch Break", rule: "Lunch Break: 1:00 PM to 2:00 PM. Mark lunch out and return promptly." },
                    { label: "📅 Leave Notice", rule: "Leave Applications: Submit planned leave requests at least 3 days in advance." },
                    { label: "💻 Remote Protocol", rule: "Remote Work: Ensure high-speed internet and availability on company chat." }
                  ].map(preset => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setAboutForm(p => ({
                          ...p,
                          instructions: p.instructions ? `${p.instructions.trim()}\n${preset.rule}` : preset.rule
                        }));
                      }}
                      style={{
                        fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 10,
                        border: "1px solid rgba(194,81,45,0.2)", background: "rgba(194,81,45,0.06)",
                        color: "var(--ac)", cursor: "pointer", transition: "all .15s ease"
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = "rgba(194,81,45,0.14)"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "rgba(194,81,45,0.06)"; }}
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <div>
                  <textarea
                    className="fi"
                    rows={8}
                    value={aboutForm.instructions}
                    onChange={e => setAboutForm(p => ({ ...p, instructions: e.target.value }))}
                    placeholder={"Rule Title: Rule Description\nOffice Arrival: Please arrive by 9:30 AM.\nCheck-In Rules: Mark punch-in on portal immediately.\nLunch Break: Mark lunch return accurately."}
                    style={{
                      width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--bdr)",
                      background: "var(--card2)", color: "var(--txt)", fontSize: 13, lineHeight: 1.6,
                      boxSizing: "border-box", resize: "vertical", fontFamily: "inherit"
                    }}
                  />
                  <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 8 }}>
                    💡 Tip: Format each rule as <strong style={{ color: "var(--txt)" }}>Rule Title: Explanation</strong> (1 rule per line). It will be transformed into sleek visual cards on the Employee About Page.
                  </div>
                </div>
              </div>
            </div>

            {/* ── RIGHT COLUMN: Contact Hub, Live Preview & Save ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              {/* Card 3: Contact & Location Info */}
              <div className="l-card" style={{
                background: "var(--card)", border: "1px solid rgba(194,81,45,0.16)",
                borderRadius: 22, padding: "24px 22px", boxShadow: "var(--sh)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: "rgba(194,81,45,0.14)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                    📍
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 900, color: "var(--txt)" }}>Contact & Location Hub</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "var(--txt3)" }}>Official company website, address, and HR support</p>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                      🌐 Official Website URL
                    </label>
                    <input
                      className="fi"
                      value={aboutForm.website}
                      onChange={e => setAboutForm(p => ({ ...p, website: e.target.value }))}
                      placeholder="e.g. https://www.acme.com"
                      style={{ width: "100%", padding: "10px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13, fontWeight: 700, boxSizing: "border-box" }}
                    />
                  </div>

                  <div>
                    <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                      📍 Head Office Address
                    </label>
                    <input
                      className="fi"
                      value={aboutForm.location}
                      onChange={e => setAboutForm(p => ({ ...p, location: e.target.value }))}
                      placeholder="e.g. Cyber City, Hyderabad, India"
                      style={{ width: "100%", padding: "10px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13, fontWeight: 700, boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
                    <div>
                      <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                        📞 Support Phone
                      </label>
                      <input
                        className="fi"
                        value={aboutForm.phone}
                        onChange={e => setAboutForm(p => ({ ...p, phone: e.target.value }))}
                        placeholder="e.g. +91 9876543210"
                        style={{ width: "100%", padding: "10px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13, fontWeight: 700, boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                        ✉️ HR Support Email
                      </label>
                      <input
                        className="fi"
                        value={aboutForm.email}
                        onChange={e => setAboutForm(p => ({ ...p, email: e.target.value }))}
                        placeholder="e.g. hr@acme.com"
                        style={{ width: "100%", padding: "10px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13, fontWeight: 700, boxSizing: "border-box" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="fl" style={{ fontSize: 11, fontWeight: 800, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                      ⏱️ Office Working Hours
                    </label>
                    <input
                      className="fi"
                      value={aboutForm.officeHours}
                      onChange={e => setAboutForm(p => ({ ...p, officeHours: e.target.value }))}
                      placeholder="e.g. Monday – Friday, 9:30 AM – 6:30 PM"
                      style={{ width: "100%", padding: "10px 14px", borderRadius: 12, border: "1px solid var(--bdr)", background: "var(--card2)", color: "var(--txt)", fontSize: 13, fontWeight: 700, boxSizing: "border-box" }}
                    />
                  </div>
                </div>
              </div>

              {/* Card 4: Real-time Live Employee Preview */}
              <div className="l-card" style={{
                background: "var(--card)", border: "1px solid rgba(194,81,45,0.16)",
                borderRadius: 22, padding: "20px 20px", boxShadow: "var(--sh)"
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 16 }}>👁️</span>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 900, color: "var(--txt)" }}>Live Employee Preview</h4>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 800, color: "#22c55e", background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", padding: "2px 8px", borderRadius: 99 }}>
                    ● Real-Time
                  </span>
                </div>

                {/* Mini Preview Box */}
                <div style={{
                  borderRadius: 18, padding: "18px 16px",
                  background: "linear-gradient(135deg, #3c2b25 0%, #2f2a26 52%, #2b5a4d 100%)",
                  boxShadow: "var(--sh)", overflow: "hidden", position: "relative"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12, background: "#ffffff", padding: 3,
                      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden"
                    }}>
                      {user.companyLogo ? (
                        <img src={user.companyLogo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      ) : (
                        <span style={{ fontSize: 20 }}>🏢</span>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 900, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {aboutForm.companyName || "Your Company Name"}
                      </div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.75)", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {aboutForm.tagline || "Tagline & Slogan"}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                    {aboutForm.industry && (
                      <span style={{ fontSize: 9.5, color: "#fff", background: "rgba(255,255,255,0.12)", padding: "2px 8px", borderRadius: 99 }}>
                        💼 {aboutForm.industry}
                      </span>
                    )}
                    {aboutForm.officeHours && (
                      <span style={{ fontSize: 9.5, color: "#fff", background: "rgba(255,255,255,0.12)", padding: "2px 8px", borderRadius: 99 }}>
                        ⏱️ {aboutForm.officeHours}
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.85)", lineHeight: 1.45, maxHeight: 60, overflow: "hidden", textOverflow: "ellipsis" }}>
                    {aboutForm.aboutText || "Company bio and mission statement will be displayed here..."}
                  </div>
                </div>
              </div>

              {/* Card 5: Sticky Save Action Bar */}
              <div style={{
                background: "var(--card)", border: "1px solid rgba(194,81,45,0.2)",
                borderRadius: 22, padding: "20px", boxShadow: "0 8px 32px rgba(194,81,45,0.15)",
                display: "flex", flexDirection: "column", gap: 12
              }}>
                <button
                  className="btn btn-p"
                  style={{
                    width: "100%", padding: "14px 20px", borderRadius: 14,
                    background: "linear-gradient(135deg, #c2512d, #c2512d)", color: "#fff",
                    fontSize: 14, fontWeight: 900, cursor: aboutLoading ? "wait" : "pointer",
                    boxShadow: "0 4px 20px rgba(194,81,45,0.35)", border: "none",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8
                  }}
                  onClick={saveAboutDetails}
                  disabled={aboutLoading}
                >
                  {aboutLoading ? "Saving & Syncing..." : "💾 Save Company About & Guidelines"}
                </button>
                <div style={{ fontSize: 11, color: "var(--txt3)", textAlign: "center", lineHeight: 1.4 }}>
                  ⚡ Live Sync: Automatically updates all employee dashboards and delivers a real-time notification.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {delModal && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 999999,
          background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 16
        }}>
          <div style={{
            background: "var(--card)", border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 22, padding: "24px 22px", width: "100%", maxWidth: 400,
            boxShadow: "0 24px 64px rgba(0,0,0,0.6)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: "rgba(239,68,68,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
              }}>
                🗑️
              </div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#ef4444" }}>Delete Company?</h3>
            </div>

            <p style={{ fontSize: 13, color: "var(--txt2)", lineHeight: 1.6, marginBottom: 16 }}>
              Enter your <strong style={{ color: "var(--txt)" }}>admin password</strong> to confirm the permanent deletion of your organization and all records.
            </p>

            <input
              type="password"
              className="fi"
              placeholder="Enter admin password"
              value={delPassword}
              onChange={e => setDelPassword(e.target.value)}
              style={{
                width: "100%", padding: "10px 14px", borderRadius: 12,
                border: "1px solid var(--bdr)", background: "var(--card2)",
                fontSize: 13, color: "var(--txt)", boxSizing: "border-box", marginBottom: 18
              }}
            />

            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="btn btn-s"
                onClick={() => { setDelModal(false); setDelPassword(""); }}
                style={{ flex: 1, padding: "10px", borderRadius: 12, fontSize: 13, fontWeight: 800 }}
              >
                Cancel
              </button>
              <button
                className="btn btn-d"
                onClick={deleteCompany}
                style={{
                  flex: 1.5, padding: "10px", borderRadius: 12,
                  background: "#dc2626", color: "#fff", border: "none",
                  fontSize: 13, fontWeight: 900, cursor: "pointer"
                }}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminSettings({ token, user, onUpdate }) {
  // ── Password ──
  const [pwForm, setPwForm] = useState({ cur: "", nw: "", cn: "" });
  const [pwErr, setPwErr] = useState(""); const [pwOk, setPwOk] = useState(""); const [pwLd, setPwLd] = useState(false);
  // ── Email ──
  const [emForm, setEmForm] = useState({ newEmail: "", password: "" });
  const [emErr, setEmErr] = useState(""); const [emOk, setEmOk] = useState(""); const [emLd, setEmLd] = useState(false);
  // ── Name ──
  const [nmForm, setNmForm] = useState({ newName: "" });
  const [nmErr, setNmErr] = useState(""); const [nmOk, setNmOk] = useState(""); const [nmLd, setNmLd] = useState(false);
  // ── Photo ──
  const [photoPreview, setPhotoPreview] = useState(user.photo || null);
  const [photoFile, setPhotoFile] = useState(null);
  const [phErr, setPhErr] = useState(""); const [phOk, setPhOk] = useState(""); const [phLd, setPhLd] = useState(false);
  const fileRef = useRef();
  // Sync preview when user.photo updates from parent
  useEffect(() => { if (!photoFile) setPhotoPreview(user.photo || null); }, [user.photo]);

  const syncUser = (updates) => {
    const updated = { ...user, ...updates };
    localStorage.setItem("ams_user", JSON.stringify(updated));
    if (onUpdate) onUpdate(updated);
  };

  const savePw = async () => {
    setPwErr(""); setPwOk("");
    if (!pwForm.cur || !pwForm.nw || !pwForm.cn) { setPwErr("All fields required."); return; }
    if (pwForm.nw !== pwForm.cn) { setPwErr("Passwords do not match."); return; }
    if (pwForm.nw.length < 6) { setPwErr("Min 6 characters."); return; }
    setPwLd(true);
    try { await apiCall("/auth/change-password", "PUT", { currentPassword: pwForm.cur, newPassword: pwForm.nw }, token); setPwOk("Password changed! Use new password next login."); setPwForm({ cur: "", nw: "", cn: "" }); }
    catch (e) { setPwErr(e.message); } finally { setPwLd(false); }
  };

  const saveEmail = async () => {
    setEmErr(""); setEmOk("");
    if (!emForm.newEmail || !emForm.newEmail.includes("@")) { setEmErr("Enter a valid email address."); return; }
    if (!emForm.password) { setEmErr("Confirm with your current password."); return; }
    setEmLd(true);
    try {
      const res = await apiCall("/auth/change-email", "PUT", { newEmail: emForm.newEmail, password: emForm.password }, token);
      syncUser({ email: res.email });
      setEmOk("Email updated! Use new email on next login."); setEmForm({ newEmail: "", password: "" });
    } catch (e) { setEmErr(e.message); } finally { setEmLd(false); }
  };

  const saveName = async () => {
    setNmErr(""); setNmOk("");
    if (!nmForm.newName.trim() || nmForm.newName.trim().length < 2) { setNmErr("Name must be at least 2 characters."); return; }
    setNmLd(true);
    try {
      const res = await apiCall("/auth/change-name", "PUT", { newName: nmForm.newName.trim() }, token);
      syncUser({ name: res.name, avatar: res.avatar });
      setNmOk("Name updated successfully!"); setNmForm({ newName: "" });
    } catch (e) { setNmErr(e.message); } finally { setNmLd(false); }
  };

  const onPhotoSelect = (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setPhErr("Image must be under 5MB."); return; }
    if (!file.type.startsWith("image/")) { setPhErr("Please select an image file."); return; }
    setPhErr("");
    // Compress + resize to max 300x300 before storing
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX = 300;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.85);
        setPhotoPreview(compressed); setPhotoFile(compressed);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const savePhoto = async () => {
    if (!photoFile) { setPhErr("Please select a photo first."); return; }
    setPhErr(""); setPhOk(""); setPhLd(true);
    try {
      const res = await apiCall("/auth/change-photo", "PUT", { photo: photoFile }, token);
      syncUser({ photo: res.photo });
      setPhOk("Photo updated successfully!"); setPhotoFile(null);
    } catch (e) { setPhErr(e.message); } finally { setPhLd(false); }
  };

  const removePhoto = async () => {
    setPhErr(""); setPhOk(""); setPhLd(true);
    try {
      await apiCall("/auth/change-photo", "PUT", { photo: "" }, token);
      syncUser({ photo: null });
      setPhotoPreview(null); setPhotoFile(null); setPhOk("Photo removed.");
    } catch (e) { setPhErr(e.message); } finally { setPhLd(false); }
  };

  return (
    <div className="page">

      {/* ── Page Header ── */}
      <div className="ph">
        <div className="ph-t">⚙️ Settings</div>
        <div className="ph-s">Manage your admin account, security &amp; profile preferences.</div>
      </div>

      {/* ════════════════ HERO PROFILE CARD — Liquid Glass ════════════════ */}
      <div style={{
        position: "relative", overflow: "hidden",
        borderRadius: 32, marginBottom: 20,
        padding: "32px 28px 26px",
        background: "linear-gradient(135deg,rgba(255,255,255,0.08) 0%,rgba(212,107,62,0.05) 45%,rgba(194,81,45,0.1) 100%)",
        backdropFilter: "blur(40px) saturate(2)",
        WebkitBackdropFilter: "blur(40px) saturate(2)",
        border: "1px solid rgba(255,255,255,0.2)", bossShadow: "none",
        boxShadow: "0 12px 64px rgba(194,81,45,0.2),0 2px 0 rgba(255,255,255,0.32) inset,0 -1px 0 rgba(194,81,45,0.14) inset",
      }}>
        {/* Orb TL */}
        <div style={{ position: "absolute", top: -70, left: -50, width: 220, height: 220, borderRadius: "50%", background: "radial-gradient(circle,rgba(212,107,62,0.28),transparent 70%)", filter: "blur(2px)", pointerEvents: "none", animation: "heroPulse 9s ease-in-out infinite" }} />
        {/* Orb BR */}
        <div style={{ position: "absolute", bottom: -60, right: -40, width: 180, height: 180, borderRadius: "50%", background: "radial-gradient(circle,rgba(194,81,45,0.2),transparent 70%)", filter: "blur(4px)", pointerEvents: "none", animation: "heroPulse 11s ease-in-out infinite", animationDelay: "-5s" }} />
        {/* Orb Center */}
        <div style={{ position: "absolute", top: "30%", left: "50%", width: 100, height: 100, borderRadius: "50%", background: "radial-gradient(circle,rgba(196,181,253,0.15),transparent 70%)", filter: "blur(8px)", pointerEvents: "none", animation: "heroPulse 7s ease-in-out infinite", animationDelay: "-2s" }} />
        {/* Prismatic shimmer */}
        <div style={{ position: "absolute", inset: 0, borderRadius: 32, background: "linear-gradient(108deg,transparent 32%,rgba(255,255,255,0.08) 50%,transparent 68%)", animation: "heroShine 6s ease-in-out infinite", pointerEvents: "none" }} />
        {/* Top edge highlight */}
        <div style={{ position: "absolute", top: 0, left: "5%", right: "5%", height: 1, background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.7),transparent)", pointerEvents: "none", borderRadius: 99 }} />

        {/* Content */}
        <div style={{ display: "flex", alignItems: "center", gap: 24, position: "relative", flexWrap: "wrap" }}>

          {/* ── Avatar with iridescent ring ── */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            {/* Spinning conic ring */}
            <div style={{
              position: "absolute", inset: -6, borderRadius: "50%",
              background: "conic-gradient(from 0deg,#c2512d,#d46b3e,#d46b3e,#c4b5fd,#e0714d,#d46b3e,#c2512d)",
              animation: "spin 5s linear infinite", opacity: 0.8, filter: "blur(1px)",
            }} />
            {/* White gap */}
            <div style={{ position: "absolute", inset: -2, borderRadius: "50%", background: "var(--card)", opacity: 0.95 }} />
            {/* Avatar */}
            {photoPreview
              ? <img src={photoPreview} alt="avatar" style={{ position: "relative", zIndex: 1, width: 88, height: 88, borderRadius: "50%", objectFit: "cover", display: "block", boxShadow: "0 10px 36px rgba(194,81,45,0.42)" }} />
              : <div style={{ position: "relative", zIndex: 1, width: 88, height: 88, borderRadius: "50%", background: "linear-gradient(135deg,#c2512d,#d46b3e,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900, color: "#fff", boxShadow: "0 10px 36px rgba(194,81,45,0.42),inset 0 2px 0 rgba(255,255,255,0.3)" }}>{user.avatar}</div>}
            {/* Camera button */}
            <button
              onClick={() => fileRef.current.click()}
              style={{
                position: "absolute", bottom: -2, right: -2, zIndex: 2,
                width: 30, height: 30, borderRadius: "50%", border: "none", cursor: "pointer",
                background: "linear-gradient(135deg,#c2512d,#d46b3e)",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 4px 14px rgba(194,81,45,0.58),0 1px 0 rgba(255,255,255,0.3) inset",
                transition: "transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s",
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.22)"; e.currentTarget.style.boxShadow = "0 6px 22px rgba(194,81,45,0.75),0 1px 0 rgba(255,255,255,0.3) inset"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 4px 14px rgba(194,81,45,0.58),0 1px 0 rgba(255,255,255,0.3) inset"; }}
            ><Ic n="edit" s={13} c="#fff" /></button>
          </div>

          {/* ── Info block ── */}
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 5, background: "linear-gradient(135deg,var(--txt),var(--acl))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{user.name}</div>
            <div style={{ fontSize: 13, color: "var(--txt2)", marginBottom: 12, display: "flex", alignItems: "center", gap: 5 }}>
              <Ic n="bell" s={12} c="var(--txt3)" />
              {user.email}
            </div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "linear-gradient(135deg,rgba(194,81,45,0.2),rgba(212,107,62,0.12))", border: "1px solid rgba(194,81,45,0.3)", borderRadius: 99, padding: "4px 12px", fontSize: 10, fontWeight: 900, color: "var(--ac)", backdropFilter: "blur(8px)", letterSpacing: ".08em" }}>
                <Ic n="gear" s={9} c="var(--ac)" />ADMINISTRATOR
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 99, padding: "4px 12px", fontSize: 10, fontWeight: 800, color: "var(--txt2)", backdropFilter: "blur(4px)" }}>
                <Ic n="key" s={9} c="var(--txt3)" />{user.id}
              </span>
            </div>
          </div>

          {/* ── Photo action buttons ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onPhotoSelect} />
            <button
              onClick={() => fileRef.current.click()}
              style={{
                display: "inline-flex", alignItems: "center", gap: 7,
                padding: "9px 18px", borderRadius: 14, border: "1px solid rgba(34,212,160,0.3)", cursor: "pointer",
                fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 800,
                background: "linear-gradient(135deg,rgba(34,212,160,0.18),rgba(5,150,105,0.1))",
                color: "var(--gr)", backdropFilter: "blur(8px)",
                boxShadow: "0 4px 14px rgba(34,212,160,0.14),inset 0 1px 0 rgba(255,255,255,0.2)",
                transition: "all .2s cubic-bezier(.34,1.56,.64,1)",
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px) scale(1.04)"; e.currentTarget.style.boxShadow = "0 8px 22px rgba(34,212,160,0.28),inset 0 1px 0 rgba(255,255,255,0.2)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 14px rgba(34,212,160,0.14),inset 0 1px 0 rgba(255,255,255,0.2)"; }}
            ><Ic n="edit" s={13} c="var(--gr)" />Change Photo</button>
            {(photoPreview || user.photo) && (
              <button
                onClick={removePhoto} disabled={phLd}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 7,
                  padding: "9px 16px", borderRadius: 14, border: "1px solid rgba(248,113,113,0.28)", cursor: "pointer",
                  fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 800,
                  background: "linear-gradient(135deg,rgba(248,113,113,0.15),rgba(220,38,38,0.08))",
                  color: "var(--re)", backdropFilter: "blur(8px)",
                  boxShadow: "0 4px 12px rgba(248,113,113,0.1),inset 0 1px 0 rgba(255,255,255,0.15)",
                  transition: "all .2s", opacity: phLd ? 0.5 : 1,
                }}
                onMouseEnter={e => { if (!phLd) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 20px rgba(248,113,113,0.24),inset 0 1px 0 rgba(255,255,255,0.15)"; } }}
                onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(248,113,113,0.1),inset 0 1px 0 rgba(255,255,255,0.15)"; }}
              ><Ic n="trash" s={12} c="var(--re)" />Remove</button>
            )}
          </div>
        </div>

        {/* ── Save bar ── */}
        {photoFile && (
          <div style={{
            marginTop: 20, display: "flex", alignItems: "center", gap: 12,
            background: "linear-gradient(135deg,rgba(194,81,45,0.15),rgba(212,107,62,0.08))",
            border: "1px solid rgba(194,81,45,0.28)", borderRadius: 18, padding: "12px 18px",
            backdropFilter: "blur(20px)",
            boxShadow: "0 4px 24px rgba(194,81,45,0.15),inset 0 1px 0 rgba(255,255,255,0.22)",
            position: "relative",
          }}>
            <div style={{ width: 34, height: 34, borderRadius: 11, background: "rgba(194,81,45,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Ic n="info" s={15} c="var(--ac)" />
            </div>
            <span style={{ fontSize: 13, color: "var(--txt2)", flex: 1, fontWeight: 600 }}>New photo selected — save to apply.</span>
            <button onClick={() => { setPhotoPreview(user.photo || null); setPhotoFile(null); }}
              style={{ padding: "8px 15px", borderRadius: 11, border: "1px solid rgba(255,255,255,0.18)", cursor: "pointer", background: "rgba(255,255,255,0.06)", backdropFilter: "blur(8px)", color: "var(--txt2)", fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 800, transition: "all .2s" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.14)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"}
            >Cancel</button>
            <button onClick={savePhoto} disabled={phLd}
              style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 20px", borderRadius: 11, border: "none", cursor: "pointer", background: "linear-gradient(135deg,#c2512d,#d46b3e)", color: "#fff", fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 900, boxShadow: "0 4px 16px rgba(194,81,45,0.42),inset 0 1px 0 rgba(255,255,255,0.3)", transition: "all .2s cubic-bezier(.34,1.56,.64,1)", opacity: phLd ? 0.6 : 1 }}
              onMouseEnter={e => { if (!phLd) { e.currentTarget.style.transform = "translateY(-1px) scale(1.05)"; e.currentTarget.style.boxShadow = "0 8px 26px rgba(194,81,45,0.6),inset 0 1px 0 rgba(255,255,255,0.3)"; } }}
              onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 16px rgba(194,81,45,0.42),inset 0 1px 0 rgba(255,255,255,0.3)"; }}
            >{phLd ? <><Spin />Saving...</> : <><Ic n="ok" s={13} c="#fff" />Save Photo</>}</button>
          </div>
        )}
        {phErr && <div className="alert-err" style={{ marginTop: 12 }}><Ic n="x" s={13} />{phErr}</div>}
        {phOk && <div className="alert-ok" style={{ marginTop: 12 }}><Ic n="ok" s={13} />{phOk}</div>}
      </div>

      {/* ════════════════ SECTION CARDS GRID ════════════════ */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(275px,1fr))", gap: 16, marginBottom: 0 }}>

        {/* ── Change Name Card ── */}
        <div style={{
          position: "relative", overflow: "hidden", borderRadius: 24, padding: "24px 22px",
          background: "linear-gradient(135deg,rgba(255,255,255,0.06),rgba(194,81,45,0.07))",
          backdropFilter: "blur(28px) saturate(1.6)", WebkitBackdropFilter: "blur(28px) saturate(1.6)",
          border: "1px solid rgba(255,255,255,0.16)",
          boxShadow: "0 6px 32px rgba(194,81,45,0.12),0 1px 0 rgba(255,255,255,0.24) inset",
          transition: "transform .25s cubic-bezier(.34,1.56,.64,1),box-shadow .25s",
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 14px 48px rgba(194,81,45,0.2),0 1px 0 rgba(255,255,255,0.24) inset"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 6px 32px rgba(194,81,45,0.12),0 1px 0 rgba(255,255,255,0.24) inset"; }}
        >
          {/* Shimmer */}
          <div style={{ position: "absolute", inset: 0, borderRadius: 24, background: "linear-gradient(110deg,transparent 38%,rgba(255,255,255,0.06) 50%,transparent 62%)", animation: "heroShine 7s ease-in-out infinite", pointerEvents: "none" }} />
          {/* Top edge */}
          <div style={{ position: "absolute", top: 0, left: "10%", right: "10%", height: 1, background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.55),transparent)", pointerEvents: "none" }} />
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, position: "relative" }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: "linear-gradient(135deg,rgba(194,81,45,0.22),rgba(212,107,62,0.14))", border: "1px solid rgba(194,81,45,0.25)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(194,81,45,0.18),inset 0 1px 0 rgba(255,255,255,0.25)" }}>
              <Ic n="edit" s={17} c="var(--ac)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: "-0.01em" }}>Change Name</div>
              <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 1 }}>Update your display name</div>
            </div>
          </div>
          {/* Alerts */}
          {nmErr && <div className="alert-err" style={{ marginBottom: 12 }}><Ic n="x" s={13} />{nmErr}</div>}
          {nmOk && <div className="alert-ok" style={{ marginBottom: 12 }}><Ic n="ok" s={13} />{nmOk}</div>}
          {/* Input */}
          <div className="fg" style={{ position: "relative" }}>
            <label className="fl">New Display Name</label>
            <input className="fi" placeholder={`Current: ${user.name}`} value={nmForm.newName} onChange={e => setNmForm({ newName: e.target.value })} onKeyDown={e => e.key === "Enter" && saveName()}
              style={{ background: "rgba(255,255,255,0.06)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.16)", transition: "all .2s" }}
            />
          </div>
          <button onClick={saveName} disabled={nmLd}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 14, border: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 900, background: "linear-gradient(135deg,#c2512d,#d46b3e)", color: "#fff", boxShadow: "0 6px 20px rgba(194,81,45,0.38),inset 0 1px 0 rgba(255,255,255,0.28)", transition: "all .2s cubic-bezier(.34,1.56,.64,1)", opacity: nmLd ? 0.6 : 1, position: "relative" }}
            onMouseEnter={e => { if (!nmLd) { e.currentTarget.style.transform = "translateY(-2px) scale(1.02)"; e.currentTarget.style.boxShadow = "0 10px 30px rgba(194,81,45,0.52),inset 0 1px 0 rgba(255,255,255,0.28)"; } }}
            onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 6px 20px rgba(194,81,45,0.38),inset 0 1px 0 rgba(255,255,255,0.28)"; }}
          >{nmLd ? <><Spin />Saving...</> : <><Ic n="ok" s={15} c="#fff" />Save Name</>}</button>
        </div>

        {/* ── Change Email Card ── */}
        <div style={{
          position: "relative", overflow: "hidden", borderRadius: 24, padding: "24px 22px",
          background: "var(--card)",
          border: "1px solid var(--bdr)",
          boxShadow: "var(--sh)",
          transition: "transform .26s cubic-bezier(.34,1.56,.64,1),box-shadow .26s",
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "var(--sh2)"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "var(--sh)"; }}
        >
          <div style={{ position: "absolute", inset: 0, borderRadius: 24, background: "linear-gradient(110deg,transparent 38%,rgba(255,255,255,0.06) 50%,transparent 62%)", animation: "heroShine 8s ease-in-out infinite 1.5s", pointerEvents: "none" }} />
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, position: "relative" }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: "var(--grd)", border: "1px solid var(--grb)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--in-sm)" }}>
              <Ic n="bell" s={17} c="var(--gr)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-display)", letterSpacing: "-0.01em" }}>Change Email</div>
              <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 1 }}>Update login email address</div>
            </div>
          </div>
          {emErr && <div className="alert-err" style={{ marginBottom: 12 }}><Ic n="x" s={13} />{emErr}</div>}
          {emOk && <div className="alert-ok" style={{ marginBottom: 12 }}><Ic n="ok" s={13} />{emOk}</div>}
          <div className="fg">
            <label className="fl">New Email Address</label>
            <input className="fi" type="email" placeholder="new@example.com" value={emForm.newEmail} onChange={e => setEmForm(f => ({ ...f, newEmail: e.target.value }))} />
          </div>
          <div className="fg">
            <label className="fl">Confirm with Password</label>
            <PwdIn value={emForm.password} onChange={e => setEmForm(f => ({ ...f, password: e.target.value }))} placeholder="Current password" onKD={e => e.key === "Enter" && saveEmail()} />
          </div>
          <button onClick={saveEmail} disabled={emLd}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 9999, border: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 700, background: "linear-gradient(135deg,#38957e,#266b59)", color: "#fff", boxShadow: "0 6px 20px rgba(45,125,105,0.28)", transition: "all .22s cubic-bezier(.34,1.56,.64,1)", opacity: emLd ? 0.6 : 1 }}
            onMouseEnter={e => { if (!emLd) { e.currentTarget.style.transform = "translateY(-2px) scale(1.02)"; e.currentTarget.style.boxShadow = "0 10px 28px rgba(14,165,233,0.5),inset 0 1px 0 rgba(255,255,255,0.28)"; } }}
            onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 6px 20px rgba(14,165,233,0.36),inset 0 1px 0 rgba(255,255,255,0.28)"; }}
          >{emLd ? <><Spin />Saving...</> : <><Ic n="ok" s={15} c="#fff" />Save Email</>}</button>
        </div>

        {/* ── Change Password Card ── */}
        <div style={{
          position: "relative", overflow: "hidden", borderRadius: 24, padding: "24px 22px",
          background: "var(--card)",
          border: "1px solid var(--bdr)",
          boxShadow: "var(--sh)",
          transition: "transform .26s cubic-bezier(.34,1.56,.64,1),box-shadow .26s",
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "var(--sh2)"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "var(--sh)"; }}
        >
          <div style={{ position: "absolute", inset: 0, borderRadius: 24, background: "linear-gradient(110deg,transparent 38%,rgba(255,255,255,0.06) 50%,transparent 62%)", animation: "heroShine 9s ease-in-out infinite 3s", pointerEvents: "none" }} />
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, position: "relative" }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: "var(--yed)", border: "1px solid var(--yeb)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--in-sm)" }}>
              <Ic n="lock" s={17} c="var(--ye)" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-display)", letterSpacing: "-0.01em" }}>Change Password</div>
              <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 1 }}>Keep your account secure</div>
            </div>
          </div>
          {pwErr && <div className="alert-err" style={{ marginBottom: 12 }}><Ic n="x" s={13} />{pwErr}</div>}
          {pwOk && <div className="alert-ok" style={{ marginBottom: 12 }}><Ic n="ok" s={13} />{pwOk}</div>}
          <div className="fg"><label className="fl">Current Password</label><PwdIn value={pwForm.cur} onChange={e => setPwForm(f => ({ ...f, cur: e.target.value }))} placeholder="Current password" /></div>
          <div className="fg"><label className="fl">New Password</label><PwdIn value={pwForm.nw} onChange={e => setPwForm(f => ({ ...f, nw: e.target.value }))} placeholder="Min 6 characters" /></div>
          <div className="fg"><label className="fl">Confirm New Password</label><PwdIn value={pwForm.cn} onChange={e => setPwForm(f => ({ ...f, cn: e.target.value }))} placeholder="Repeat new password" /></div>
          <button onClick={savePw} disabled={pwLd}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 9999, border: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 700, background: "linear-gradient(135deg,var(--ac),var(--ye))", color: "#fff", boxShadow: "0 6px 20px var(--acg)", transition: "all .22s cubic-bezier(.34,1.56,.64,1)", opacity: pwLd ? 0.6 : 1 }}
            onMouseEnter={e => { if (!pwLd) { e.currentTarget.style.transform = "translateY(-2px) scale(1.015)"; e.currentTarget.style.boxShadow = "0 10px 28px var(--acg)"; } }}
            onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 6px 20px var(--acg)"; }}
          >{pwLd ? <><Spin />Saving...</> : <><Ic n="key" s={15} c="#fff" />Change Password</>}</button>
        </div>

      </div>
    </div>
  );
}

// ─── ANALYTICS PAGE ──────────────────────────────────────────────────────────
function AnalyticsPg({ token, dark, planInfo }) {
  const [overview, setOverview] = useState(null);
  const [daily, setDaily] = useState([]);
  const [dept, setDept] = useState([]);
  const [topPeers, setTopPeers] = useState([]);
  const [days, setDays] = useState(30);
  const [ld, setLd] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!token) { setLd(false); return; }
    setLd(true); setErr("");
    Promise.all([
      apiCall("/analytics/overview", "GET", null, token),
      apiCall(`/analytics/daily?days=${days}`, "GET", null, token),
      apiCall("/analytics/department", "GET", null, token),
      apiCall("/analytics/top-performers?limit=5", "GET", null, token),
    ]).then(([ov, dl, dp, tp]) => {
      setOverview(ov);
      setDaily(dl);
      setDept(dp);
      setTopPeers(tp);
    }).catch(e => setErr(e.message || "Failed to load analytics"))
      .finally(() => setLd(false));
  }, [token, days]);

  const COLORS = { Present: dark ? "#64c6ad" : "#2d7d69", Late: dark ? "#eeb868" : "#b57322", HalfDay: dark ? "#e58362" : "#cd633f", Absent: dark ? "#f28e88" : "#bc433d" };
  const CHART_COLORS = [dark ? "#e58362" : "#cd633f", dark ? "#64c6ad" : "#2d7d69", dark ? "#eeb868" : "#b57322", dark ? "#f28e88" : "#bc433d", "#a68a64", "#5c7d76"];
  const gridColor = dark ? "rgba(245,242,235,0.08)" : "rgba(30,29,26,0.08)";
  const textColor = dark ? "#b0aa9f" : "#666057";

  const todayPie = overview ? [
    { name: "Present", value: overview.today.Present },
    { name: "Late", value: overview.today.Late },
    { name: "HalfDay", value: overview.today.HalfDay },
    { name: "Absent", value: overview.today.Absent },
  ].filter(d => d.value > 0) : [];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "var(--card)", border: "1px solid var(--bdr2)", borderRadius: 14, padding: "10px 14px", boxShadow: "var(--sh2)", fontSize: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 6, color: "var(--txt)" }}>{label}</div>
        {payload.map(p => (
          <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />
            <span style={{ color: textColor }}>{p.name}:</span>
            <span style={{ fontWeight: 800, color: p.color }}>{p.value}{p.name === "Rate" ? "%" : ""}</span>
          </div>
        ))}
      </div>
    );
  };

  const cardStyle = {
    background: "var(--card)",
    border: "1px solid var(--bdr)",
    borderRadius: 24, padding: "20px 22px",
    boxShadow: "var(--sh)",
  };

  if (ld) return <Ld />;
  if (err) return (
    <div className="page">
      <div style={{ ...cardStyle, textAlign: "center", padding: 40 }}>
        <div style={{ fontSize: 32, marginBottom: 10 }}>⚠️</div>
        <div style={{ fontWeight: 800, color: "var(--re)" }}>{err}</div>
      </div>
    </div>
  );

  const isAnalyticsLocked = planInfo && planInfo.features?.analytics === false;

  return (
    <div className="page" style={{ animation: "fadeUp .3s ease" }}>
      {/* Header */}
      <div className="ph" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div className="ph-t">Analytics</div>
          <div className="ph-s">Real-time attendance insights for your team.</div>
        </div>
        {isAnalyticsLocked && (
          <div style={{ background: "rgba(248,113,113,0.12)", color: "#f87171", border: "1px solid rgba(248,113,113,0.3)", padding: "4px 12px", borderRadius: 8, fontSize: 11, fontWeight: 800 }}>
            🔒 Pro & Enterprise Feature
          </div>
        )}
      </div>

      {isAnalyticsLocked && (
        <div style={{ padding: "20px 24px", borderRadius: 18, background: "linear-gradient(135deg,rgba(248,113,113,0.12),rgba(251,191,36,0.08))", border: "1px solid rgba(248,113,113,0.25)", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(248,113,113,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>🔒</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 900, color: "var(--txt)" }}>Analytics Dashboard is Locked on {planInfo?.planName || 'Starter'} Plan</div>
              <div style={{ fontSize: 12, color: "var(--txt2)", marginTop: 2 }}>Upgrade to <strong>Pro Plan</strong> or <strong>Enterprise Plan</strong> to unlock real-time attendance analytics, 30-day trend charts, and department breakdowns.</div>
            </div>
          </div>
          <button className="btn btn-g btn-sm" style={{ boxShadow: "0 4px 12px rgba(34,212,160,0.25)", fontWeight: 800 }} onClick={() => window.open('/#pricing', '_blank')}>
            🚀 Upgrade Plan to Unlock
          </button>
        </div>
      )}

      {/* ── KPI Cards ── */}
      {overview && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 14, marginBottom: 22 }}>
          {[
            { label: "Total Employees", value: overview.totalEmployees, icon: "👥", color: "var(--ac)", bg: "var(--acg2)" },
            { label: "Present Today", value: overview.today.Present, icon: "✅", color: "var(--gr)", bg: "var(--grd)" },
            { label: "Late Today", value: overview.today.Late, icon: "⏰", color: "var(--ye)", bg: "var(--yed)" },
            { label: "Absent Today", value: overview.today.Absent, icon: "❌", color: "var(--re)", bg: "var(--red)" },
            { label: "On Leave", value: overview.today.onLeave, icon: "🏖️", color: "var(--ac)", bg: "var(--acg2)" },
            { label: "Attendance Rate", value: `${overview.attendanceRate}%`, icon: "📈", color: "var(--gr)", bg: "var(--grd)" },
          ].map(kpi => (
            <div key={kpi.label} style={{
              ...cardStyle, display: "flex", alignItems: "center", gap: 12, padding: "16px 18px",
              transition: "transform .2s, box-shadow .2s",
            }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = dark ? "0 12px 40px rgba(0,0,0,0.55)" : "0 12px 40px rgba(0,0,0,0.07)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
            >
              <div style={{ width: 44, height: 44, borderRadius: 13, background: kpi.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{kpi.icon}</div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: kpi.color, lineHeight: 1 }}>{kpi.value}</div>
                <div style={{ fontSize: 10, color: "var(--txt3)", marginTop: 3, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em" }}>{kpi.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Row 1: Trend Chart + Pie ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16, marginBottom: 16, alignItems: "start" }}>

        {/* 30-Day Trend */}
        <div style={cardStyle}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900 }}>📈 Attendance Trend</div>
              <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 2 }}>Daily rate over last {days} days</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[7, 14, 30].map(d => (
                <button key={d} onClick={() => setDays(d)}
                  style={{
                    padding: "5px 12px", borderRadius: 8, border: "1px solid", cursor: "pointer", fontSize: 11, fontWeight: 800, fontFamily: "'DM Sans',sans-serif", transition: "all .2s",
                    background: days === d ? "var(--ac)" : "transparent",
                    borderColor: days === d ? "var(--ac)" : "rgba(194,81,45,0.25)",
                    color: days === d ? "#fff" : "var(--txt2)",
                  }}>{d}D</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={daily} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={dark ? "#e58362" : "#cd633f"} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={dark ? "#e58362" : "#cd633f"} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={dark ? "#64c6ad" : "#2d7d69"} stopOpacity={0.26} />
                  <stop offset="95%" stopColor={dark ? "#64c6ad" : "#2d7d69"} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="day" tick={{ fill: textColor, fontSize: 10 }} tickLine={false} axisLine={false}
                interval={Math.floor(daily.length / 6)} />
              <YAxis tick={{ fill: textColor, fontSize: 10 }} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: textColor, paddingTop: 8 }} />
              <Area type="monotone" dataKey="rate" name="Rate" stroke={dark ? "#e58362" : "#cd633f"} strokeWidth={2.5} fill="url(#rateGrad)" dot={false} activeDot={{ r: 5, fill: dark ? "#e58362" : "#cd633f" }} />
              <Area type="monotone" dataKey="Present" name="Present" stroke={dark ? "#64c6ad" : "#2d7d69"} strokeWidth={1.8} fill="url(#presentGrad)" dot={false} activeDot={{ r: 4, fill: dark ? "#64c6ad" : "#2d7d69" }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Today Status Pie */}
        <div style={{ ...cardStyle, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ alignSelf: "flex-start", marginBottom: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 900 }}>🎯 Today's Status</div>
            <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 2 }}>Workforce breakdown</div>
          </div>
          {todayPie.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={todayPie} cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={3} dataKey="value">
                    {todayPie.map((entry, i) => (
                      <Cell key={entry.name} fill={COLORS[entry.name] || CHART_COLORS[i]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px", justifyContent: "center", marginTop: 8 }}>
                {todayPie.map(d => (
                  <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: COLORS[d.name], flexShrink: 0 }} />
                    <span style={{ color: "var(--txt3)" }}>{d.name}</span>
                    <span style={{ fontWeight: 900, color: COLORS[d.name], fontFamily: "'IBM Plex Mono',monospace" }}>{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon="📊" title="No data yet" sub="Attendance not marked yet today." />
          )}
        </div>
      </div>

      {/* ── Row 2: Bar Chart (stacked) + Dept ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

        {/* Stacked Bar */}
        <div style={cardStyle}>
          <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 4 }}>📊 Daily Breakdown</div>
          <div style={{ fontSize: 11, color: "var(--txt3)", marginBottom: 16 }}>Present vs Late vs Absent</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={daily.slice(-14)} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={12}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="day" tick={{ fill: textColor, fontSize: 9 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: textColor, fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: textColor, paddingTop: 8 }} />
              <Bar dataKey="Present" name="Present" stackId="a" fill={dark ? "#64c6ad" : "#2d7d69"} radius={[0, 0, 0, 0]} />
              <Bar dataKey="Late" name="Late" stackId="a" fill={dark ? "#eeb868" : "#b57322"} />
              <Bar dataKey="Absent" name="Absent" stackId="a" fill={dark ? "rgba(242,142,136,0.55)" : "rgba(188,67,61,0.48)"} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Department Attendance */}
        <div style={cardStyle}>
          <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 4 }}>🏢 Department Rates</div>
          <div style={{ fontSize: 11, color: "var(--txt3)", marginBottom: 14 }}>This month's attendance % by dept</div>
          {dept.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {dept.map((d, i) => (
                <div key={d.department}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: CHART_COLORS[i % CHART_COLORS.length], flexShrink: 0 }} />
                      <span style={{ fontSize: 12, fontWeight: 800 }}>{d.department}</span>
                      <span style={{ fontSize: 10, color: "var(--txt3)" }}>{d.total} emps</span>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace", color: CHART_COLORS[i % CHART_COLORS.length] }}>{d.rate}%</span>
                  </div>
                  <div style={{ height: 7, background: "var(--card2)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${d.rate}%`, background: `linear-gradient(90deg,${CHART_COLORS[i % CHART_COLORS.length]},${CHART_COLORS[(i + 1) % CHART_COLORS.length]})`, borderRadius: 99, transition: "width 1s cubic-bezier(.34,1.56,.64,1)" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="🏢" title="No departments" sub="Add employees to different departments." />
          )}
        </div>
      </div>

      {/* ── Row 3: Top Performers ── */}
      {topPeers.length > 0 && (
        <div style={cardStyle}>
          <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 4 }}>🏆 Top Performers</div>
          <div style={{ fontSize: 11, color: "var(--txt3)", marginBottom: 16 }}>Highest attendance this month</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {topPeers.map((emp, i) => (
              <div key={emp.id} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                background: i === 0 ? "linear-gradient(135deg,rgba(251,191,36,0.12),rgba(245,158,11,0.06))" : "var(--card2)",
                border: i === 0 ? "1px solid rgba(251,191,36,0.25)" : "1px solid var(--bdr)",
                borderRadius: 14, transition: "all .2s",
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = "translateX(3px)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ""; }}
              >
                {/* Rank */}
                <div style={{
                  width: 28, height: 28, borderRadius: 9, background: i === 0 ? "var(--yed)" : i === 1 ? "var(--acg2)" : i === 2 ? "var(--grd)" : "var(--card2)",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 900, flexShrink: 0,
                  color: i === 0 ? "var(--ye)" : i === 1 ? "var(--ac)" : i === 2 ? "var(--gr)" : "var(--txt3)"
                }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                </div>
                {/* Avatar */}
                <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "2px solid rgba(194,81,45,0.2)" }}>
                  {emp.photo
                    ? <img src={emp.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900, color: "#fff" }}>{emp.avatar}</div>}
                </div>
                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{emp.name}</div>
                  <div style={{ fontSize: 10, color: "var(--txt3)", marginTop: 1 }}>{emp.department} · {emp.present}P {emp.late}L {emp.halfday}H</div>
                </div>
                {/* Rate */}
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{
                    fontSize: 18, fontWeight: 900, fontFamily: "'IBM Plex Mono',monospace",
                    color: emp.rate >= 90 ? "#22d4a0" : emp.rate >= 70 ? "#fbbf24" : "#f87171"
                  }}>
                    {emp.rate}%
                  </div>
                  <div style={{ fontSize: 9, color: "var(--txt3)", marginTop: 1 }}>attendance</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SIDEBAR NAV WITH 5-LAYER WHATSAPP LIQUID GLASS VERTICAL LENS ───────────
function SidebarNav({ tabs, pg, handleSetPg, logout, dark, user, planInfo, pendingLeaves }) {
  return (
    <div className="sidebar" style={{
      position: "fixed", top: 66, left: 0, width: 230,
      height: "calc(100vh - 66px)",
      background: "var(--bg)",
      borderRight: `1px solid var(--bdr)`,
      boxShadow: dark ? "6px 0 22px rgba(10,9,8,0.34)" : "6px 0 20px rgba(180,174,164,0.22)",
      display: "flex", flexDirection: "column", padding: "14px 14px",
      zIndex: 100, overflowY: "auto", overflowX: "visible"
    }}>
      <LiquidGlassVerticalNav
        tabs={tabs}
        activeKey={pg}
        onSelect={handleSetPg}
        renderIcon={(iconName) => <Ic n={iconName} s={16} />}
        pendingLeaves={pendingLeaves}
        isAdmin={user?.role === "admin"}
        dark={dark}
      />

      <button className="sb-tab" onClick={logout} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 9999, fontSize: 13, fontWeight: 800, color: "var(--txt3)", border: "none", background: "none", cursor: "pointer", marginTop: 6, position: "relative", zIndex: 1 }}>
        <Ic n="out" s={16} /><span>Sign Out</span>
      </button>

      {/* Sidebar Footer Section */}
      <div style={{ marginTop: "auto", paddingTop: 14 }}>
        {user.role === "admin" ? (
          <div style={{
            background: "var(--card)",
            border: "1px solid var(--acg)",
            borderRadius: 20, padding: "14px 14px 12px", textAlign: "left", position: "relative", overflow: "hidden",
            boxShadow: "var(--sh-sm)", marginBottom: 10,
            pointerEvents: "none"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 16 }}>{planInfo?.planType === "enterprise" ? "🏢" : planInfo?.planType === "starter" ? "⚡" : "👑"}</span>
                <div style={{
                  fontSize: 12.5, fontWeight: 700, fontFamily: "var(--font-display)",
                  color: "var(--txt)"
                }}>
                  {planInfo?.planName ? `${planInfo.planName} Plan` : "Pro Plan"}
                </div>
              </div>
              <span style={{
                fontSize: 9, fontWeight: 800,
                color: "var(--gr)",
                background: "var(--grd)",
                border: "1px solid var(--grb)",
                padding: "2px 7px", borderRadius: 99
              }}>
                Active ✓
              </span>
            </div>

            <div style={{
              fontSize: 10.5,
              color: "var(--txt2)",
              lineHeight: 1.5, marginTop: 4, fontWeight: 600
            }}>
              <div>👥 <b style={{ color: "var(--txt)", fontWeight: 800 }}>{planInfo?.employeeCount ?? 0}</b> / {planInfo?.employeeLimit === -1 || !planInfo?.employeeLimit ? "Unlimited" : planInfo.employeeLimit} Employees</div>
              <div style={{
                marginTop: 3, fontSize: 9.5,
                color: "var(--txt3)",
                display: "flex", alignItems: "center", gap: 4, fontWeight: 700
              }}>
                🗓️ {planInfo?.expiryDate ? `Expires: ${new Date(planInfo.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : "Subscription Active"}
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            borderRadius: 20, padding: "14px 14px 12px",
            background: "var(--card)",
            border: "1px solid var(--bdr)",
            boxShadow: "var(--sh-sm)",
            position: "relative", overflow: "hidden", marginBottom: 10
          }}>
            <div style={{
              position: "absolute", inset: 0, opacity: dark ? 0.14 : 0.10,
              background: "radial-gradient(circle at 85% 15%, var(--ac) 0%, transparent 60%), radial-gradient(circle at 15% 85%, var(--gr) 0%, transparent 60%)",
              pointerEvents: "none"
            }} />
            <div style={{ position: "relative", zIndex: 2 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: "var(--txt3)", textTransform: "uppercase", letterSpacing: ".08em" }}>Daily Quote</span>
                <span style={{ fontSize: 14, color: "var(--ac)", fontWeight: 900 }}>"</span>
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--txt)", lineHeight: 1.45, fontStyle: "italic", marginBottom: 6 }}>
                "{DAILY_QUOTES[new Date().getDate() % DAILY_QUOTES.length].text}"
              </div>
              <div style={{ fontSize: 10, fontWeight: 800, color: "var(--ac)", textAlign: "right" }}>
                — {DAILY_QUOTES[new Date().getDate() % DAILY_QUOTES.length].author}
              </div>
            </div>
          </div>
        )}

        {/* Sidebar User Footer */}
        <div style={{
          background: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
          border: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
          borderRadius: 14, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10
        }}>
          {user.photo
            ? <img src={user.photo} alt="av" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
            : <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#c2512d,#d46b3e)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900 }}>{user.avatar}</div>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: "var(--txt)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</div>
            <div style={{ fontSize: 9, color: "var(--txt3)", fontFamily: "'IBM Plex Mono',monospace", marginTop: 1 }}>{user.role === "admin" ? "Super Admin" : user.id}</div>
          </div>
          <span style={{ fontSize: 10, color: "var(--txt3)" }}>▾</span>
        </div>
      </div>
    </div>
  );
}

function readStoredPortalUser() {
  try {
    const t = localStorage.getItem("ams_token");
    const raw = localStorage.getItem("ams_user");
    if (!t || !raw || raw === "undefined" || raw === "null") return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    localStorage.removeItem("ams_token");
    localStorage.removeItem("ams_user");
    return null;
  }
}

function AttendancePortal() {
  const [dark, setDark] = useState(() => { const s = localStorage.getItem("ams_dark"); return s === null ? true : s === "true"; });
  const [user, setUser] = useState(() => readStoredPortalUser());
  const [pg, setPg] = useState(() => {
    const u = readStoredPortalUser();
    return (u && u.role === "admin") ? "admin-dashboard" : "dashboard";
  });
  const [fired, setFired] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [pendingLeaves, setPendingLeaves] = useState(0);
  const [seenLeaves, setSeenLeaves] = useState(false);
  const [planInfo, setPlanInfo] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [adminEmps, setAdminEmps] = useState([]);
  const [selectedEmpModal, setSelectedEmpModal] = useState(null);
  const [highlightEmpId, setHighlightEmpId] = useState(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [notifsSummary, setNotifsSummary] = useState({ total: 0, unread: 0, alerts: 0, leaves: 0, attendance: 0 });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
  }, [dark]);

  const toggleDark = () => { setDark(!dark); localStorage.setItem("ams_dark", !dark); };
  const login = (u) => {
    setUser(u);
    localStorage.setItem("ams_user", JSON.stringify(u));
    setShowWelcome(true);
    setPg(u.role === "admin" ? "admin-dashboard" : "dashboard");
  };
  const logout = useCallback(() => {
    invalidateApiCache();
    setUser(null);
    setPlanInfo(null);
    setAdminEmps([]);
    setNotifications([]);
    setUnreadNotifsCount(0);
    setPendingLeaves(0);
    localStorage.removeItem("ams_token");
    localStorage.removeItem("ams_user");
    setPg("dashboard");
  }, []);

  useEffect(() => {
    const onAuthExpired = () => logout();
    window.addEventListener("ams-auth-expired", onAuthExpired);
    if (user && !localStorage.getItem("ams_token")) {
      logout();
    }
    return () => window.removeEventListener("ams-auth-expired", onAuthExpired);
  }, [user, logout]);
  const handleSetPg = useCallback((k) => { setPg(k); if (k === "admin-leaves") setSeenLeaves(true); }, []);

  const handleSelectEmployee = (emp) => {
    setSelectedEmpModal(emp);
    setHighlightEmpId(emp.id);
    setPg("admin-attendance");
    setTimeout(() => {
      setHighlightEmpId(null);
    }, 12000);
  };

  const fetchNotifications = async () => {
    const t = localStorage.getItem("ams_token");
    if (!t || !user) return;
    try {
      const data = await apiCall("/notifications", "GET", null, t);
      if (data && data.notifications) {
        setNotifications(data.notifications);
        setUnreadNotifsCount(data.unreadCount || 0);
        setNotifsSummary(data.summary || { total: data.notifications.length, unread: data.unreadCount, alerts: 0, leaves: 0, attendance: 0 });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // 15s live sync
    return () => clearInterval(interval);
  }, [user, pg]);

  const handleMarkNotifRead = async (notifKey) => {
    setNotifications(p => p.map(n => n.id === notifKey ? { ...n, isRead: true } : n));
    setUnreadNotifsCount(c => Math.max(0, c - 1));
    const t = localStorage.getItem("ams_token");
    if (t) {
      try { await apiCall(`/notifications/${notifKey}/read`, "PUT", null, t); } catch {}
    }
  };

  const handleMarkAllNotifsRead = async () => {
    const unreadKeys = notifications.filter(n => !n.isRead).map(n => n.id);
    setNotifications(p => p.map(n => ({ ...n, isRead: true })));
    setUnreadNotifsCount(0);
    const t = localStorage.getItem("ams_token");
    if (t && unreadKeys.length > 0) {
      try { await apiCall('/notifications/read-all', "PUT", { keys: unreadKeys }, t); } catch {}
    }
  };

  const handleDismissNotif = async (notifKey) => {
    const target = notifications.find(n => n.id === notifKey);
    setNotifications(p => p.filter(n => n.id !== notifKey));
    if (target && !target.isRead) {
      setUnreadNotifsCount(c => Math.max(0, c - 1));
    }
    const t = localStorage.getItem("ams_token");
    if (t) {
      try { await apiCall(`/notifications/${notifKey}`, "DELETE", null, t); } catch {}
    }
  };

  const handleClearAllNotifs = async () => {
    const allKeys = notifications.map(n => n.id);
    setNotifications([]);
    setUnreadNotifsCount(0);
    const t = localStorage.getItem("ams_token");
    if (t && allKeys.length > 0) {
      try { await apiCall('/notifications', "DELETE", { keys: allKeys }, t); } catch {}
    }
  };

  const handleNotificationClick = (notif) => {
    handleMarkNotifRead(notif.id);
    if (notif.actionTarget === "admin-leaves") {
      setPg("admin-leaves");
    } else if (notif.actionTarget === "admin-attendance") {
      if (notif.employeeId) {
        const found = adminEmps.find(e => e.id === notif.employeeId) || { id: notif.employeeId, name: notif.employeeName };
        handleSelectEmployee(found);
      } else {
        setPg("admin-attendance");
      }
    } else if (notif.actionTarget === "leave") {
      setPg("leave");
    } else if (notif.actionTarget === "history") {
      setPg("history");
    } else if (notif.actionTarget === "about") {
      setPg("about");
    }
  };

  useEffect(() => {
    const t = localStorage.getItem("ams_token");
    if (t && user) {
      apiCall("/auth/my-plan", "GET", null, t).then(d => setPlanInfo(d)).catch(() => { });
      if (user.role === "admin") {
        apiCall("/leave", "GET", null, t).then(l => {
          const list = Array.isArray(l) ? l : [];
          setPendingLeaves(list.filter(r => r.status === "Pending").length);
        }).catch(() => { });
        apiCall("/auth/employees", "GET", null, t).then(e => setAdminEmps(Array.isArray(e) ? e : [])).catch(() => { });
      }
    }
  }, [user]);

  const token = localStorage.getItem("ams_token");

  const pages = {
    "dashboard": <EmpDash user={user} token={token} setActive={handleSetPg} planInfo={planInfo} dk={dark} />,
    "attendance": <MarkAttend user={user} token={token} />,
    "leave": <LeavePg user={user} token={token} />,
    "history": <HistPg user={user} token={token} />,
    "admin-dashboard": <AdminHome token={token} user={user} dk={dark} planInfo={planInfo} onNavigate={handleSetPg} searchQuery={searchQuery} highlightEmpId={highlightEmpId} />,
    "admin-employees": <AdminEmps token={token} user={user} planInfo={planInfo} highlightEmpId={highlightEmpId} />,
    "admin-attendance": <AdminAtt token={token} user={user} initialEmpModal={selectedEmpModal} highlightEmpId={highlightEmpId} onCloseEmpModal={() => setSelectedEmpModal(null)} />,
    "admin-analytics": <AnalyticsPg token={token} dark={dark} planInfo={planInfo} />,
    "about": <AboutPg user={user} token={token} />,
    "admin-allemployees": <AdminAllEmployees token={token} planInfo={planInfo} />,
    "admin-leaves": <AdminLeaves token={token} onPendingUpdate={(n) => { setPendingLeaves(n); if (n === 0) { setSeenLeaves(false); } }} />,
    "admin-settings": <AdminSettings token={token} user={user} onUpdate={u => setUser(u)} />,
    "admin-company": <CompanySettings token={token} user={user} onUpdate={u => { setUser(u); localStorage.setItem("ams_user", JSON.stringify(u)); }} />,
  };

  const isAnalyticsLocked = planInfo && planInfo.features?.analytics === false;
  const sidebarTabs = useMemo(() => (user?.role === "admin" ? [
    { k: "admin-dashboard", i: "home", l: "Dashboard" },
    { k: "admin-employees", i: "users", l: "Staff" },
    { k: "admin-allemployees", i: "users", l: "All Employees" },
    { k: "admin-attendance", i: "clock", l: "Attendance" },
    { k: "admin-analytics", i: "hist", l: isAnalyticsLocked ? "Analytics 🔒" : "Analytics", isLocked: isAnalyticsLocked, lockMsg: "🔒 Analytics Dashboard requires Pro or Enterprise Plan. Upgrade your plan to view real-time analytics." },
    { k: "admin-leaves", i: "doc", l: "Leaves" },
    { k: "admin-settings", i: "gear", l: "Settings" },
  ] : [
    { k: "dashboard", i: "home", l: "Dashboard" },
    { k: "attendance", i: "clock", l: "My Attendance" },
    { k: "leave", i: "doc", l: "Apply Leave" },
    { k: "history", i: "hist", l: "History" },
    { k: "about", i: "info", l: "About" },
  ]), [user?.role, isAnalyticsLocked]);

  if (fired) return <><style>{CSS(dark)}</style><Fired onBack={() => setFired(false)} /></>;
  if (!user) return <><style>{CSS(dark)}</style><Login onLogin={login} onFired={() => setFired(true)} dark={dark} toggleDark={toggleDark} /></>;

  return (
    <>
      <style>{CSS(dark)}</style>
      {showWelcome && <WelcomeModal user={user} onClose={() => setShowWelcome(false)} />}
      <div className="page-wrap">
        <Topbar
          user={user} dark={dark} toggleDark={toggleDark}
          onLogout={logout} onSettings={() => setPg("admin-settings")}
          onCompanySettings={() => setPg("admin-company")}
          onSearch={setSearchQuery} emps={adminEmps}
          onNavigate={handleSetPg} onSelectEmployee={handleSelectEmployee}
          notifications={notifications}
          unreadNotifsCount={unreadNotifsCount}
          notifsSummary={notifsSummary}
          onMarkNotifRead={handleMarkNotifRead}
          onMarkAllNotifsRead={handleMarkAllNotifsRead}
          onDismissNotif={handleDismissNotif}
          onClearAllNotifs={handleClearAllNotifs}
          onNotificationClick={handleNotificationClick}
          onUpdateUser={u => { setUser(u); localStorage.setItem("ams_user", JSON.stringify(u)); }}
          onRefreshNotifications={fetchNotifications}
        />
        <ServerStatus />
        <SidebarNav
          tabs={sidebarTabs}
          pg={pg}
          handleSetPg={handleSetPg}
          logout={logout}
          dark={dark}
          user={user}
          planInfo={planInfo}
          pendingLeaves={pendingLeaves}
        />
        <div className="centered">{pages[pg] || pages["dashboard"]}</div>
        <BNav active={pg} setActive={handleSetPg} role={user.role} pendingLeaves={pendingLeaves} seenLeaves={seenLeaves} dark={dark} />
      </div>
    </>
  );
}

export default AttendancePortal;
