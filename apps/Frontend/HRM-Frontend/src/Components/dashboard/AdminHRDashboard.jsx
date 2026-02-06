// src/pages/Dashboard/AdminHRDashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import Api from "../../Api";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ComposedChart,
  ScatterChart,
  Scatter,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadialBarChart,
  RadialBar,
  Treemap,
  Sankey,
  FunnelChart,
  Funnel,
  LabelList,
} from "recharts";

import {
  FiUsers,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiFilter,
  FiDownload,
  FiActivity,
  FiSmile,
  FiTrendingUp,
  FiLayers,
  FiBriefcase,
  FiCalendar,
} from "react-icons/fi";

/** =========================
 *  Liquid Glass Periwinkle Theme
 *  ========================= */
const THEME = {
  bg: "#EEF2FF", // periwinkle wash
  text: "#0f172a",
  muted: "#64748b",
  border: "rgba(255,255,255,0.65)",
  glass: "rgba(255,255,255,0.38)",
  glassStrong: "rgba(255,255,255,0.48)",
  glow1: "rgba(129,140,248,0.35)", // periwinkle glow
  glow2: "rgba(168,85,247,0.25)",  // violet glow
  glow3: "rgba(236,72,153,0.18)",  // pink glow
  indigo: "#6366f1",
  violet: "#8b5cf6",
  pink: "#ec4899",
  emerald: "#10b981",
  amber: "#f59e0b",
  blue: "#3b82f6",
};

const PALETTE = [
  "#818cf8", // periwinkle
  "#a78bfa", // violet
  "#f472b6", // pink
  "#34d399", // emerald
  "#fbbf24", // amber
  "#60a5fa", // blue
  "#fb7185", // rose
  "#22c55e", // green
];

const fmtINR = (n) => {
  const val = Number(n || 0);
  try {
    return val.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  } catch {
    return `₹${val}`;
  }
};

const safePct = (num, den) => {
  const d = Number(den || 0);
  if (!d) return 0;
  return Math.round((Number(num || 0) / d) * 100);
};

/** =========================
 *  Glass UI Blocks
 *  ========================= */
const GlassCard = ({ title, icon, action, children, className = "" }) => (
  <div
    className={`relative overflow-hidden rounded-[28px] border p-5 sm:p-6 ${className}`}
    style={{
      background: `linear-gradient(135deg, ${THEME.glassStrong}, ${THEME.glass})`,
      borderColor: THEME.border,
      boxShadow: "0 18px 60px rgba(15, 23, 42, 0.06)",
      backdropFilter: "blur(18px)",
      WebkitBackdropFilter: "blur(18px)",
    }}
  >
    {/* gloss */}
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(900px 380px at 20% 0%, rgba(255,255,255,0.55), rgba(255,255,255,0) 60%)",
      }}
    />
    {/* corner glow */}
    <div
      className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full blur-[60px]"
      style={{ background: THEME.glow1 }}
    />
    <div className="relative z-10">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {icon && (
              <span
                className="grid h-10 w-10 place-items-center rounded-2xl"
                style={{
                  background: "rgba(99,102,241,0.12)",
                  color: THEME.indigo,
                  boxShadow: "inset 0 0 0 1px rgba(99,102,241,0.16)",
                }}
              >
                {icon}
              </span>
            )}
            {title && (
              <h3 className="text-[15px] sm:text-[16px] font-extrabold tracking-tight" style={{ color: THEME.text }}>
                {title}
              </h3>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  </div>
);

const Chip = ({ children }) => (
  <span
    className="rounded-xl px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
    style={{
      background: "rgba(99,102,241,0.10)",
      color: THEME.indigo,
      boxShadow: "inset 0 0 0 1px rgba(99,102,241,0.16)",
    }}
  >
    {children}
  </span>
);

const IconButton = ({ children, onClick, title }) => (
  <button
    onClick={onClick}
    title={title}
    className="grid h-10 w-10 place-items-center rounded-2xl transition-all active:scale-95"
    style={{
      background: "rgba(255,255,255,0.55)",
      border: `1px solid ${THEME.border}`,
      boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
    }}
  >
    {children}
  </button>
);

/** =========================
 *  Data Normalizers (Backend-first)
 *  ========================= */
function normalizeData(dashboardData, workforceData) {
  const empCounts = dashboardData?.employee_counts || { total: 0, active: 0, inactive: 0 };
  const attendanceToday = dashboardData?.attendance_today || { present: 0, absent: 0, late: 0, wfh: 0 };
  const payrollSummary = dashboardData?.payroll_summary || { total_payout: 0, processed: 0, pending: 0 };
  const tasks = dashboardData?.tasks_summary || { "To Do": 0, "In Progress": 0, "Done": 0 };

  // ✅ Prefer backend trend arrays if available, else fallback
  const attendanceTrend =
    workforceData?.attendance_trend ||
    [
      { name: "Mon", present: 85, absent: 15, late: 5 },
      { name: "Tue", present: 88, absent: 12, late: 3 },
      { name: "Wed", present: 90, absent: 10, late: 2 },
      { name: "Thu", present: 87, absent: 13, late: 6 },
      { name: "Fri", present: 86, absent: 14, late: 4 },
      { name: "Sat", present: 72, absent: 28, late: 3 },
    ];

  const payrollTrend =
    workforceData?.payroll_trend ||
    [
      { month: "Aug", amount: 480000 },
      { month: "Sep", amount: 470000 },
      { month: "Oct", amount: 495000 },
      { month: "Nov", amount: 510000 },
      { month: "Dec", amount: 525000 },
      { month: "Jan", amount: 535000 },
    ];

  const headcountTrend =
    workforceData?.headcount_trend ||
    payrollTrend.map((p, i) => ({
      month: p.month,
      headcount: Math.max(10, Math.round((empCounts.total || 80) * (0.92 + i * 0.01))),
      joins: Math.max(0, Math.round((empCounts.total || 80) * 0.02)),
      exits: Math.max(0, Math.round((empCounts.total || 80) * 0.01)),
    }));

  const gender =
    workforceData?.gender_breakdown ||
    [
      { name: "Male", value: 65 },
      { name: "Female", value: 35 },
    ];

  const dept =
    workforceData?.department_headcount ||
    [
      { name: "Production", value: 38 },
      { name: "Quality", value: 16 },
      { name: "Maintenance", value: 12 },
      { name: "HR", value: 8 },
      { name: "Stores", value: 10 },
      { name: "Accounts", value: 6 },
    ];

  const locations =
    workforceData?.location_distribution ||
    [
      { name: "Plant A", size: 44 },
      { name: "Plant B", size: 24 },
      { name: "HO", size: 12 },
      { name: "Remote", size: 8 },
    ];

  const leaveBalance =
    workforceData?.leave_balance ||
    [
      { name: "Casual", value: 45 },
      { name: "Sick", value: 32 },
      { name: "Privilege", value: 28 },
      { name: "CompOff", value: 14 },
    ];

  const leaveUsage =
    workforceData?.leave_usage_trend ||
    attendanceTrend.map((d) => ({
      name: d.name,
      casual: Math.max(0, Math.round((d.absent || 0) * 0.5)),
      sick: Math.max(0, Math.round((d.absent || 0) * 0.35)),
      privilege: Math.max(0, Math.round((d.absent || 0) * 0.15)),
    }));

  const satisfaction =
    workforceData?.satisfaction_radar ||
    [
      { subject: "Work/Life", score: 120, fullMark: 150 },
      { subject: "Salary", score: 98, fullMark: 150 },
      { subject: "Growth", score: 86, fullMark: 150 },
      { subject: "Culture", score: 99, fullMark: 150 },
      { subject: "Management", score: 85, fullMark: 150 },
      { subject: "Facilities", score: 65, fullMark: 150 },
    ];

  const retention =
    workforceData?.retention_rate != null
      ? [{ name: "Retention", uv: Number(workforceData.retention_rate) }]
      : [{ name: "Retention", uv: 92 }];

  const attritionTrend =
    workforceData?.attrition_trend ||
    payrollTrend.map((p, i) => ({
      month: p.month,
      attrition: Math.max(1, Math.round(2 + i * 0.4)),
    }));

  const hiringFunnel =
    workforceData?.hiring_funnel ||
    [
      { name: "Applied", value: 120 },
      { name: "Screened", value: 80 },
      { name: "Interviewed", value: 45 },
      { name: "Offered", value: 12 },
      { name: "Hired", value: 10 },
    ];

  const hiringSources =
    workforceData?.hiring_sources ||
    [
      { name: "Referral", value: 34 },
      { name: "Naukri", value: 28 },
      { name: "LinkedIn", value: 18 },
      { name: "Campus", value: 12 },
      { name: "Agency", value: 8 },
    ];

  const overtimeTrend =
    workforceData?.overtime_trend ||
    attendanceTrend.map((d) => ({
      name: d.name,
      overtimeHrs: Math.max(0, Math.round((d.present || 0) * 0.12)),
    }));

  const payrollSplit =
    workforceData?.payroll_components ||
    [
      { month: "Jan", basic: 260000, hra: 140000, allowances: 90000, incentives: 45000 },
      { month: "Feb", basic: 265000, hra: 142000, allowances: 91000, incentives: 50000 },
      { month: "Mar", basic: 268000, hra: 145000, allowances: 93000, incentives: 52000 },
      { month: "Apr", basic: 272000, hra: 148000, allowances: 95000, incentives: 54000 },
    ];

  const performanceScatter =
    workforceData?.dept_performance_scatter ||
    dept.map((d, i) => ({
      dept: d.name,
      productivity: 60 + i * 7,
      attendance: 70 + i * 4,
    }));

  // Sankey (flow)
  const orgFlow =
    workforceData?.org_flow_sankey ||
    {
      nodes: [
        { name: "Workforce" },
        { name: "Active" },
        { name: "On Leave" },
        { name: "Present" },
        { name: "Late" },
        { name: "Absent" },
      ],
      links: [
        { source: 0, target: 1, value: empCounts.active || Math.max(1, empCounts.total) },
        { source: 1, target: 3, value: attendanceToday.present || 1 },
        { source: 1, target: 4, value: attendanceToday.late || 1 },
        { source: 1, target: 5, value: attendanceToday.absent || 1 },
        { source: 1, target: 2, value: Math.max(1, Math.round((empCounts.active || 1) * 0.06)) },
      ],
    };

  // Tasks donut
  const taskDonut = [
    { name: "To Do", value: Number(tasks["To Do"] || 0) },
    { name: "In Progress", value: Number(tasks["In Progress"] || 0) },
    { name: "Done", value: Number(tasks["Done"] || 0) },
  ];

  // KPI mini series
  const kpiSpark =
    workforceData?.kpi_spark ||
    headcountTrend.slice(-6).map((x) => ({ name: x.month, v: x.headcount }));

  // Age/Experience Distribution
  const ageDistribution =
    workforceData?.age_distribution ||
    [
      { range: "18-25", count: Math.round((empCounts.total || 80) * 0.15) },
      { range: "26-35", count: Math.round((empCounts.total || 80) * 0.38) },
      { range: "36-45", count: Math.round((empCounts.total || 80) * 0.28) },
      { range: "46-55", count: Math.round((empCounts.total || 80) * 0.14) },
      { range: "56+", count: Math.round((empCounts.total || 80) * 0.05) },
    ];

  return {
    empCounts,
    attendanceToday,
    payrollSummary,
    tasks,
    attendanceTrend,
    payrollTrend,
    headcountTrend,
    gender,
    dept,
    locations,
    leaveBalance,
    leaveUsage,
    satisfaction,
    retention,
    attritionTrend,
    hiringFunnel,
    hiringSources,
    overtimeTrend,
    payrollSplit,
    performanceScatter,
    orgFlow,
    taskDonut,
    kpiSpark,
    ageDistribution,
  };
}

/** =========================
 *  Page
 *  ========================= */
export default function AdminHRDashboard() {
  const user = useSelector((s) => s.user);

  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [clients, setClients] = useState([]);

  const [dashboardData, setDashboardData] = useState(null);
  const [workforceData, setWorkforceData] = useState(null);

  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    client_id: "",
    start_date: "",
    end_date: "",
    period: "this_month",
  });

  useEffect(() => {
    fetchCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedCompany) {
      fetchClients(selectedCompany.id);
      applyPreset("this_month");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompany]);

  useEffect(() => {
    if (selectedCompany) {
      fetchAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, selectedCompany]);

  const fetchCompanies = async () => {
    try {
      setLoadingCompanies(true);
      const res = await Api.get("/api/v1/master/companies?page=1&limit=20");
      if (res?.data?.success) {
        const list = res.data.data || [];
        setCompanies(list);
        if (list.length && !selectedCompany) setSelectedCompany(list[0]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingCompanies(false);
    }
  };

  const fetchClients = async (companyId) => {
    try {
      const res = await Api.get(`/api/v1/clients?company_id=${companyId}`);
      if (res?.data?.success) setClients(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAll = async () => {
    if (!selectedCompany) return;
    try {
      setLoading(true);

      let q1 = `/api/v1/dashboard/hr/summary?company_id=${selectedCompany.id}`;
      let q2 = `/api/v1/dashboard/hr/analytics/workforce?company_id=${selectedCompany.id}`;
      if (filters.client_id) {
        q1 += `&client_id=${filters.client_id}`;
        q2 += `&client_id=${filters.client_id}`;
      }
      if (filters.start_date && filters.end_date) {
        q2 += `&start_date=${filters.start_date}&end_date=${filters.end_date}`;
      }

      const [r1, r2] = await Promise.all([Api.get(q1), Api.get(q2)]);
      if (r1?.data?.success) setDashboardData(r1.data.data);
      if (r2?.data?.success) setWorkforceData(r2.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (preset) => {
    const end = new Date();
    let start = new Date();
    switch (preset) {
      case "this_week":
        start.setDate(end.getDate() - end.getDay());
        break;
      case "this_month":
        start = new Date(end.getFullYear(), end.getMonth(), 1);
        break;
      case "last_3_months":
        start.setMonth(end.getMonth() - 3);
        break;
      default:
        start = new Date(end.getFullYear(), end.getMonth(), 1);
    }
    setFilters((p) => ({
      ...p,
      period: preset,
      start_date: start.toISOString().split("T")[0],
      end_date: end.toISOString().split("T")[0],
    }));
  };

  const onCompanyChange = (id) => {
    const c = companies.find((x) => x.id === parseInt(id));
    if (c) setSelectedCompany(c);
  };

  const normalized = useMemo(() => normalizeData(dashboardData, workforceData), [dashboardData, workforceData]);

  const heroStats = useMemo(() => {
    const emp = normalized.empCounts;
    const att = normalized.attendanceToday;
    const pay = normalized.payrollSummary;

    return [
      {
        title: "Total Workforce",
        value: emp.total || 0,
        icon: <FiUsers />,
        pill: "+ trend",
        accent: THEME.indigo,
        sub: `${emp.active || 0} active`,
      },
      {
        title: "Present Today",
        value: att.present || 0,
        icon: <FiCheckCircle />,
        pill: `${safePct(att.present, emp.active || emp.total || 1)}%`,
        accent: THEME.emerald,
        sub: `${att.late || 0} late`,
      },
      {
        title: "Payroll (Total)",
        value: fmtINR(pay.total_payout || 0),
        icon: <FiDollarSign />,
        pill: "processed",
        accent: THEME.amber,
        sub: `${pay.processed || 0} runs`,
      },
      {
        title: "Engagement",
        value: "High",
        icon: <FiSmile />,
        pill: "pulse",
        accent: THEME.pink,
        sub: "Satisfaction radar",
      },
    ];
  }, [normalized]);

  if (loadingCompanies) {
    return (
      <div className="flex h-screen items-center justify-center font-extrabold" style={{ background: THEME.bg, color: THEME.indigo }}>
        Loading Liquid Workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden pb-20" style={{ background: THEME.bg, color: THEME.text }}>
      {/* Aurora background */}
      <div className="pointer-events-none fixed inset-0">
        <div
          className="absolute -top-[15%] -left-[15%] h-[55vw] w-[55vw] rounded-full blur-[130px]"
          style={{ background: THEME.glow1 }}
        />
        <div
          className="absolute -bottom-[18%] -right-[18%] h-[55vw] w-[55vw] rounded-full blur-[130px]"
          style={{ background: THEME.glow2 }}
        />
        <div
          className="absolute top-[35%] left-[55%] h-[35vw] w-[35vw] rounded-full blur-[130px]"
          style={{ background: THEME.glow3 }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1920px] space-y-7 px-4 py-6 sm:px-8 sm:py-8">
        {/* Header */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
                HR <span className="bg-gradient-to-r from-indigo-500 to-violet-600 bg-clip-text text-transparent">Command Center</span>
              </h1>
              <Chip>liquid glass</Chip>
            </div>
            <p className="mt-2 text-[14px] sm:text-[16px] font-semibold" style={{ color: THEME.muted }}>
              Overview for <span style={{ color: THEME.indigo }}>{selectedCompany?.name}</span>
              {filters.client_id ? <span className="ml-2">• Client filtered</span> : null}
            </p>
          </div>

          {/* Controls */}
          <div
            className="flex flex-wrap items-center gap-3 rounded-[22px] border p-2"
            style={{ background: THEME.glassStrong, borderColor: THEME.border, backdropFilter: "blur(16px)" }}
          >
            <select
              value={selectedCompany?.id}
              onChange={(e) => onCompanyChange(e.target.value)}
              className="cursor-pointer bg-transparent px-3 py-2 text-sm font-extrabold outline-none"
              style={{ color: THEME.text }}
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="h-6 w-px" style={{ background: "rgba(100,116,139,0.35)" }} />

            <select
              value={filters.client_id}
              onChange={(e) => setFilters((p) => ({ ...p, client_id: e.target.value }))}
              className="cursor-pointer bg-transparent px-3 py-2 text-sm font-bold outline-none"
              style={{ color: THEME.text }}
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name || `Client ${c.id}`}
                </option>
              ))}
            </select>

            <div className="h-6 w-px" style={{ background: "rgba(100,116,139,0.35)" }} />

            {["this_week", "this_month", "last_3_months"].map((p) => {
              const active = filters.period === p;
              return (
                <button
                  key={p}
                  onClick={() => applyPreset(p)}
                  className="rounded-xl px-4 py-2 text-[11px] font-black uppercase tracking-wider transition-all active:scale-95"
                  style={{
                    background: active ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.30)",
                    border: `1px solid ${THEME.border}`,
                    color: active ? THEME.indigo : THEME.muted,
                    boxShadow: active ? "0 10px 25px rgba(99,102,241,0.12)" : "none",
                  }}
                >
                  {p.replaceAll("_", " ")}
                </button>
              );
            })}

            <IconButton title="Export dashboard">
              <FiDownload />
            </IconButton>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="grid h-[420px] place-items-center">
            <div className="h-16 w-16 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          </div>
        ) : (
          <>
            {/* ======================
              HERO BENTO (12-col)
            ======================= */}
            <div className="grid grid-cols-12 gap-6">
              {/* Hero left: KPI + spark */}
              <GlassCard className="col-span-12 xl:col-span-7">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {heroStats.map((s, idx) => (
                    <div
                      key={idx}
                      className="relative overflow-hidden rounded-[22px] border p-5"
                      style={{
                        background: "rgba(255,255,255,0.46)",
                        borderColor: THEME.border,
                        boxShadow: "0 18px 50px rgba(15,23,42,0.05)",
                      }}
                    >
                      <div
                        className="absolute -right-16 -top-16 h-40 w-40 rounded-full blur-[55px]"
                        style={{ background: `${s.accent}33` }}
                      />
                      <div className="flex items-start justify-between">
                        <div
                          className="grid h-12 w-12 place-items-center rounded-2xl"
                          style={{ background: `${s.accent}1A`, color: s.accent, boxShadow: `inset 0 0 0 1px ${s.accent}22` }}
                        >
                          {s.icon}
                        </div>
                        <span
                          className="rounded-xl px-3 py-1 text-[11px] font-black uppercase tracking-wider"
                          style={{ background: `${s.accent}14`, color: s.accent }}
                        >
                          {s.pill}
                        </span>
                      </div>
                      <div className="mt-4 text-2xl sm:text-3xl font-black tracking-tight">{s.value}</div>
                      <div className="mt-1 text-[12px] font-extrabold uppercase tracking-widest" style={{ color: THEME.muted }}>
                        {s.title}
                      </div>
                      <div className="mt-2 text-[12px] font-semibold" style={{ color: THEME.muted }}>
                        {s.sub}
                      </div>
                    </div>
                  ))}
                </div>

                {/* KPI Sparkline */}
                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FiTrendingUp style={{ color: THEME.indigo }} />
                      <span className="text-sm font-extrabold" style={{ color: THEME.text }}>
                        Headcount Pulse
                      </span>
                    </div>
                    <Chip>spark</Chip>
                  </div>
                  <div className="h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={normalized.kpiSpark}>
                        <defs>
                          <linearGradient id="kpiFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={THEME.indigo} stopOpacity={0.26} />
                            <stop offset="95%" stopColor={THEME.indigo} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                        <Tooltip contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 18px 45px rgba(15,23,42,0.14)" }} />
                        <Area type="monotone" dataKey="v" stroke={THEME.indigo} strokeWidth={3} fill="url(#kpiFill)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </GlassCard>

              {/* Hero right: Org Flow Sankey */}
              <GlassCard
                className="col-span-12 xl:col-span-5"
                title="Workforce Flow"
                icon={<FiLayers />}
                action={<IconButton title="Download flow"><FiDownload /></IconButton>}
              >
                <div className="h-[420px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <Sankey
                      data={normalized.orgFlow}
                      nodePadding={24}
                      nodeWidth={12}
                      linkCurvature={0.5}
                      margin={{ left: 12, right: 12, top: 10, bottom: 10 }}
                    >
                      <Tooltip />
                    </Sankey>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-xs font-semibold" style={{ color: THEME.muted }}>
                  Uses workforce + attendance counts (backend-first, fallback-ready).
                </p>
              </GlassCard>
            </div>

            {/* ======================
              MAIN ANALYTICS BENTO
              (18 charts: 15+ asked)
            ======================= */}
            <div className="grid grid-cols-12 gap-6">
              {/* 1) Attendance & Productivity - Composed */}
              <GlassCard
                className="col-span-12 xl:col-span-8"
                title="Attendance & Productivity"
                icon={<FiClock />}
                action={<IconButton title="Export attendance"><FiDownload /></IconButton>}
              >
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={normalized.attendanceTrend}>
                      <defs>
                        <linearGradient id="presentFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={THEME.indigo} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={THEME.indigo} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 18px 45px rgba(15,23,42,0.14)" }} />
                      <Area type="monotone" dataKey="present" stroke={THEME.indigo} fill="url(#presentFill)" strokeWidth={3} />
                      <Bar dataKey="absent" fill={THEME.pink} radius={[10, 10, 0, 0]} barSize={18} />
                      <Line type="monotone" dataKey="late" stroke={THEME.amber} strokeWidth={3} dot={{ r: 4 }} />
                      <Legend iconType="circle" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 2) Retention Gauge - Radial */}
              <GlassCard className="col-span-12 xl:col-span-4" title="Retention Rate" icon={<FiActivity />}>
                <div className="relative h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart cx="50%" cy="55%" innerRadius="70%" outerRadius="100%" barSize={18} data={normalized.retention} startAngle={180} endAngle={0}>
                      <RadialBar dataKey="uv" cornerRadius={18} fill={THEME.indigo} background />
                      <Tooltip />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 text-center">
                    <div className="text-4xl font-black">{normalized.retention?.[0]?.uv || 0}%</div>
                    <div className="mt-1 text-[11px] font-extrabold uppercase tracking-widest" style={{ color: THEME.muted }}>
                      health score
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* 3) Gender Donut */}
              <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4" title="Gender Mix" icon={<FiUsers />}>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={normalized.gender} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={4}>
                        {normalized.gender.map((_, i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 4) Department Bar */}
              <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4" title="Department Headcount" icon={<FiBriefcase />}>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={normalized.dept}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 11, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 11, fontWeight: 800 }} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[12, 12, 0, 0]} fill={THEME.violet} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 5) Task Donut */}
              <GlassCard className="col-span-12 xl:col-span-4" title="Tasks Health" icon={<FiLayers />}>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={normalized.taskDonut} dataKey="value" nameKey="name" innerRadius={55} outerRadius={92} paddingAngle={4}>
                        {normalized.taskDonut.map((_, i) => (
                          <Cell key={i} fill={PALETTE[(i + 1) % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 6) Payroll Trend Area */}
              <GlassCard className="col-span-12 xl:col-span-8" title="Payroll Trend" icon={<FiDollarSign />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={normalized.payrollTrend}>
                      <defs>
                        <linearGradient id="moneyFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={THEME.emerald} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={THEME.emerald} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip formatter={(v) => fmtINR(v)} />
                      <Area type="monotone" dataKey="amount" stroke={THEME.emerald} strokeWidth={3} fill="url(#moneyFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 7) Payroll Components - Stacked Bar */}
              <GlassCard className="col-span-12 xl:col-span-4" title="Payroll Components" icon={<FiDollarSign />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={normalized.payrollSplit}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip formatter={(v) => fmtINR(v)} />
                      <Legend iconType="circle" />
                      <Bar dataKey="basic" stackId="a" fill={THEME.indigo} radius={[8, 8, 0, 0]} />
                      <Bar dataKey="hra" stackId="a" fill={THEME.violet} />
                      <Bar dataKey="allowances" stackId="a" fill={THEME.blue} />
                      <Bar dataKey="incentives" stackId="a" fill={THEME.amber} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 8) Leave Balance Donut */}
              <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4" title="Leave Balance Mix" icon={<FiCalendar />}>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={normalized.leaveBalance} dataKey="value" nameKey="name" innerRadius={55} outerRadius={92} paddingAngle={4}>
                        {normalized.leaveBalance.map((_, i) => (
                          <Cell key={i} fill={PALETTE[(i + 2) % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 9) Leave Usage - Stacked Area */}
              <GlassCard className="col-span-12 md:col-span-6 xl:col-span-8" title="Leave Usage Trend" icon={<FiCalendar />}>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={normalized.leaveUsage}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip />
                      <Legend iconType="circle" />
                      <Area type="monotone" dataKey="casual" stackId="1" stroke={THEME.indigo} fill={`${THEME.indigo}22`} />
                      <Area type="monotone" dataKey="sick" stackId="1" stroke={THEME.pink} fill={`${THEME.pink}22`} />
                      <Area type="monotone" dataKey="privilege" stackId="1" stroke={THEME.violet} fill={`${THEME.violet}22`} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 10) Hiring Funnel */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Hiring Funnel" icon={<FiFilter />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <FunnelChart>
                      <Tooltip />
                      <Funnel dataKey="value" data={normalized.hiringFunnel} isAnimationActive>
                        <LabelList position="right" fill={THEME.text} stroke="none" dataKey="name" />
                      </Funnel>
                    </FunnelChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 11) Hiring Sources Pie */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Hiring Sources" icon={<FiFilter />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={normalized.hiringSources} dataKey="value" nameKey="name" outerRadius={110} paddingAngle={3}>
                        {normalized.hiringSources.map((_, i) => (
                          <Cell key={i} fill={PALETTE[(i + 3) % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 12) Satisfaction Radar */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Employee Satisfaction Radar" icon={<FiSmile />}>
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={normalized.satisfaction}>
                      <PolarGrid stroke="rgba(148,163,184,0.35)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: THEME.muted, fontSize: 11, fontWeight: 800 }} />
                      <PolarRadiusAxis tick={false} axisLine={false} />
                      <Radar dataKey="score" stroke={THEME.violet} fill={THEME.violet} fillOpacity={0.22} strokeWidth={3} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 13) Attrition Trend Line */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Attrition Trend" icon={<FiTrendingUp />}>
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={normalized.attritionTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="attrition" stroke={THEME.pink} strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 14) Overtime Trend */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Overtime Pulse" icon={<FiClock />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={normalized.overtimeTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="overtimeHrs" stroke={THEME.amber} strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 15) Headcount Trend */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Headcount + Join/Exit" icon={<FiUsers />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={normalized.headcountTrend}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip />
                      <Legend iconType="circle" />
                      <Area type="monotone" dataKey="headcount" stroke={THEME.indigo} fill={`${THEME.indigo}22`} strokeWidth={3} />
                      <Bar dataKey="joins" fill={THEME.emerald} radius={[10, 10, 0, 0]} barSize={16} />
                      <Bar dataKey="exits" fill={THEME.pink} radius={[10, 10, 0, 0]} barSize={16} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 16) Location Treemap */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Location Spread (Treemap)" icon={<FiLayers />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <Treemap data={normalized.locations} dataKey="size" stroke="rgba(255,255,255,0.55)" fill={THEME.indigo}>
                      <Tooltip />
                    </Treemap>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 17) Performance Scatter */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Dept Performance Scatter" icon={<FiTrendingUp />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.35)" />
                      <XAxis type="number" dataKey="attendance" name="Attendance" unit="%" tick={{ fill: THEME.muted, fontWeight: 800 }} />
                      <YAxis type="number" dataKey="productivity" name="Productivity" unit="%" tick={{ fill: THEME.muted, fontWeight: 800 }} />
                      <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                      <Scatter data={normalized.performanceScatter} fill={THEME.violet} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-xs font-semibold" style={{ color: THEME.muted }}>
                  X = attendance %, Y = productivity % (or any backend KPI you map).
                </p>
              </GlassCard>

              {/* 18) Attendance Split Pie (present/absent/late/wfh) */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Today Split" icon={<FiCheckCircle />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: "Present", value: normalized.attendanceToday.present || 0 },
                          { name: "Absent", value: normalized.attendanceToday.absent || 0 },
                          { name: "Late", value: normalized.attendanceToday.late || 0 },
                          { name: "WFH", value: normalized.attendanceToday.wfh || 0 },
                        ]}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={110}
                        paddingAngle={3}
                      >
                        {[0, 1, 2, 3].map((i) => (
                          <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* 19) Age Distribution - Balancing Chart */}
              <GlassCard className="col-span-12 xl:col-span-6" title="Age Distribution" icon={<FiUsers />}>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={normalized.ageDistribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.35)" />
                      <XAxis dataKey="range" axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: THEME.muted, fontSize: 12, fontWeight: 800 }} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[12, 12, 0, 0]} fill={THEME.blue} barSize={45}>
                        {normalized.ageDistribution.map((_, i) => (
                          <Cell key={i} fill={PALETTE[(i + 4) % PALETTE.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-xs font-semibold" style={{ color: THEME.muted }}>
                  Workforce age demographics (backend-first with calculated fallback).
                </p>
              </GlassCard>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
