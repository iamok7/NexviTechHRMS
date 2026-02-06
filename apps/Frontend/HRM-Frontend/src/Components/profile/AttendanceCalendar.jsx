import React, { useState, useEffect } from 'react';
import { FiChevronLeft, FiChevronRight, FiCheckCircle, FiXCircle, FiClock, FiStar, FiCalendar, FiAlertCircle } from 'react-icons/fi';
import Api from '../../Api';

const AttendanceCalendar = ({ employeeId }) => {
    const [cycleRange, setCycleRange] = useState(null);
    const [dayList, setDayList] = useState([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [loading, setLoading] = useState(false);
    const [attendanceData, setAttendanceData] = useState({});
    const [summary, setSummary] = useState({ present: 0, partial: 0, absent: 0, leaves: 0 });

    const monthName = currentDate.toLocaleString('default', { month: 'long' });
    const year = currentDate.getFullYear();

    useEffect(() => {
        if (employeeId) {
            fetchAttendance();
        }
    }, [currentDate, employeeId]);

    const fetchAttendance = async () => {
        setLoading(true);
        try {
            const month = currentDate.getMonth() + 1;
            const year = currentDate.getFullYear();
            const response = await Api.get(`/api/v1/attendance/calendar?employeeId=${employeeId}&year=${year}&month=${month}`);
            if (response.data.success) {
                // Store full list for rendering
                setDayList(response.data.data.days);

                // Set Range Label
                if (response.data.data.from && response.data.data.to) {
                    // Format: "26 Nov - 25 Dec 2025"
                    const f = new Date(response.data.data.from);
                    const t = new Date(response.data.data.to);
                    const fmt = { month: 'short', day: 'numeric' };
                    setCycleRange(`${f.toLocaleDateString('en-US', fmt)} - ${t.toLocaleDateString('en-US', fmt)} ${year}`);
                } else {
                    setCycleRange(null);
                }

                // Transform array to date-keyed object for O(1) lookup (stats etc)
                const map = {};
                response.data.data.days.forEach(day => {
                    map[day.date] = day;
                });
                setAttendanceData(map);

                // Set Summary
                if (response.data.data.totals) {
                    setSummary(response.data.data.totals);
                }
            }
        } catch (error) {
            console.error("Error fetching attendance calendar:", error);
        } finally {
            setLoading(false);
        }
    };

    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const renderDayItem = (dayData) => {
        const dayNum = parseInt(dayData.date.split('-')[2]); // Extract day number
        const status = dayData.status || 'Unknown';

        let statusColor = "bg-slate-50 text-slate-300"; // default/unknown
        let icon = null;

        // Status mapping matching backend
        if (status === 'Present') {
            statusColor = "bg-emerald-50 text-emerald-600 border border-emerald-100/50";
            icon = <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mx-auto mt-1 shadow-sm shadow-emerald-200"></div>;
        } else if (status === 'Absent') {
            statusColor = "bg-rose-50 text-rose-500 border border-rose-100/50";
            icon = <div className="w-1.5 h-1.5 rounded-full bg-rose-500 mx-auto mt-1 shadow-sm shadow-rose-200"></div>;
        } else if (status === 'Partial') {
            statusColor = "bg-amber-50 text-amber-500 border border-amber-100/50";
            icon = <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mx-auto mt-1 shadow-sm shadow-amber-200"></div>;
        } else if (status === 'Holiday') {
            statusColor = "bg-purple-50 text-purple-500 border border-purple-100/50";
            icon = <FiStar className="w-2.5 h-2.5 mx-auto mt-1 fill-purple-500" />;
        } else if (status === 'WeeklyOff') {
            statusColor = "bg-slate-100 text-slate-400 border border-slate-200/50";
            icon = <span className="text-[8px] font-black uppercase mt-1 block">OFF</span>
        } else if (status === 'Leave') {
            statusColor = "bg-blue-50 text-blue-500 border border-blue-100/50";
            icon = <FiClock className="w-2.5 h-2.5 mx-auto mt-1" />;
        }

        return (
            <div key={dayData.date} title={`${dayData.date}: ${status}`} className={`
        aspect-square rounded-xl flex flex-col items-center justify-center cursor-default transition-all duration-300
        ${statusColor} hover:scale-105 hover:shadow-md hover:z-10 relative
      `}>
                <span className="text-xs font-bold">{dayNum}</span>
                {icon}
            </div>
        );
    };

    // Calculate padding for the first day of the list
    // Python weekday: 0=Mon, 6=Sun
    // Grid: S M T W T F S (0 1 2 3 4 5 6)
    // Map: Mon(0)->1, Tue(1)->2, ..., Sat(5)->6, Sun(6)->0
    const firstDay = dayList.length > 0 ? dayList[0] : null;
    const startPadding = firstDay ? (firstDay.weekday + 1) % 7 : 0;

    return (
        <div className="bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[40px] p-8 shadow-xl shadow-indigo-100/10 h-full flex flex-col relative overflow-hidden group hover:shadow-indigo-100/20 transition-all">
            {/* Decorative Blur */}
            <div className="absolute top-0 right-0 w-56 h-56 bg-gradient-to-br from-indigo-100/40 to-violet-100/40 rounded-full blur-3xl -mr-20 -mt-20 opacity-70 pointer-events-none"></div>

            {/* Header */}
            <div className="flex items-center justify-between mb-6 gap-2 relative z-10 flex-wrap">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="p-2 bg-gradient-to-br from-indigo-500 to-violet-600 text-white rounded-lg shadow-md flex-shrink-0">
                        <FiCalendar size={18} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-lg font-black text-slate-800 truncate">Attendance</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">Monthly Overview</p>
                    </div>
                </div>
                <div className="flex items-center gap-0.5 bg-white/70 rounded-xl p-1 border border-white shadow-sm flex-shrink-0">
                    <button onClick={prevMonth} className="p-1.5 hover:bg-indigo-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors">
                        <FiChevronLeft size={16} />
                    </button>
                    <div className="w-32 text-center flex flex-col justify-center px-2">
                        <span className="text-xs font-black text-slate-700 truncate">{monthName} {year}</span>
                        {cycleRange && <span className="text-[9px] font-bold text-indigo-500 leading-none truncate">{cycleRange}</span>}
                    </div>
                    <button onClick={nextMonth} className="p-1.5 hover:bg-indigo-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors">
                        <FiChevronRight size={16} />
                    </button>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-3 mb-4 text-center relative z-10">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <div key={i} className="text-[11px] font-black text-slate-400 uppercase tracking-wider">{d}</div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-3 relative z-10 flex-1 content-start transition-opacity duration-300 min-h-[260px]">
                {loading && (
                    <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-20 flex items-center justify-center rounded-3xl">
                        <div className="w-10 h-10 border-4 border-slate-200 border-t-indigo-500 rounded-full animate-spin"></div>
                    </div>
                )}

                {/* Empty Cells for Start Padding */}
                {Array.from({ length: startPadding }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square"></div>
                ))}

                {/* Render Days from API */}
                {dayList.map(day => renderDayItem(day))}
            </div>

            {/* Stats Footer */}
            <div className="mt-6 pt-6 border-t border-indigo-50 grid grid-cols-4 gap-2 relative z-10 bg-white/20 rounded-2xl p-2">
                <div className="text-center">
                    <div className="text-lg font-black text-emerald-600">{summary.present}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Present</div>
                </div>
                <div className="text-center">
                    <div className="text-lg font-black text-amber-500">{summary.partial}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Late</div>
                </div>
                <div className="text-center">
                    <div className="text-lg font-black text-rose-500">{summary.absent}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Absent</div>
                </div>
                <div className="text-center">
                    <div className="text-lg font-black text-blue-500">{summary.leaves}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Leave</div>
                </div>
            </div>

            {/* Legend (Mini) */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[10px] font-bold text-slate-400">
                <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-200" /> Pres</span>
                <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-200" /> Abs</span>
                <span className="flex items-center gap-1.5"><FiStar className="w-2.5 h-2.5 text-purple-500" /> Hol</span>
                <span className="flex items-center gap-1.5"><FiClock className="w-2.5 h-2.5 text-blue-500" /> Leave</span>
            </div>
        </div>
    );
};

export default AttendanceCalendar;
