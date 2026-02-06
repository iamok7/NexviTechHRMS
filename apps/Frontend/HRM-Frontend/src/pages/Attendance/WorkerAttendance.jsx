import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiCalendar,
    FiUsers,
    FiCheckCircle,
    FiXCircle,
    FiSearch,
    FiRefreshCw,
    FiCheck,
    FiX
} from "react-icons/fi";
import Swal from "sweetalert2";
import api from "../../Api";

const THEME = {
    glass: "rgba(255, 255, 255, 0.65)",
    glassStrong: "rgba(255, 255, 255, 0.85)",
    border: "rgba(255, 255, 255, 0.6)",
    primary: "#6366f1", // Indigo 500
    secondary: "#8b5cf6", // Violet 500
    accent: "#f43f5e", // Rose 500
    success: "#10b981", // Emerald 500
    text: "#1e293b", // Slate 800
};

const WorkerAttendance = () => {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [expandedEmpId, setExpandedEmpId] = useState(null);
    const [otData, setOtData] = useState({}); // { "empId": { hours: 2.5 } }

    // Stats
    const [stats, setStats] = useState({ total: 0, marked: 0 });

    useEffect(() => {
        fetchEmployees();
    }, []);

    // Fetch OT data when date changes
    useEffect(() => {
        fetchOtData();
    }, [selectedDate]);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            // Calls our new backend endpoint
            const res = await api.get("/api/v1/attendance/department-employees");
            if (res.data.success) {
                setEmployees(res.data.data);
                setStats(prev => ({ ...prev, total: res.data.data.length }));
            }
        } catch (err) {
            console.error(err);
            Swal.fire({
                icon: "error",
                title: "Error fetching workers",
                text: err.response?.data?.error?.message || "Failed to load department employees",
                confirmButtonColor: THEME.primary
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchOtData = async () => {
        try {
            const res = await api.get(`/api/v1/attendance/overtime-data?date=${selectedDate}`);
            if (res.data.success) {
                setOtData(res.data.data || {});
            }
        } catch (err) {
            console.error("Failed to fetch OT data", err);
        }
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(filteredEmployees.map(e => e.id));
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectOne = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(i => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleMarkBulk = async (status) => {
        if (selectedIds.length === 0) {
            Swal.fire({
                icon: "warning",
                title: "No workers selected",
                text: "Please select at least one worker to mark attendance.",
                confirmButtonColor: THEME.primary
            });
            return;
        }

        // Confirmation
        const result = await Swal.fire({
            title: `Mark ${status}?`,
            text: `You are about to mark ${selectedIds.length} workers as ${status} for ${selectedDate}.`,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: status === "Present" ? THEME.success : THEME.accent,
            confirmButtonText: `Yes, Mark ${status}`,
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        try {
            const payload = {
                employee_ids: selectedIds,
                status: status,
                date: selectedDate
            };

            const res = await api.post("/api/v1/attendance/mark-bulk", payload);

            if (res.data.success) {
                Swal.fire({
                    icon: "success",
                    title: "Attendance Marked!",
                    text: `Successfully marked ${res.data.processed || selectedIds.length} workers as ${status}.`,
                    confirmButtonColor: THEME.success
                });
                setSelectedIds([]); // Clear selection
                // Optional: Maybe fetch updated status if backend provided it
            }
        } catch (err) {
            console.error(err);
            Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: err.response?.data?.error?.message || "Could not mark attendance.",
                confirmButtonColor: THEME.primary
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddOT = async (empId, name) => {
        const { value: hours } = await Swal.fire({
            title: 'Add Overtime',
            text: `Enter OT hours for ${name}`,
            input: 'number',
            inputLabel: 'Hours',
            inputPlaceholder: 'e.g. 2.5',
            showCancelButton: true,
            confirmButtonText: 'Save OT',
            confirmButtonColor: THEME.secondary,
            inputValidator: (value) => {
                if (!value || value <= 0) {
                    return 'Please enter valid hours';
                }
            }
        });

        if (hours) {
            try {
                const res = await api.post("/api/v1/attendance/overtime", {
                    employee_id: empId,
                    date: selectedDate,
                    hours: hours
                });
                if (res.data.success) {
                    Swal.fire({
                        icon: "success",
                        title: "OT Saved",
                        text: `Recorded ${hours} hours OT for ${name}`,
                        timer: 2000,
                        showConfirmButton: false
                    });
                    fetchOtData(); // Refresh OT display
                }
            } catch (err) {
                Swal.fire({
                    icon: "error",
                    title: "Failed",
                    text: err.response?.data?.error?.message || "Error saving OT"
                });
            }
        }
    };

    const handleVerifyFace = async (empId, name) => {
        try {
            const res = await api.get(`/api/v1/attendance/verification?employee_id=${empId}&date=${selectedDate}`);
            if (res.data.success) {
                const data = res.data.data;
                if (!data.has_data) {
                    Swal.fire({
                        icon: "info",
                        title: "No Face Record",
                        text: `No face attendance or selfie found for ${name} on this date.`,
                        confirmButtonColor: THEME.primary
                    });
                } else {
                    Swal.fire({
                        title: `${name}`,
                        text: `Punched at ${data.time} (Score: ${data.score})`,
                        imageUrl: data.photo_url,
                        imageWidth: 400,
                        imageHeight: 400,
                        imageAlt: 'Face Verification',
                        confirmButtonText: 'Verified',
                        confirmButtonColor: THEME.success
                    });
                }
            }
        } catch (err) {
            Swal.fire({
                icon: "error",
                title: "Error",
                text: "Could not fetch verification data"
            });
        }
    };

    // Filter logic
    const filteredEmployees = employees.filter(e => {
        const term = searchTerm.toLowerCase();
        return (
            e.first_name.toLowerCase().includes(term) ||
            (e.last_name || "").toLowerCase().includes(term) ||
            e.code.toLowerCase().includes(term) ||
            (e.designation || "").toLowerCase().includes(term)
        );
    });

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-[#f0f4ff] to-slate-100 p-6 md:p-8 font-sans text-slate-800 relative overflow-hidden">

            {/* Ambient Background */}
            <div className="fixed top-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-200/20 rounded-full blur-[100px] pointer-events-none" />
            <div className="fixed bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-rose-200/20 rounded-full blur-[100px] pointer-events-none" />

            <div className="max-w-7xl mx-auto relative z-10 space-y-8">

                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-4xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 drop-shadow-sm">
                            Worker Attendance
                        </h1>
                        <p className="mt-2 text-slate-500 font-medium text-lg">
                            Manage daily attendance for your department team.
                        </p>
                    </div>

                    {/* Date Picker */}
                    <div className="flex items-center gap-3 bg-white/60 backdrop-blur-xl p-2 rounded-2xl shadow-sm border border-white/50">
                        <div className="p-3 bg-indigo-100/50 rounded-xl text-indigo-600">
                            <FiCalendar size={20} />
                        </div>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-transparent border-none outline-none text-slate-700 font-bold text-lg cursor-pointer"
                        />
                    </div>
                </header>

                {/* Content Card */}
                <div className="bg-white/40 backdrop-blur-2xl rounded-[32px] border border-white/60 shadow-[0_8px_32px_0_rgba(31,38,135,0.05)] overflow-hidden flex flex-col min-h-[600px]">

                    {/* Toolbar */}
                    <div className="p-6 border-b border-indigo-100/50 flex flex-col md:flex-row items-center justify-between gap-4">

                        {/* Search */}
                        <div className="relative w-full md:w-96 group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <FiSearch className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                            </div>
                            <input
                                type="text"
                                placeholder="Search workers..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white/50 border border-white/60 rounded-xl text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white/80 transition-all font-medium"
                            />
                        </div>

                        {/* Quick Stats */}
                        <div className="flex items-center gap-4 text-sm font-bold text-slate-500">
                            <span className="flex items-center gap-2 px-4 py-2 bg-indigo-50/50 rounded-lg text-indigo-600">
                                <FiUsers /> {filteredEmployees.length} Workers
                            </span>
                            <span className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${selectedIds.length > 0 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-100 text-slate-400'}`}>
                                <FiCheckCircle /> {selectedIds.length} Selected
                            </span>
                        </div>
                    </div>

                    {/* Table Area */}
                    <div className="flex-1 overflow-auto custom-scrollbar p-2">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center h-96 gap-4 text-slate-400">
                                <FiRefreshCw className="animate-spin text-4xl text-indigo-400" />
                                <p className="font-medium animate-pulse">Loading department roster...</p>
                            </div>
                        ) : (
                            <table className="w-full text-left border-collapse">
                                <thead className="sticky top-0 z-10">
                                    <tr>
                                        <th className="p-4 bg-indigo-50/80 backdrop-blur-md first:rounded-l-xl last:rounded-r-xl w-16 text-center">
                                            <input
                                                type="checkbox"
                                                onChange={handleSelectAll}
                                                checked={filteredEmployees.length > 0 && selectedIds.length === filteredEmployees.length}
                                                className="w-5 h-5 rounded-md border-2 border-indigo-300 text-indigo-600 focus:ring-indigo-500/30 cursor-pointer"
                                            />
                                        </th>
                                        <th className="p-4 bg-indigo-50/80 backdrop-blur-md text-xs font-black text-indigo-400 uppercase tracking-wider">Employee</th>
                                        <th className="p-4 bg-indigo-50/80 backdrop-blur-md text-xs font-black text-indigo-400 uppercase tracking-wider">ID Code</th>
                                        <th className="p-4 bg-indigo-50/80 backdrop-blur-md text-xs font-black text-indigo-400 uppercase tracking-wider">Designation</th>
                                        <th className="p-4 bg-indigo-50/80 backdrop-blur-md text-xs font-black text-indigo-400 uppercase tracking-wider text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-indigo-50">
                                    <AnimatePresence>
                                        {filteredEmployees.map((emp) => (
                                            <React.Fragment key={emp.id}>
                                                <motion.tr
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0 }}
                                                    onClick={() => setExpandedEmpId(expandedEmpId === emp.id ? null : emp.id)}
                                                    className={`
                                                        group cursor-pointer transition-all duration-200 border-b border-indigo-50/50 relative
                                                        ${expandedEmpId === emp.id ? 'bg-indigo-50/80 shadow-inner' : 'hover:bg-indigo-50/30'}
                                                    `}
                                                >
                                                    <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedIds.includes(emp.id)}
                                                            onChange={() => handleSelectOne(emp.id)}
                                                            className="w-5 h-5 rounded-md border-2 border-indigo-200 text-indigo-600 focus:ring-0 cursor-pointer"
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-100 to-white border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold shadow-sm">
                                                                {emp.first_name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <div className="font-bold text-slate-700 group-hover:text-indigo-700 transition-colors">
                                                                    {emp.first_name} {emp.last_name}
                                                                </div>
                                                                <div className="text-xs text-slate-400 font-medium">
                                                                    {emp.department || "No Dept"}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-4">
                                                        <span className="px-2 py-1 bg-slate-100 rounded-md text-slate-500 text-xs font-bold font-mono border border-slate-200">
                                                            {emp.code}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-sm font-semibold text-slate-600">
                                                        {emp.designation || "-"}
                                                    </td>
                                                    <td className="p-4 text-right">
                                                        {/* Display OT hours if available */}
                                                        {otData[String(emp.id)]?.hours ? (
                                                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-100 text-violet-600 border border-violet-200">
                                                                OT: {otData[String(emp.id)].hours}h
                                                            </span>
                                                        ) : (
                                                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-400 border border-slate-200">
                                                                --
                                                            </span>
                                                        )}
                                                    </td>
                                                </motion.tr>

                                                {/* Expanded Row */}
                                                <AnimatePresence>
                                                    {expandedEmpId === emp.id && (
                                                        <motion.tr
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: "auto" }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            className="bg-indigo-50/40"
                                                        >
                                                            <td colSpan="5" className="p-0">
                                                                <div className="p-4 pl-20 flex flex-wrap items-center gap-4">

                                                                    <button
                                                                        onClick={() => handleAddOT(emp.id, `${emp.first_name} ${emp.last_name}`)}
                                                                        className="flex items-center gap-2 px-4 py-2 bg-white border border-indigo-100 text-indigo-600 rounded-xl shadow-sm hover:bg-indigo-50 hover:shadow-md transition-all font-bold text-sm group/btn"
                                                                    >
                                                                        <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-lg group-hover/btn:bg-indigo-600 group-hover/btn:text-white transition-colors">
                                                                            <FiRefreshCw size={14} className="group-hover/btn:animate-spin-slow" /> {/* Using refresh as makeshift time icon or generic */}
                                                                        </div>
                                                                        Add OT Hrs
                                                                    </button>

                                                                    <button
                                                                        onClick={() => handleVerifyFace(emp.id, `${emp.first_name} ${emp.last_name}`)}
                                                                        className="flex items-center gap-2 px-4 py-2 bg-white border border-rose-100 text-rose-600 rounded-xl shadow-sm hover:bg-rose-50 hover:shadow-md transition-all font-bold text-sm group/btn"
                                                                    >
                                                                        <div className="p-1.5 bg-rose-100 text-rose-600 rounded-lg group-hover/btn:bg-rose-500 group-hover/btn:text-white transition-colors">
                                                                            <FiCheckCircle size={14} />
                                                                        </div>
                                                                        Verify Face Attendance
                                                                    </button>

                                                                </div>
                                                            </td>
                                                        </motion.tr>
                                                    )}
                                                </AnimatePresence>
                                            </React.Fragment>
                                        ))}
                                    </AnimatePresence>

                                    {filteredEmployees.length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="p-12 text-center text-slate-400 font-medium">
                                                No employees found in your department.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Floating Action Bar */}
                    <AnimatePresence>
                        {selectedIds.length > 0 && (
                            <motion.div
                                initial={{ y: 100, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                exit={{ y: 100, opacity: 0 }}
                                className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 p-2 pr-6 bg-slate-900/90 backdrop-blur-xl text-white rounded-2xl shadow-2xl border border-white/10 z-20"
                            >
                                <div className="px-4 py-2 border-r border-white/10 font-bold text-indigo-300">
                                    {selectedIds.length} Selected
                                </div>

                                <button
                                    onClick={(e) => { e.stopPropagation(); handleMarkBulk("Present"); }}
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl font-bold transition-all hover:scale-105 active:scale-95 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:pointer-events-none"
                                >
                                    {isSubmitting ? <FiRefreshCw className="animate-spin" /> : <FiCheck size={18} />}
                                    Mark Present
                                </button>

                                <button
                                    onClick={(e) => { e.stopPropagation(); handleMarkBulk("Absent"); }}
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-rose-500 hover:bg-rose-400 text-white rounded-xl font-bold transition-all hover:scale-105 active:scale-95 shadow-lg shadow-rose-500/20 disabled:opacity-50 disabled:pointer-events-none"
                                >
                                    {isSubmitting ? <FiRefreshCw className="animate-spin" /> : <FiX size={18} />}
                                    Mark Absent
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                </div>
            </div>
        </div>
    );
};

export default WorkerAttendance;
