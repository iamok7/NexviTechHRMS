import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  FiUser,
  FiClock,
  FiCalendar,
  FiDollarSign,
  FiCheckCircle,
  FiGift,
  FiTrendingUp,
} from "react-icons/fi";
import Api from "../../Api";
import MissedPunchModal from "../attendance/MissedPunchModal";

export default function EmployeeDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRegularizeModal, setShowRegularizeModal] = useState(false);
  const user = useSelector((state) => state.user);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await Api.get("/api/v1/self/dashboard");

      if (response.data.success) {
        setDashboardData(response.data.data);
      } else {
        setDashboardData(null);
      }
    } catch (error) {
      console.error("Error fetching employee dashboard data:", error);
      setDashboardData(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">
          Loading your dashboard...
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 dark:text-gray-400">
          Unable to load dashboard data.
        </div>
      </div>
    );
  }

  const profile = dashboardData.profile || {};
  const todayAttendance = dashboardData.today_attendance || {};
  const monthAttendance = dashboardData.month_attendance || {};
  const leaveBalances = dashboardData.leave_balances || [];
  const recentLeaves = dashboardData.recent_leave_requests || [];
  const upcomingHolidays = dashboardData.upcoming_holidays || [];
  const faceProfile = dashboardData.face_profile || {};

  // Calculate attendance percentage
  const getAttendancePercentage = () => {
    const totalDays =
      monthAttendance.present_days +
      monthAttendance.absent_days +
      monthAttendance.leave_days +
      monthAttendance.lop_days;
    if (totalDays === 0) return 0;
    return Math.round((monthAttendance.present_days / totalDays) * 100);
  };

  // Get today's attendance status badge
  const getTodayStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "present":
        return "bg-emerald-50 text-emerald-600";
      case "absent":
        return "bg-red-50 text-red-600";
      case "on_leave":
        return "bg-amber-50 text-amber-600";
      case "holiday":
        return "bg-purple-50 text-purple-600";
      default:
        return "bg-slate-50 text-slate-600";
    }
  };

  return (
    <div className="min-h-screen text-slate-800 font-sans relative pb-20">
      {/* Ambient Background */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-100/40 rounded-full blur-[100px]" />
        <div className="absolute top-[20%] right-[-5%] w-[400px] h-[400px] bg-blue-100/40 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[20%] w-[600px] h-[600px] bg-orange-100/30 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 p-6 sm:p-8 space-y-8 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
            Welcome back, <span className="text-[#FF6B4A]">{profile.name || user?.full_name || user?.name || "Employee"}</span>
          </h1>
          <p className="text-slate-500 font-medium text-lg">
            Here's your daily summary and important updates.
          </p>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Employee Code */}
          <div className="relative group overflow-hidden bg-white/60 hover:bg-white/80 backdrop-blur-xl border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
              <div className="text-7xl text-blue-500"><FiUser /></div>
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center text-white shadow-lg shadow-blue-200">
                  <div className="text-xl"><FiUser /></div>
                </div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Employee Code</span>
              </div>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-black text-slate-800 tracking-tight">{profile.emp_code || "N/A"}</h3>
              </div>
            </div>
          </div>

          {/* Today's Status */}
          <div className="relative group overflow-hidden bg-white/60 hover:bg-white/80 backdrop-blur-xl border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
              <div className="text-7xl text-emerald-500"><FiClock /></div>
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                  <div className="text-xl"><FiClock /></div>
                </div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Today's Status</span>
              </div>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-black text-slate-800 tracking-tight capitalize">{todayAttendance.status || "Not Marked"}</h3>
              </div>
              <div className="mt-2">
                <span className={`px-2 py-1 rounded-lg text-xs font-bold ${getTodayStatusBadge(todayAttendance.status)}`}>
                  {todayAttendance.status || "Not Marked"}
                </span>
              </div>
            </div>
          </div>

          {/* Month Attendance */}
          <div className="relative group overflow-hidden bg-white/60 hover:bg-white/80 backdrop-blur-xl border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
              <div className="text-7xl text-purple-500"><FiTrendingUp /></div>
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-500 flex items-center justify-center text-white shadow-lg shadow-purple-200">
                  <div className="text-xl"><FiTrendingUp /></div>
                </div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Attendance</span>
              </div>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-black text-slate-800 tracking-tight">{getAttendancePercentage()}%</h3>
                <span className="text-sm text-slate-500 font-medium">This Month</span>
              </div>
            </div>
          </div>

          {/* Leave Balance */}
          <div className="relative group overflow-hidden bg-white/60 hover:bg-white/80 backdrop-blur-xl border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
              <div className="text-7xl text-amber-500"><FiCalendar /></div>
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-200">
                  <div className="text-xl"><FiCalendar /></div>
                </div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Leave Bal</span>
              </div>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-black text-slate-800 tracking-tight">{leaveBalances.reduce((t, l) => t + l.available, 0).toFixed(1)}</h3>
                <span className="text-sm text-slate-500 font-medium">Days</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Card */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-slate-800">
                <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600"><FiUser className="w-5 h-5" /></div>
                My Profile
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Company</label>
                    <p className="text-lg font-bold text-slate-800">{profile.company_name || "Not assigned"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Date of Joining</label>
                    <p className="text-lg font-bold text-slate-800">{profile.date_of_joining ? new Date(profile.date_of_joining).toLocaleDateString() : "N/A"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Employment Type</label>
                    <p className="text-lg font-bold text-slate-800 capitalize">{profile.employment_type || "N/A"}</p>
                  </div>
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Designation</label>
                    <p className="text-lg font-bold text-slate-800">{profile.designation || "Not assigned"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Department</label>
                    <p className="text-lg font-bold text-slate-800">{profile.department || "Not assigned"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Status</label>
                    <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold ${profile.status === "active" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
                      {profile.status || "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Today's Attendance Details */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-slate-800">
                <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600"><FiClock className="w-5 h-5" /></div>
                Today's Attendance ({todayAttendance.date})
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Check In", value: todayAttendance.check_in_time ? new Date(todayAttendance.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--" },
                  { label: "Check Out", value: todayAttendance.check_out_time ? new Date(todayAttendance.check_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--" },
                  { label: "Status", value: todayAttendance.status || "Not Marked", className: "capitalize" },
                  { label: "Shift", value: todayAttendance.shift || "N/A" }
                ].map((item, i) => (
                  <div key={i} className="text-center p-4 bg-white/50 rounded-2xl border border-white/50">
                    <div className={`text-xl font-bold text-slate-800 ${item.className || ''}`}>{item.value}</div>
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">{item.label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-8 text-center">
                <button className="px-8 py-4 bg-[#FF6B4A] hover:bg-[#FF6B4A]/90 text-white font-bold rounded-2xl transition-all shadow-lg shadow-orange-200 flex items-center justify-center mx-auto transform hover:-translate-y-1">
                  <FiCheckCircle className="w-5 h-5 mr-2" />
                  Mark Attendance
                </button>
              </div>
            </div>

            {/* Leave Balances */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-slate-800">
                <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600"><FiCalendar className="w-5 h-5" /></div>
                Leave Balances
              </h3>
              {leaveBalances.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {leaveBalances.map((leave, index) => (
                    <div key={index} className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl border border-blue-100/50">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-slate-800">{leave.leave_type_name}</h4>
                          <p className="text-xs text-slate-500 font-medium">Code: {leave.leave_type_code}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-black text-blue-600">{leave.available.toFixed(1)}</div>
                          <div className="text-[10px] uppercase font-bold text-blue-400">Days</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-slate-400 font-medium">No leave balance info</div>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Month Summary */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 text-slate-800">
                {monthAttendance.month}/{monthAttendance.year} Summary
              </h3>
              <div className="space-y-4">
                {[
                  { label: "Present Days", value: monthAttendance.present_days || 0, color: "text-emerald-600" },
                  { label: "Absent Days", value: monthAttendance.absent_days || 0, color: "text-red-600" },
                  { label: "Leave Days", value: monthAttendance.leave_days || 0, color: "text-amber-600" },
                  { label: "LOP Days", value: monthAttendance.lop_days || 0, color: "text-slate-600" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-white/40 rounded-xl border border-white/40">
                    <span className="text-sm font-bold text-slate-600">{item.label}</span>
                    <span className={`font-black ${item.color}`}>{item.value}</span>
                  </div>
                ))}
                <div className="pt-4 border-t border-slate-200/50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Total Days</span>
                    <span className="font-black text-slate-800">
                      {(monthAttendance.present_days || 0) + (monthAttendance.absent_days || 0) + (monthAttendance.leave_days || 0) + (monthAttendance.lop_days || 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 text-slate-800">Quick Actions</h3>
              <div className="space-y-3">
                {[
                  { icon: FiCalendar, label: "Apply Leave", color: "blue", onClick: () => window.location.href = "/emp-leave" },
                  { icon: FiDollarSign, label: "View Payslips", color: "emerald", onClick: null },
                  { icon: FiClock, label: "Regularize Attendance", color: "purple", onClick: () => setShowRegularizeModal(true) },
                  { icon: FiUser, label: "Update Profile", color: "amber", onClick: null },
                ].map((action, i) => (
                  <button key={i} onClick={action.onClick} className={`w-full flex items-center p-4 bg-${action.color}-50 hover:bg-${action.color}-100 text-${action.color}-700 rounded-2xl transition-colors font-bold`}>
                    <action.icon className="w-5 h-5 mr-3" />
                    {action.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Leave Requests */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 text-slate-800">Recent Leave Requests</h3>
              {recentLeaves.length > 0 ? (
                <div className="space-y-3">
                  {recentLeaves.slice(0, 3).map((leave, index) => (
                    <div key={index} className="p-4 bg-white/40 rounded-2xl border border-white/40 flex justify-between items-start">
                      <div>
                        <p className="font-bold text-slate-800">{leave.leave_type || "Leave"}</p>
                        <p className="text-xs text-slate-500 font-medium mt-1">{leave.start_date} to {leave.end_date}</p>
                      </div>
                      <span className={`px-2 py-1 rounded-lg text-xs font-bold ${leave.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                          leave.status === "rejected" ? "bg-red-100 text-red-700" :
                            "bg-amber-100 text-amber-700"
                        }`}>
                        {leave.status || "Pending"}
                      </span>
                    </div>
                  ))}
                  {recentLeaves.length > 3 && (
                    <button className="w-full mt-2 text-center text-blue-600 hover:text-blue-700 font-bold text-sm transition-colors">
                      View all ({recentLeaves.length})
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-center py-4 text-slate-400 font-medium">No recent requests</div>
              )}
            </div>

            {/* Face Attendance Status */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 text-slate-800">Face Attendance</h3>
              <div className="text-center">
                <div className={`p-6 rounded-[24px] ${faceProfile.is_enrolled ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"} border-2 border-dashed`}>
                  <div className="text-4xl mb-3">{faceProfile.is_enrolled ? "✓" : "!"}</div>
                  <h4 className="font-bold text-slate-800 text-lg">{faceProfile.is_enrolled ? "Enrolled" : "Not Enrolled"}</h4>
                  <p className="text-sm text-slate-500 font-medium mt-2">
                    {faceProfile.is_enrolled ? `You have ${faceProfile.enrolled_images_count || 0} images registered` : "Please enroll for face attendance"}
                  </p>
                  <button className={`mt-4 px-6 py-2 rounded-xl font-bold transition-transform active:scale-95 ${faceProfile.is_enrolled ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" : "bg-amber-100 text-amber-700 hover:bg-amber-200"
                    }`}>
                    {faceProfile.is_enrolled ? "Update Face" : "Enroll Now"}
                  </button>
                </div>
              </div>
            </div>

            {/* Upcoming Holidays */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-8 rounded-[32px] shadow-sm">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-slate-800">
                <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><FiGift className="w-5 h-5" /></div>
                Upcoming Holidays
              </h3>
              {upcomingHolidays.length > 0 ? (
                <div className="space-y-3">
                  {upcomingHolidays.slice(0, 3).map((holiday, index) => (
                    <div key={index} className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100/50 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-800">{holiday.name || "Holiday"}</p>
                        <p className="text-xs text-slate-500 font-medium mt-1">{holiday.date || "N/A"}</p>
                      </div>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs font-bold">Holiday</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-slate-400 font-medium">No upcoming holidays</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <MissedPunchModal
        isOpen={showRegularizeModal}
        onClose={() => setShowRegularizeModal(false)}
        employeeId={profile.id}
        onSuccess={() => {
          fetchDashboardData();
          alert("Request submitted successfully!");
        }}
      />
    </div>
  );
}
