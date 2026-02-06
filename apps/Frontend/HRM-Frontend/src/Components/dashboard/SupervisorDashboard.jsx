import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import {
    FiUser,
    FiClock,
    FiCalendar,
    FiUsers,
    FiCheckCircle,
    FiTrendingUp,
    FiPhone,
    FiMapPin,
    FiBriefcase
} from "react-icons/fi";
import Api from "../../Api"; // Adjust path as needed
import { useNavigate } from "react-router-dom";

export default function SupervisorDashboard() {
    const navigate = useNavigate();
    const user = useSelector((state) => state.user);

    const [myStats, setMyStats] = useState(null);
    const [teamMembers, setTeamMembers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            // 1. Fetch My Stats (Self Dashboard)
            const selfRes = await Api.get("/api/v1/self/dashboard");
            if (selfRes.data.success) {
                setMyStats(selfRes.data.data);
            }

            // 2. Fetch My Team (Scope=Team)
            const teamRes = await Api.get("/api/v1/employees?scope=team&limit=100");
            if (teamRes.data.success) {
                setTeamMembers(teamRes.data.data.data || teamRes.data.data || []);
            }
        } catch (error) {
            console.error("Error fetching supervisor data:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#F8FAFC]">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-[#FF6B4A] rounded-full animate-spin"></div>
            </div>
        );
    }

    // Derived Data
    const profile = myStats?.profile || {};
    const todayAttendance = myStats?.today_attendance || {};
    const monthAttendance = myStats?.month_attendance || {};
    const leaveBalances = myStats?.leave_balances || [];

    // Team Stats
    const totalTeam = teamMembers.length;
    // This is an approximation as we don't have real-time status of everyone in specific endpoint yet
    // We can just show the count for now.
    const activeTeam = teamMembers.filter(m => m.status === 'active').length;

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans relative pb-20 selection:bg-orange-100 selection:text-orange-600">

            {/* Ambient Background */}
            <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-indigo-100/30 rounded-full blur-[100px]" />
                <div className="absolute bottom-[10%] right-[-5%] w-[500px] h-[500px] bg-orange-100/20 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 p-6 sm:p-8 space-y-8 max-w-[1600px] mx-auto">

                {/* Header */}
                <div>
                    <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
                        Supervisor <span className="text-[#FF6B4A]">Overview</span>
                    </h1>
                    <p className="text-slate-500 font-medium text-lg">
                        Welcome back, <span className="text-slate-800 font-bold">{profile.name || user?.full_name}</span>
                    </p>
                </div>

                {/* --- SECTION 1: MY STATS & TEAM SUMMARY --- */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                    {/* 1. My Status */}
                    <div className="bg-white rounded-[32px] border border-white/60 p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <FiClock className="text-7xl text-emerald-500" />
                        </div>
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                                <FiClock className="text-xl" />
                            </div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">My Status</span>
                        </div>
                        <h3 className="text-3xl font-black text-slate-800 capitalize">{todayAttendance.status || "Not Marked"}</h3>
                        <p className="text-xs text-slate-500 font-bold mt-1">Check-in: {todayAttendance.check_in_time ? new Date(todayAttendance.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}</p>
                    </div>

                    {/* 2. My Attendance */}
                    <div className="bg-white rounded-[32px] border border-white/60 p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <FiTrendingUp className="text-7xl text-purple-500" />
                        </div>
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500 flex items-center justify-center text-white shadow-lg shadow-purple-200">
                                <FiTrendingUp className="text-xl" />
                            </div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">My Attendance</span>
                        </div>
                        <h3 className="text-3xl font-black text-slate-800">{monthAttendance.present_days || 0} Days</h3>
                        <p className="text-xs text-green-500 font-bold mt-1">Present this month</p>
                    </div>

                    {/* 3. Team Size */}
                    <div className="bg-white rounded-[32px] border border-white/60 p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <FiUsers className="text-7xl text-blue-500" />
                        </div>
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center text-white shadow-lg shadow-blue-200">
                                <FiUsers className="text-xl" />
                            </div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">My Team</span>
                        </div>
                        <h3 className="text-3xl font-black text-slate-800">{totalTeam}</h3>
                        <p className="text-xs text-slate-500 font-bold mt-1">Members in {profile.department || "Dept"}</p>
                    </div>

                    {/* 4. Team Action */}
                    <div className="bg-gradient-to-br from-[#FF6B4A] to-[#FF8A6B] rounded-[32px] p-6 shadow-lg shadow-orange-200 text-white relative overflow-hidden group cursor-pointer hover:-translate-y-1 transition-transform"
                        onClick={() => navigate('/attendance-upload')}
                    >
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <FiCheckCircle className="text-7xl text-white" />
                        </div>
                        <div className="relative z-10 flex flex-col h-full justify-between">
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-white mb-4 backdrop-blur-md">
                                    <FiCheckCircle className="text-xl" />
                                </div>
                                <h3 className="text-2xl font-black mb-1">Fill Attendance</h3>
                                <p className="text-orange-100 text-xs font-bold">Mark for Team</p>
                            </div>
                            <div className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded-lg w-fit backdrop-blur-md mt-4">
                                Proceed &rarr;
                            </div>
                        </div>
                    </div>

                </div>

                {/* --- SECTION 2: CONTENT GRID --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* LEFT: TEAM LIST (2 Cols) */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white/60 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                                    <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><FiBriefcase /></div>
                                    My Team Members
                                </h3>
                                <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold">{teamMembers.length} Members</span>
                            </div>

                            {teamMembers.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {teamMembers.map((member) => (
                                        <div key={member.id} className="p-4 bg-white rounded-2xl border border-slate-100 hover:border-blue-100 hover:shadow-md transition-all flex items-center gap-4 group">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                                {member.first_name?.[0]}{member.last_name?.[0]}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-slate-800 truncate">{member.first_name} {member.last_name}</h4>
                                                <p className="text-xs text-slate-500 truncate">{member.designation_name || "Employee"}</p>
                                            </div>
                                            <div className="text-right">
                                                <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${member.status?.toLowerCase() === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                                                    {member.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-10 text-slate-400 font-bold">
                                    No team members found assigned to your department/client context.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT: PROFILE & LEAVES (1 Col) */}
                    <div className="space-y-6">

                        {/* Profile Summary */}
                        <div className="bg-white/60 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-sm">
                            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <FiUser className="text-slate-400" /> My Profile
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center py-2 border-b border-slate-100/50">
                                    <span className="text-sm font-bold text-slate-500">Code</span>
                                    <span className="font-mono font-bold text-slate-800">{profile.emp_code}</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-slate-100/50">
                                    <span className="text-sm font-bold text-slate-500">Designation</span>
                                    <span className="font-bold text-slate-800 text-right">{profile.designation}</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-slate-100/50">
                                    <span className="text-sm font-bold text-slate-500">Department</span>
                                    <span className="font-bold text-slate-800 text-right">{profile.department}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => navigate('/employees/' + profile.id)}
                                className="w-full mt-6 py-3 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-700 transition-colors"
                            >
                                View Full Profile
                            </button>
                        </div>

                        {/* Leave Balances */}
                        <div className="bg-white/60 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-sm">
                            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <FiCalendar className="text-slate-400" /> Leave Balance
                            </h3>
                            <div className="space-y-3">
                                {leaveBalances.map((lb, idx) => (
                                    <div key={idx} className="flex justify-between items-center p-3 bg-white/50 rounded-xl border border-white/60">
                                        <span className="text-sm font-bold text-slate-600">{lb.leave_type_name}</span>
                                        <span className="font-black text-slate-800">{lb.available}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>

                </div>

            </div>
        </div>
    );
}
