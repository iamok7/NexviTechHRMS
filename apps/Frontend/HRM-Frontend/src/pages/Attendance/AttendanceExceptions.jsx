// src/pages/Attendance/AttendanceExceptions.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiCheck,
    FiX,
    FiFilter,
    FiUser,
    FiClock,
    FiAlertCircle,
    FiCalendar,
    FiMessageSquare,
    FiActivity
} from "react-icons/fi";
import Swal from "sweetalert2"; // Ensure sweetalert2 is installed
import attendanceService from "../../services/attendanceService";

const AttendanceExceptions = () => {
    const [activeTab, setActiveTab] = useState("pending");
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processLoading, setProcessLoading] = useState(null);

    useEffect(() => {
        fetchRequests();
    }, [activeTab]);

    const fetchRequests = async () => {
        try {
            setLoading(true);
            const response = await attendanceService.getMissedPunchRequests({
                status: activeTab,
                sort: "-created_at",
                size: 100
            });
            setRequests(response.data || []);
        } catch (error) {
            console.error("Error fetching requests:", error);
        } finally {
            setLoading(false);
        }
    };

    // --- Enhanced Interactions using SweetAlert2 ---

    const handleApprove = async (id) => {
        const result = await Swal.fire({
            title: "Approve Request?",
            text: "This will regularize the employee's attendance.",
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#10B981", // Emerald 500
            cancelButtonColor: "#94a3b8",
            confirmButtonText: "Yes, Approve",
            background: "#fff",
            customClass: { popup: "rounded-[24px]" }
        });

        if (!result.isConfirmed) return;

        setProcessLoading(id);
        try {
            await attendanceService.approveMissedPunchRequest(id, "Approved via Dashboard");

            // Success Toast
            const Toast = Swal.mixin({
                toast: true, position: 'top-end', showConfirmButton: false, timer: 3000,
                timerProgressBar: true,
            });
            Toast.fire({ icon: 'success', title: 'Request Approved' });

            setRequests((prev) => prev.filter((r) => r.id !== id));
        } catch (error) {
            Swal.fire("Error", "Failed to approve request", "error");
        } finally {
            setProcessLoading(null);
        }
    };

    const handleReject = async (id) => {
        const { value: reason } = await Swal.fire({
            title: "Reject Request",
            input: "text",
            inputLabel: "Reason for rejection",
            inputPlaceholder: "Enter reason...",
            showCancelButton: true,
            confirmButtonColor: "#F43F5E", // Rose 500
            cancelButtonColor: "#94a3b8",
            confirmButtonText: "Reject",
            background: "#fff",
            customClass: { popup: "rounded-[24px]" },
            inputValidator: (value) => {
                if (!value) return "You need to write a reason!";
            }
        });

        if (!reason) return;

        setProcessLoading(id);
        try {
            await attendanceService.rejectMissedPunchRequest(id, reason);

            // Success Toast
            const Toast = Swal.mixin({
                toast: true, position: 'top-end', showConfirmButton: false, timer: 3000,
                timerProgressBar: true,
            });
            Toast.fire({ icon: 'info', title: 'Request Rejected' });

            setRequests((prev) => prev.filter((r) => r.id !== id));
        } catch (error) {
            Swal.fire("Error", "Failed to reject request", "error");
        } finally {
            setProcessLoading(null);
        }
    };

    // --- Sub-Component: Request Card ---
    const RequestCard = ({ req }) => (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="group relative bg-white/60 backdrop-blur-xl border border-white/70 rounded-[32px] p-6 shadow-lg shadow-indigo-100/30 hover:shadow-xl hover:shadow-indigo-100/40 hover:-translate-y-1 transition-all duration-300"
        >
            {/* Top Accent Gradient */}
            <div className="absolute top-0 left-6 right-6 h-1 bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent rounded-b-full opacity-50"></div>

            <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                    {/* Avatar Placeholder */}
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-100 border border-blue-200 flex items-center justify-center text-[#1D90D9] shadow-inner">
                        <FiUser className="w-6 h-6" />
                    </div>

                    <div>
                        <h4 className="font-bold text-slate-800 text-lg leading-tight">
                            Employee <span className="text-slate-400 font-normal">#{req.employee_id}</span>
                        </h4>
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mt-1">
                            <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 border border-slate-200">
                                {req.department || "Operations"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Date Badge */}
                <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                        <FiCalendar /> Date
                    </div>
                    <div className="text-slate-700 font-bold bg-white/50 px-3 py-1 rounded-lg border border-slate-100">
                        {new Date(req.req_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 gap-3 mb-6">
                {/* Time Slot */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-100 group-hover:bg-white group-hover:border-indigo-200/50 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <FiClock /> Time Correction
                        </span>
                        {req.type && <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-bold uppercase">{req.type}</span>}
                    </div>
                    <div className="flex items-center justify-between font-mono text-sm font-bold text-slate-700">
                        <div className="flex flex-col">
                            <span className="text-[10px] text-slate-400">IN TIME</span>
                            <span>{req.in_time ? req.in_time.slice(0, 5) : "--:--"}</span>
                        </div>
                        <div className="h-[1px] flex-1 bg-slate-300 mx-4 relative top-2"></div>
                        <div className="flex flex-col text-right">
                            <span className="text-[10px] text-slate-400">OUT TIME</span>
                            <span>{req.out_time ? req.out_time.slice(0, 5) : "--:--"}</span>
                        </div>
                    </div>
                </div>

                {/* Reason */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-100 group-hover:bg-white transition-colors">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mb-1">
                        <FiMessageSquare /> Reason
                    </span>
                    <p className="text-sm text-slate-600 font-medium italic line-clamp-2">
                        "{req.note || "No specific reason provided."}"
                    </p>
                </div>
            </div>

            {/* Action Footer */}
            {activeTab === "pending" ? (
                <div className="flex gap-3 mt-auto">
                    <button
                        onClick={() => handleReject(req.id)}
                        disabled={processLoading === req.id}
                        className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-50 text-rose-600 font-bold text-sm border border-rose-100 hover:bg-rose-500 hover:text-white hover:shadow-lg hover:shadow-rose-500/30 transition-all disabled:opacity-50"
                    >
                        <FiX className="text-lg" /> Reject
                    </button>
                    <button
                        onClick={() => handleApprove(req.id)}
                        disabled={processLoading === req.id}
                        className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-50 text-emerald-600 font-bold text-sm border border-emerald-100 hover:bg-emerald-500 hover:text-white hover:shadow-lg hover:shadow-emerald-500/30 transition-all disabled:opacity-50"
                    >
                        {processLoading === req.id ? (
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <>
                                <FiCheck className="text-lg" /> Approve
                            </>
                        )}
                    </button>
                </div>
            ) : (
                <div className={`w-full py-3 rounded-xl font-bold text-sm text-center border ${activeTab === 'approved'
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                    : 'bg-rose-50 text-rose-600 border-rose-100'
                    }`}>
                    {activeTab === 'approved' ? 'Request Approved' : 'Request Rejected'}
                </div>
            )}
        </motion.div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800 relative">
            {/* Ambient Background */}
            <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[100px]" />
                <div className="absolute bottom-[10%] right-[-5%] w-[600px] h-[600px] bg-violet-200/30 rounded-full blur-[120px]" />
            </div>

            <div className="relative z-10 max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-6 animate-fade-in-up">
                    <div className="flex items-center gap-4">
                        <div className="p-4 rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-xl shadow-indigo-500/25 text-white">
                            <FiActivity className="w-8 h-8" />
                        </div>
                        <div>
                            <h1 className="text-3xl md:text-4xl font-black text-slate-800 tracking-tight">
                                Attendance <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-violet-500">Exceptions</span>
                            </h1>
                            <p className="text-slate-500 font-medium mt-1">Review and regularize missed punches.</p>
                        </div>
                    </div>

                    {/* Status Tabs (Glass Capsule) */}
                    <div className="bg-white/70 backdrop-blur-xl border border-white/70 p-1.5 rounded-2xl shadow-sm flex items-center">
                        {["pending", "approved", "rejected"].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`
                                    relative px-6 py-2.5 rounded-xl text-sm font-bold capitalize transition-all duration-300
                                    ${activeTab === tab ? "text-white shadow-lg" : "text-slate-500 hover:text-slate-700 hover:bg-white/50"}
                                `}
                            >
                                {activeTab === tab && (
                                    <motion.div
                                        layoutId="activeTab"
                                        className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-violet-600 rounded-xl"
                                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                    />
                                )}
                                <span className="relative z-10">{tab}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content Area */}
                <AnimatePresence mode="wait">
                    {loading ? (
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="flex flex-col items-center justify-center py-32"
                        >
                            <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
                            <p className="text-slate-400 font-medium animate-pulse">Fetching requests...</p>
                        </motion.div>
                    ) : requests.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                            className="flex flex-col items-center justify-center py-20 bg-white/40 border border-white/60 border-dashed rounded-[32px] text-center"
                        >
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-300 shadow-inner">
                                <FiFilter className="w-8 h-8" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-700">No {activeTab} Requests</h3>
                            <p className="text-slate-500 mt-2 max-w-xs mx-auto">
                                There are currently no attendance regularization requests in this category.
                            </p>
                        </motion.div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <AnimatePresence>
                                {requests.map((req) => (
                                    <RequestCard key={req.id} req={req} />
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default AttendanceExceptions;