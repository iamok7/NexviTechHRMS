// src/pages/Attendance/EmployeeAttendanceDetail.jsx
import React, { useState, useEffect } from "react";
import {
    FiCalendar, FiChevronLeft, FiActivity, FiClock, FiMapPin,
    FiX, FiCheckCircle, FiAlertTriangle, FiCamera, FiChevronRight,
    FiUser, FiSmartphone, FiMonitor, FiInfo, FiTrendingUp, FiZap,
    FiSun, FiMoon, FiAward, FiBriefcase
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';
import Api from "../../Api";

// --- Helper Components ---

const StatusBadge = ({ status }) => {
    const styles = {
        Present: "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-200",
        Absent: "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-lg shadow-rose-200",
        WeeklyOff: "bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-200",
        Holiday: "bg-gradient-to-r from-purple-500 to-violet-500 text-white shadow-lg shadow-purple-200",
        Leave: "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-200",
        Partial: "bg-gradient-to-r from-orange-400 to-amber-500 text-white shadow-lg shadow-orange-200",
    };
    const defaultStyle = "bg-slate-200 text-slate-600";

    return (
        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${styles[status] || defaultStyle}`}>
            {status}
        </span>
    );
};

// Animated Counter Component
const AnimatedNumber = ({ value, suffix = "", className = "" }) => {
    return (
        <motion.span
            key={value}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={className}
        >
            {value}{suffix}
        </motion.span>
    );
};

export default function EmployeeAttendanceDetail({ employee, onBack }) {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [calendarDays, setCalendarDays] = useState([]);
    const [punches, setPunches] = useState([]);
    const [stats, setStats] = useState({ present: 0, absent: 0, weeklyOff: 0, holiday: 0, leave: 0, otHours: 0 });
    const [periodRange, setPeriodRange] = useState({ start: null, end: null }); // NEW: Store pay cycle dates
    const [loading, setLoading] = useState(false);
    const [selectedPunch, setSelectedPunch] = useState(null);

    useEffect(() => {
        fetchCalendarData();
        fetchRollup();
    }, [currentMonth, employee]);

    const fetchRollup = async () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth() + 1;

        try {
            const res = await Api.get(`/api/v1/attendance/monthly-rollups/by-employee?employee_id=${employee.id}&year=${year}&month=${month}`);
            if (res.data.success) {
                // Backend now includes punch OT in overtime_minutes, so we just use that directly
                const mins = res.data.data.overtime_minutes || 0;
                setStats(prev => ({ ...prev, otHours: Math.round(mins / 60 * 10) / 10 }));

                // Set Period Dates
                if (res.data.data.period_start && res.data.data.period_end) {
                    setPeriodRange({
                        start: res.data.data.period_start,
                        end: res.data.data.period_end
                    });
                } else {
                    // Reset if not provided
                    setPeriodRange({ start: null, end: null });
                }
            }
        } catch (err) {
            // Rollup might be missing
        }
    };

    const fetchCalendarData = async () => {
        setLoading(true);
        try {
            const year = currentMonth.getFullYear();
            const month = currentMonth.getMonth() + 1;

            const res = await Api.get(`/api/v1/attendance/calendar`, {
                params: { employee_id: employee.id, year, month, include_punches: 1 }
            });

            if (res.data.success) {
                const days = res.data.data.days || [];
                setCalendarDays(days);

                // Extract punches and sort descending
                const allPunches = [];
                days.forEach(d => {
                    if (d.punches && Array.isArray(d.punches)) allPunches.push(...d.punches);
                });
                setPunches(allPunches.sort((a, b) => new Date(b.ts) - new Date(a.ts)));

                // Use all days returned by API (Pay Cycle) for stats
                const targetMonthDays = days;

                const totals = res.data.data.totals || {};

                // Use functional update to preserve otHours set by fetchRollup
                setStats(prev => ({
                    ...prev,
                    present: totals.present || targetMonthDays.filter(d => d.status === 'Present').length,
                    absent: totals.absent || targetMonthDays.filter(d => d.status === 'Absent').length,
                    weeklyOff: totals.weekly_off || targetMonthDays.filter(d => d.status === 'WeeklyOff').length,
                    holiday: totals.holiday || targetMonthDays.filter(d => d.status === 'Holiday').length,
                    leave: targetMonthDays.filter(d => d.status === 'Leave').length,
                    // otHours: preserved from prev state (fetchRollup handles it)
                }));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));

    const getDayStatus = (day) => {
        const dateStr = `${currentMonth.getFullYear()}-${(currentMonth.getMonth() + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        const dayData = calendarDays.find(d => d.date === dateStr);
        if (!dayData) return { status: 'unknown', data: null };
        return { status: dayData.status, data: dayData };
    };

    const isToday = (day) => {
        const today = new Date();
        return today.getDate() === day &&
            today.getMonth() === currentMonth.getMonth() &&
            today.getFullYear() === currentMonth.getFullYear();
    };

    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const startOffset = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();

    // Check for Excel Mode
    const hasExcelData = punches.some(p => p.source_meta);

    // Calculate Excel Stats
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);

    const uniqueDailyPunches = punches.filter(p => {
        const d = new Date(p.ts);
        return p.source_meta &&
            p.direction === 'in' &&
            d >= startOfMonth &&
            d <= endOfMonth;
    });

    const excelStats = {
        P: uniqueDailyPunches.filter(p => p.source_meta.status === 'P').length,
        AB: uniqueDailyPunches.filter(p => p.source_meta.status === 'AB').length,
        WO: uniqueDailyPunches.filter(p => p.source_meta.status === 'WO').length,
        TotalOT: uniqueDailyPunches.reduce((sum, p) => sum + (p.source_meta.ot_hours || 0), 0),
        TotalWorkHours: uniqueDailyPunches.reduce((sum, p) => sum + (p.source_meta.total_hours || 0), 0),
        WorkedDays: uniqueDailyPunches.filter(p => p.source_meta.status === 'P').length
    };

    const avgWorkHours = excelStats.WorkedDays > 0
        ? (excelStats.TotalWorkHours / excelStats.WorkedDays).toFixed(1)
        : 0;

    const chartData = [
        { name: 'Present', value: stats.present, color: '#10B981' },
        { name: 'Absent', value: stats.absent, color: '#F43F5E' },
        { name: 'Weekly Off', value: stats.weeklyOff, color: '#F59E0B' }
    ];

    return (
        <div className="animate-fade-in-up min-h-screen font-sans relative">

            {/* Ambient Background Glows */}
            <div className="fixed top-[-10%] left-[-5%] w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[120px] pointer-events-none" />
            <div className="fixed bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-violet-200/30 rounded-full blur-[120px] pointer-events-none" />
            <div className="fixed top-[50%] right-[20%] w-[300px] h-[300px] bg-fuchsia-200/20 rounded-full blur-[100px] pointer-events-none" />

            {/* --- Premium Hero Header Section --- */}
            <div className="relative z-10 mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 rounded-[40px] opacity-95 shadow-2xl shadow-indigo-500/25"></div>
                <div className="absolute inset-0 rounded-[40px]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}></div>
                {/* Decorative Glow Orb */}
                <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute -bottom-10 -left-10 w-60 h-60 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>

                <div className="relative z-10 p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={onBack}
                            className="p-3.5 bg-white/20 backdrop-blur-sm border border-white/30 rounded-2xl text-white hover:bg-white/30 transition-all shadow-lg"
                        >
                            <FiChevronLeft size={24} />
                        </motion.button>

                        <div className="flex items-center gap-5">
                            <div className="w-18 h-18 rounded-[20px] bg-white/25 backdrop-blur-md flex items-center justify-center text-white text-3xl font-black border border-white/30 shadow-2xl shadow-black/10 ring-4 ring-white/10">
                                {employee.first_name?.[0]}{employee.last_name?.[0]}
                            </div>
                            <div>
                                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                                    {employee.name}
                                    <span className="text-xs px-3 py-1.5 rounded-xl bg-white/20 text-white/90 border border-white/30 font-mono font-bold backdrop-blur-sm shadow-inner">
                                        #{employee.code}
                                    </span>
                                </h1>
                                <p className="text-white/70 font-medium text-sm flex items-center gap-2 mt-1.5">
                                    <FiCalendar className="text-amber-300" />
                                    Attendance Dashboard
                                    <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                                    <span className="text-white/50">{employee.designation_name || 'Employee'}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Month Navigation Capsule */}
                    <div className="flex items-center bg-white/15 backdrop-blur-md rounded-2xl border border-white/20 p-1.5 shadow-xl">
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={prevMonth}
                            className="p-2.5 hover:bg-white/20 rounded-xl text-white transition-colors"
                        >
                            <FiChevronLeft />
                        </motion.button>
                        <div className="px-6 font-bold text-white min-w-[160px] text-center flex flex-col items-center justify-center">
                            <span>{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                            {periodRange.start && (
                                <span className="text-[10px] opacity-70 font-mono mt-0.5">
                                    {new Date(periodRange.start).getDate()} {new Date(periodRange.start).toLocaleString('default', { month: 'short' })} - {new Date(periodRange.end).getDate()} {new Date(periodRange.end).toLocaleString('default', { month: 'short' })}
                                </span>
                            )}
                        </div>
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={nextMonth}
                            className="p-2.5 hover:bg-white/20 rounded-xl text-white transition-colors"
                        >
                            <FiChevronRight />
                        </motion.button>
                    </div>
                </div>
            </div>

            {/* --- Premium Bento Grid Layout --- */}
            <div className="relative z-10 grid grid-cols-12 gap-6">

                {/* === LEFT COLUMN: Calendar (Span 8) === */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="col-span-12 lg:col-span-8"
                >
                    <div className="bg-white/70 backdrop-blur-2xl border border-white/70 p-7 rounded-[36px] shadow-xl shadow-indigo-100/30 relative overflow-hidden">
                        {/* Decorative Gradient Orb */}
                        <div className="absolute -top-24 -right-24 w-72 h-72 bg-gradient-to-br from-indigo-200/60 to-purple-200/50 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-gradient-to-br from-emerald-100/40 to-teal-100/40 rounded-full blur-3xl pointer-events-none"></div>

                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-7">
                                <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                                    <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl text-white shadow-lg shadow-indigo-500/25">
                                        <FiCalendar size={18} />
                                    </div>
                                    Attendance Calendar
                                </h2>
                                <div className="flex gap-5 text-xs font-bold text-slate-400">
                                    <span className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg border border-white/70 shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 shadow-sm shadow-emerald-200"></div> Present</span>
                                    <span className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg border border-white/70 shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-rose-400 to-pink-500 shadow-sm shadow-rose-200"></div> Absent</span>
                                    <span className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg border border-white/70 shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 shadow-sm shadow-amber-200"></div> Off</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-7 gap-2 mb-3">
                                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                                    <div key={d} className="text-center text-xs text-slate-400 font-bold uppercase tracking-wider py-2">{d}</div>
                                ))}

                                {Array((calendarDays.length > 0 ? (calendarDays[0].weekday + 1) % 7 : 0)).fill(null).map((_, i) => <div key={`empty-${i}`}></div>)}

                                {calendarDays.map((dayData, idx) => {
                                    // Use API data directly
                                    const d = new Date(dayData.date).getDate();
                                    const status = dayData.status || 'Unknown';
                                    const today = isToday(new Date(dayData.date).getDate()) && new Date(dayData.date).getMonth() === new Date().getMonth(); // Simple approximation or rely on date string comparison

                                    // Check if this specific date is today
                                    const isDateToday = new Date(dayData.date).toDateString() === new Date().toDateString();

                                    let bgClass = "bg-slate-50/80 border-slate-100/50 text-slate-300";
                                    let hoverClass = "";

                                    if (status === 'Present') {
                                        bgClass = "bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200/60 text-emerald-600";
                                        hoverClass = "hover:shadow-lg hover:shadow-emerald-100 hover:scale-[1.02]";
                                    }
                                    if (status === 'Absent') {
                                        bgClass = "bg-gradient-to-br from-rose-50 to-pink-50 border-rose-200/60 text-rose-500";
                                        hoverClass = "hover:shadow-lg hover:shadow-rose-100 hover:scale-[1.02]";
                                    }
                                    if (status === 'WeeklyOff') {
                                        bgClass = "bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200/60 text-amber-500";
                                    }
                                    if (status === 'Holiday') {
                                        bgClass = "bg-gradient-to-br from-purple-50 to-violet-50 border-purple-200/60 text-purple-500";
                                    }
                                    if (status === 'Leave') {
                                        bgClass = "bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200/60 text-blue-500";
                                    }

                                    return (
                                        <motion.div
                                            key={dayData.date}
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: idx * 0.02 }}
                                            className={`aspect-square rounded-2xl flex flex-col items-center justify-center text-sm font-bold transition-all duration-300 border-2 cursor-default relative group ${bgClass} ${hoverClass} ${isDateToday ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}`}
                                        >
                                            <span className={`${isDateToday ? 'text-indigo-600 font-black' : ''}`}>{d}</span>

                                            {/* Status Indicator Bar */}
                                            {status !== 'unknown' && (
                                                <div className={`absolute bottom-1.5 w-6 h-1 rounded-full ${status === 'Present' ? 'bg-gradient-to-r from-emerald-400 to-teal-500' :
                                                    status === 'Absent' ? 'bg-gradient-to-r from-rose-400 to-pink-500' :
                                                        status === 'WeeklyOff' ? 'bg-gradient-to-r from-amber-400 to-orange-500' :
                                                            status === 'Leave' ? 'bg-gradient-to-r from-blue-400 to-cyan-500' : 'bg-slate-300'
                                                    }`} />
                                            )}

                                            {/* OT Badge */}
                                            {(() => {
                                                const data = dayData;
                                                if (data && data.punches && data.punches.length >= 1) {
                                                    const punchWithMeta = data.punches.find(p => p.source_meta);
                                                    if (punchWithMeta && punchWithMeta.source_meta) {
                                                        const ot = punchWithMeta.source_meta.ot_hours;
                                                        if (ot && ot > 0) {
                                                            return (
                                                                <div className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 text-white text-[8px] font-black shadow-lg shadow-purple-200">
                                                                    +{ot}h
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }
                                                    // Fallback for non-Excel
                                                    if (data.punches.length >= 2) {
                                                        const ins = data.punches.filter(p => p.direction === 'in').map(p => new Date(p.ts));
                                                        const outs = data.punches.filter(p => p.direction === 'out').map(p => new Date(p.ts));
                                                        if (ins.length && outs.length) {
                                                            const dur = (new Date(Math.max(...outs)) - new Date(Math.min(...ins))) / 60000;
                                                            if (dur > 540) {
                                                                const ot = Math.round((dur - 540) / 60 * 10) / 10;
                                                                return (
                                                                    <div className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-lg bg-gradient-to-r from-purple-500 to-violet-600 text-white text-[8px] font-black shadow-lg shadow-purple-200">
                                                                        +{ot}h
                                                                    </div>
                                                                );
                                                            }
                                                        }
                                                    }
                                                }
                                                return null;
                                            })()}

                                            {/* Tooltip */}
                                            {dayData && (
                                                <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-xs py-1.5 px-3 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none shadow-xl">
                                                    <div className="font-bold">{status}</div>
                                                    {dayData.punches && dayData.punches.length > 0 && <span className="block font-mono text-[10px] opacity-70">Punches: {dayData.punches.length}</span>}
                                                </div>
                                            )}
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* === Stats Summary Row === */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6">
                        {[
                            { label: "Present", val: stats.present, icon: FiCheckCircle, gradient: "from-emerald-500 to-teal-600", shadow: "shadow-emerald-200" },
                            { label: "Absent", val: stats.absent, icon: FiX, gradient: "from-rose-500 to-pink-600", shadow: "shadow-rose-200" },
                            { label: "Weekly Off", val: stats.weeklyOff, icon: FiSun, gradient: "from-amber-400 to-orange-500", shadow: "shadow-amber-200" },
                            { label: "Leaves", val: stats.leave, icon: FiBriefcase, gradient: "from-blue-500 to-cyan-600", shadow: "shadow-blue-200" },
                            { label: "OT Hours", val: stats.otHours, icon: FiClock, gradient: "from-purple-500 to-violet-600", shadow: "shadow-purple-200", suffix: "h" },
                        ].map((stat, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 + idx * 0.05 }}
                                whileHover={{ scale: 1.04, y: -3 }}
                                className={`relative overflow-hidden bg-gradient-to-br ${stat.gradient} p-5 rounded-[24px] text-white shadow-xl ${stat.shadow} group cursor-default border border-white/10`}
                            >
                                <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500"></div>
                                <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/5 rounded-full blur-xl -ml-4 -mb-4"></div>
                                <div className="relative z-10">
                                    <stat.icon className="text-white/50 text-2xl mb-2 group-hover:scale-110 group-hover:text-white/70 transition-all" />
                                    <div className="text-3xl font-black tracking-tight">
                                        <AnimatedNumber value={stat.val} suffix={stat.suffix || ""} />
                                    </div>
                                    <div className="text-xs font-bold uppercase tracking-wider opacity-80 mt-1">{stat.label}</div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </motion.div>

                {/* === RIGHT COLUMN: Widgets (Span 4) === */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="col-span-12 lg:col-span-4 space-y-6"
                >
                    {/* Shift Info Card */}
                    <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-7 rounded-[32px] shadow-2xl shadow-slate-900/30 relative overflow-hidden border border-white/5">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
                        <div className="absolute bottom-0 left-0 w-36 h-36 bg-gradient-to-br from-amber-500/10 to-orange-500/10 rounded-full blur-2xl -ml-12 -mb-12 pointer-events-none"></div>

                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Assigned Shift</h3>
                                <div className="p-2 bg-white/10 rounded-xl">
                                    <FiClock className="text-amber-400" />
                                </div>
                            </div>
                            <div className="text-2xl font-black mb-2">General Shift</div>
                            <div className="flex items-center gap-3 text-slate-300 font-mono text-sm bg-white/5 px-4 py-2.5 rounded-xl border border-white/10">
                                <FiSun className="text-amber-400" />
                                <span>09:30 AM</span>
                                <span className="text-slate-500">→</span>
                                <FiMoon className="text-indigo-400" />
                                <span>06:30 PM</span>
                            </div>
                            <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-2 text-xs font-medium text-slate-400">
                                <FiMapPin className="text-rose-400" />
                                <span>Unit-2, Fabrication</span>
                            </div>
                        </div>
                    </div>

                    {/* Monthly Snapshot - Donut Chart */}
                    <div className="bg-white/70 backdrop-blur-2xl border border-white/70 p-7 rounded-[32px] shadow-xl shadow-indigo-100/20 relative overflow-hidden">
                        <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-gradient-to-br from-emerald-100/50 to-teal-100/50 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -top-10 -left-10 w-32 h-32 bg-gradient-to-br from-indigo-100/40 to-violet-100/40 rounded-full blur-3xl pointer-events-none"></div>

                        <h2 className="text-lg font-black text-slate-800 mb-5 flex items-center gap-3 relative z-10">
                            <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl text-white shadow-lg shadow-indigo-500/25">
                                <FiActivity size={16} />
                            </div>
                            Monthly Snapshot
                        </h2>

                        <div className="flex items-center gap-6 relative z-10">
                            {/* Donut Chart */}
                            <div className="w-28 h-28 relative flex items-center justify-center">
                                <PieChart width={112} height={112}>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={35}
                                        outerRadius={50}
                                        paddingAngle={4}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                                    <span className="text-2xl font-black text-slate-700">{(stats.present + stats.absent + stats.weeklyOff)}</span>
                                    <span className="text-[8px] font-bold text-slate-400 uppercase">Days</span>
                                </div>
                            </div>

                            {/* Legend */}
                            <div className="flex-1 space-y-2.5">
                                {chartData.map(item => (
                                    <div key={item.name} className="flex items-center justify-between p-2.5 rounded-xl bg-white/50 border border-white/60 hover:bg-white/80 transition-colors">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: item.color }}></div>
                                            <span className="text-xs font-bold text-slate-600">{item.name}</span>
                                        </div>
                                        <span className="text-sm font-black text-slate-800">{item.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Overtime Tracker */}
                    <div className="bg-gradient-to-br from-purple-500 via-violet-600 to-indigo-700 p-7 rounded-[32px] text-white shadow-2xl shadow-purple-300/40 relative overflow-hidden border border-white/10">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -mr-14 -mt-14"></div>
                        <div className="absolute bottom-0 left-0 w-28 h-28 bg-white/5 rounded-full blur-2xl -ml-10 -mb-10"></div>

                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-5">
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-widest opacity-80">Overtime Tracker</h3>
                                    {periodRange.start && <p className="text-[10px] opacity-60">Pay Cycle: {new Date(periodRange.start).getDate()} {new Date(periodRange.start).toLocaleString('default', { month: 'short' })} - {new Date(periodRange.end).getDate()} {new Date(periodRange.end).toLocaleString('default', { month: 'short' })}</p>}
                                </div>
                                <div className="p-2 bg-white/15 rounded-xl"><FiTrendingUp className="text-white/80" /></div>
                            </div>

                            <div className="text-4xl font-black tracking-tight mb-1">
                                +{stats.otHours}h
                            </div>
                            <div className="text-sm font-medium opacity-70 mb-4">
                                Across {stats.present} working days
                            </div>

                            {/* Progress Bar */}
                            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${Math.min((stats.otHours / 50) * 100, 100)}%` }}
                                    transition={{ duration: 1, ease: "easeOut" }}
                                    className="h-full bg-gradient-to-r from-amber-300 to-orange-400 rounded-full"
                                />
                            </div>
                            <div className="flex justify-between text-[10px] font-bold opacity-60 mt-1">
                                <span>0h</span>
                                <span>50h target</span>
                            </div>
                        </div>
                    </div>

                    {/* Efficiency Card */}
                    <div className="bg-white/80 backdrop-blur-2xl border border-white/60 p-5 rounded-[28px] shadow-lg relative overflow-hidden">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-1">Avg Work Hours</div>
                                <div className="text-3xl font-black text-slate-800 tracking-tight">
                                    {stats.present > 0 ? '9.0' : '0'}
                                </div>
                                <div className="text-xs font-bold text-emerald-500 flex items-center gap-1 mt-1">
                                    <FiCheckCircle /> Consistent
                                </div>
                            </div>
                            <div className="p-4 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl text-white shadow-lg shadow-emerald-200">
                                <FiAward size={24} />
                            </div>
                        </div>
                        {/* Mini Progress */}
                        <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(((hasExcelData ? parseFloat(avgWorkHours) : 9) / 10) * 100, 100)}%` }}
                                transition={{ duration: 0.8, delay: 0.3 }}
                                className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full"
                            />
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* --- Punch Detail Modal --- */}
            <AnimatePresence>
                {selectedPunch && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-md"
                        onClick={() => setSelectedPunch(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className="bg-white rounded-[32px] overflow-hidden max-w-md w-full shadow-2xl relative"
                            onClick={e => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="p-6 bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200 flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-black text-slate-800">Punch Details</h3>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{selectedPunch.device_id || "Unknown Device"}</p>
                                </div>
                                <button onClick={() => setSelectedPunch(null)} className="p-2.5 hover:bg-white rounded-xl transition-colors text-slate-400 hover:text-rose-500 border border-transparent hover:border-slate-200">
                                    <FiX size={20} />
                                </button>
                            </div>

                            <div className="p-6 space-y-6">
                                {/* Main Visual */}
                                <div className="flex gap-4">
                                    <div className="w-1/2 aspect-[3/4] bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 relative">
                                        {selectedPunch.photo_url ? (
                                            <img src={`/${selectedPunch.photo_url}`} className="w-full h-full object-cover" alt="Log" />
                                        ) : (
                                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                                                <FiCamera size={24} />
                                                <span className="text-[10px] font-bold mt-2">No Photo</span>
                                            </div>
                                        )}
                                        {selectedPunch.face_score !== undefined && (
                                            <div className={`absolute bottom-2 right-2 px-2.5 py-1.5 rounded-xl text-[10px] font-bold bg-white/95 backdrop-blur-sm shadow-lg ${selectedPunch.face_score > 0.6 ? 'text-emerald-600' : 'text-amber-600'}`}>
                                                {(selectedPunch.face_score * 100).toFixed(0)}% Match
                                            </div>
                                        )}
                                    </div>

                                    <div className="w-1/2 space-y-3">
                                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                            <div className="text-[10px] font-bold text-slate-400 uppercase">Time</div>
                                            <div className="text-2xl font-black text-slate-800 font-mono">
                                                {new Date(selectedPunch.ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                            <div className="text-xs font-bold text-slate-500 mt-1">
                                                {new Date(selectedPunch.ts).toLocaleDateString()}
                                            </div>
                                        </div>

                                        <div className={`p-4 rounded-2xl border-2 ${selectedPunch.direction === 'in'
                                            ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 text-emerald-700'
                                            : 'bg-gradient-to-br from-rose-50 to-pink-50 border-rose-200 text-rose-700'}`}>
                                            <div className="text-[10px] font-bold uppercase opacity-60">Action</div>
                                            <div className="text-lg font-black uppercase flex items-center gap-2">
                                                {selectedPunch.direction === 'in' ? <FiCheckCircle /> : <FiActivity />}
                                                Punch {selectedPunch.direction}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Location */}
                                <div className="p-4 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl border border-blue-100 flex items-start gap-3">
                                    <div className="p-2 bg-blue-100 rounded-xl">
                                        <FiMapPin className="text-blue-500" />
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">Recorded Location</div>
                                        <div className="text-sm font-bold text-slate-700">
                                            {selectedPunch.lat ? `${selectedPunch.lat}, ${selectedPunch.lon}` : "Location not captured"}
                                        </div>
                                        {selectedPunch.lat && (
                                            <a
                                                href={`https://maps.google.com/?q=${selectedPunch.lat},${selectedPunch.lon}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs text-blue-600 font-bold hover:underline mt-2 inline-flex items-center gap-1"
                                            >
                                                Open in Maps <FiChevronRight size={12} />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div >
    );
}