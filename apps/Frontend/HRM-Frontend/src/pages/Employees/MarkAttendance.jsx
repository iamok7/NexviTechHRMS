// src/pages/Employees/MarkAttendance.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FiCamera,
    FiAlertCircle,
    FiCheck,
    FiArrowLeft,
    FiUser,
    FiCheckCircle,
    FiShield,
    FiSmartphone,
    FiActivity,
    FiLock,
    FiUnlock
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Api from "../../Api";
import FaceAttendance from "../../Components/FaceAttendance";

const MarkAttendance = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [faceStatus, setFaceStatus] = useState(null);
    const [error, setError] = useState("");
    const [showCamera, setShowCamera] = useState(false);

    useEffect(() => {
        checkFaceStatus();
    }, []);

    const checkFaceStatus = async () => {
        setLoading(true);
        try {
            const response = await Api.get("/api/v1/attendance/self-punches/face/status");
            if (response.data.success) {
                setFaceStatus(response.data.data);
            } else {
                setError("Failed to check face attendance status");
            }
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error?.message || "Failed to load status");
        } finally {
            setLoading(false);
        }
    };

    const handleSuccess = (result) => {
        setTimeout(() => {
            setShowCamera(false);
            // Optional: navigate('/dashboard') here
        }, 2000);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-[#FF6B4A] rounded-full animate-spin" />
                <p className="text-slate-500 font-medium animate-pulse">Verifying biometric status...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 font-sans relative overflow-hidden">

            {/* Ambient Background */}
            <div className="fixed top-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-200/30 rounded-full blur-[120px] pointer-events-none" />
            <div className="fixed bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#FF6B4A]/10 rounded-full blur-[100px] pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-xl w-full relative z-10"
            >
                {/* Navigation / Header */}
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-3 bg-white/80 hover:bg-white border border-white/60 rounded-2xl text-slate-400 hover:text-slate-700 transition-all shadow-sm backdrop-blur-md"
                    >
                        <FiArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Mark Attendance</h1>
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                            <FiLock size={12} /> Secure Biometric Gateway
                        </div>
                    </div>
                </div>

                {/* Error Banner */}
                <AnimatePresence>
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mb-6 overflow-hidden"
                        >
                            <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600">
                                <FiAlertCircle className="shrink-0" size={20} />
                                <span className="font-bold">{error}</span>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main Card */}
                <div className="bg-white/70 backdrop-blur-2xl border border-white/60 rounded-[40px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] overflow-hidden relative">

                    <AnimatePresence mode="wait">
                        {!showCamera ? (
                            <motion.div
                                key="status-view"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="p-8"
                            >
                                <div className="text-center mb-8">
                                    <div className="w-24 h-24 mx-auto bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-[32px] shadow-xl shadow-indigo-500/20 flex items-center justify-center mb-6 relative group">
                                        <div className="absolute inset-0 bg-white/20 rounded-[32px] opacity-0 group-hover:opacity-100 transition-opacity" />
                                        <FiSmartphone className="text-white w-10 h-10" />
                                        <div className="absolute -bottom-2 -right-2 bg-white p-1.5 rounded-xl shadow-sm">
                                            {faceStatus?.can_mark_face_attendance ? (
                                                <FiCheckCircle className="text-emerald-500 w-5 h-5" />
                                            ) : (
                                                <FiLock className="text-slate-400 w-5 h-5" />
                                            )}
                                        </div>
                                    </div>
                                    <h2 className="text-xl font-black text-slate-800">Ready to Clock In?</h2>
                                    <p className="text-slate-500 font-medium max-w-xs mx-auto mt-2">
                                        Ensure you are in a well-lit area before launching the camera.
                                    </p>
                                </div>

                                {/* Status Grid */}
                                <div className="grid grid-cols-2 gap-4 mb-8">
                                    {/* System Status */}
                                    <div className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center gap-2 transition-all ${faceStatus?.face_attendance_enabled
                                            ? "bg-emerald-50/50 border-emerald-100"
                                            : "bg-slate-50 border-slate-100"
                                        }`}>
                                        <div className={`p-2 rounded-full ${faceStatus?.face_attendance_enabled ? "bg-emerald-100 text-emerald-600" : "bg-slate-200 text-slate-400"
                                            }`}>
                                            <FiActivity size={18} />
                                        </div>
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider">System</span>
                                            <span className={`font-bold text-sm ${faceStatus?.face_attendance_enabled ? "text-emerald-700" : "text-slate-500"}`}>
                                                {faceStatus?.face_attendance_enabled ? "Active" : "Disabled"}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Profile Status */}
                                    <div className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center gap-2 transition-all ${faceStatus?.has_face_profile
                                            ? "bg-blue-50/50 border-blue-100"
                                            : "bg-amber-50/50 border-amber-100"
                                        }`}>
                                        <div className={`p-2 rounded-full ${faceStatus?.has_face_profile ? "bg-blue-100 text-blue-600" : "bg-amber-100 text-amber-600"
                                            }`}>
                                            <FiUser size={18} />
                                        </div>
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider">Profile</span>
                                            <span className={`font-bold text-sm ${faceStatus?.has_face_profile ? "text-blue-700" : "text-amber-600"}`}>
                                                {faceStatus?.has_face_profile ? "Enrolled" : "Missing"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Button */}
                                {faceStatus?.can_mark_face_attendance ? (
                                    <motion.button
                                        whileHover={{ scale: 1.02, boxShadow: "0 20px 40px -10px rgba(99, 102, 241, 0.4)" }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => setShowCamera(true)}
                                        className="w-full py-4 bg-[#1D90D9] text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-200 flex items-center justify-center gap-3 relative overflow-hidden group"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                                        <FiCamera className="text-white/90" size={24} />
                                        <span>Launch Camera</span>
                                    </motion.button>
                                ) : (
                                    <div className="p-4 bg-slate-100 text-slate-500 rounded-2xl text-center text-sm font-bold border border-slate-200 flex items-center justify-center gap-2">
                                        <FiLock /> Attendance Locked
                                    </div>
                                )}
                            </motion.div>
                        ) : (
                            <motion.div
                                key="camera-view"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="relative bg-black h-[600px] flex flex-col"
                            >
                                {/* Camera Header Overlay */}
                                <div className="absolute top-0 left-0 right-0 p-6 z-10 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent">
                                    <div>
                                        <h3 className="text-white font-bold text-lg">Verifying Identity...</h3>
                                        <p className="text-white/70 text-sm">Keep your face within the frame</p>
                                    </div>
                                    <button
                                        onClick={() => setShowCamera(false)}
                                        className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors"
                                    >
                                        <FiLock size={20} />
                                    </button>
                                </div>

                                {/* Component Container */}
                                <div className="flex-1 w-full h-full">
                                    <FaceAttendance
                                        onSuccess={handleSuccess}
                                        onCancel={() => setShowCamera(false)}
                                    />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer Security Note */}
                <div className="text-center mt-6 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <FiShield className="text-emerald-500" /> End-to-End Encrypted Verification
                </div>
            </motion.div>
        </div>
    );
};

export default MarkAttendance;