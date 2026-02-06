// src/pages/Leave/EmployeeLeave.jsx
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { motion, AnimatePresence } from "framer-motion";
import Api from "../../Api";
import {
  FiCalendar, FiPlusCircle, FiMoreVertical, FiSettings,
  FiCheckCircle, FiXCircle, FiClock, FiUser, FiInfo
} from "react-icons/fi";
import { useSelector } from "react-redux";
import LeaveSettings from "./LeaveSettings";

export default function EmployeeLeave() {
  const user = useSelector((state) => state.user);
  const employeeId = user?.id;
  const userRole = user?.roles?.[0] || "employee";
  const isHRorSupervisor = ["admin", "hr", "supervisor", "manager"].includes(userRole);

  // --- State ---
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [teamRequests, setTeamRequests] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [fromDate, setFromDate] = useState(new Date());
  const [toDate, setToDate] = useState(new Date(new Date().setMonth(new Date().getMonth() + 1)));
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [viewMode, setViewMode] = useState("my"); // "my" or "team"
  const [showSettings, setShowSettings] = useState(false);

  const [form, setForm] = useState({
    leave_type_id: "",
    start_date: "",
    end_date: "",
    reason: "",
    unit: "full",
  });

  // --- API Calls (Logic Preserved) ---
  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await Api.get(
        `/api/v1/leave/requests?employeeId=${employeeId}&from=${fromDate.toISOString().split("T")[0]}&to=${toDate.toISOString().split("T")[0]}`
      );
      setLeaveRequests(res.data?.data || []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const fetchTeamRequests = async () => {
    if (!isHRorSupervisor) return;
    try {
      const res = await Api.get(
        `/api/v1/leave/requests?from=${fromDate.toISOString().split("T")[0]}&to=${toDate.toISOString().split("T")[0]}`
      );
      setTeamRequests(res.data?.data || []);
    } catch (e) { console.error(e); }
  };

  const fetchLeaveTypes = async () => {
    try {
      const res = await Api.get("/api/v1/leave/types");
      setLeaveTypes(res.data?.data || []);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchLeaves();
    fetchLeaveTypes();
    fetchTeamRequests();
  }, []);

  const handleCreateLeave = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await Api.post("/api/v1/leave/requests", { employee_id: employeeId, ...form });
      Swal.fire({
        title: "Submitted!",
        text: "Leave request created successfully.",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
        background: "rgba(255, 255, 255, 0.9)",
        backdrop: `rgba(99, 102, 241, 0.2)`
      });
      fetchLeaves();
      setForm({ leave_type_id: "", start_date: "", end_date: "", reason: "", unit: "full" });
    } catch (e) {
      Swal.fire("Error", e.response?.data?.message || "Failed to create request.", "error");
    } finally {
      setCreating(false);
    }
  };

  // --- Helpers ---
  const getStatusBadge = (status) => {
    const styles = {
      approved: "bg-emerald-100/50 text-emerald-600 border-emerald-200",
      rejected: "bg-rose-100/50 text-rose-600 border-rose-200",
      pending_supervisor: "bg-amber-100/50 text-amber-600 border-amber-200",
      pending_hr: "bg-violet-100/50 text-violet-600 border-violet-200",
      default: "bg-slate-100/50 text-slate-500 border-slate-200"
    };
    const icons = {
      approved: <FiCheckCircle />, rejected: <FiXCircle />,
      pending_supervisor: <FiClock />, pending_hr: <FiClock />
    };

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border backdrop-blur-md ${styles[status] || styles.default}`}>
        {icons[status]} {status?.replace("_", " ")}
      </span>
    );
  };

  const MenuButton = ({ leaveId, status, userRole, onActionComplete }) => {
    const [open, setOpen] = useState(false);

    const handleAction = async (action) => {
      let url = action === "delete" ? `/api/v1/leave/requests/${leaveId}` : `/api/v1/leave/requests/${leaveId}/${action}`;
      const method = action === "delete" ? "delete" : "post";
      let comment = "";

      if (action !== "delete") {
        const { value: text, isConfirmed } = await Swal.fire({
          title: `${action.charAt(0).toUpperCase() + action.slice(1)} Request`,
          input: "textarea",
          inputPlaceholder: "Optional comment...",
          showCancelButton: true,
          confirmButtonColor: action === "approve" ? "#10B981" : "#EF4444"
        });
        if (!isConfirmed) return;
        comment = text;
      } else {
        const res = await Swal.fire({ title: "Delete?", icon: "warning", showCancelButton: true, confirmButtonColor: "#EF4444" });
        if (!res.isConfirmed) return;
      }

      try {
        await Api[method](url, { comment });
        onActionComplete();
        Swal.fire("Success", `Request ${action}d`, "success");
      } catch (e) { Swal.fire("Error", "Action failed", "error"); }
      setOpen(false);
    };

    // Determine Logic
    let actions = [];
    if (userRole === "employee" && status.startsWith("pending")) actions.push({ label: "Delete", key: "delete", color: "text-rose-500" });
    else if (["admin", "hr", "supervisor", "manager"].includes(userRole)) {
      if ((status === "pending_supervisor" && ["supervisor", "manager"].includes(userRole)) || (status === "pending_hr" && ["admin", "hr"].includes(userRole))) {
        actions.push({ label: "Approve", key: "approve", color: "text-emerald-500" });
        actions.push({ label: "Reject", key: "reject", color: "text-rose-500" });
      }
    }

    if (!actions.length) return null;

    return (
      <div className="relative">
        <button onClick={() => setOpen(!open)} className="p-2 rounded-xl hover:bg-white/50 text-slate-400 hover:text-indigo-600 transition-colors">
          <FiMoreVertical />
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)}></div>
            <div className="absolute right-0 mt-2 w-32 bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 z-20 overflow-hidden">
              {actions.map((a) => (
                <button key={a.key} onClick={() => handleAction(a.key)} className={`block w-full text-left px-4 py-3 text-xs font-bold hover:bg-indigo-50 transition ${a.color}`}>
                  {a.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 relative p-4 lg:p-8 font-sans text-slate-800">

      {/* Ambient Background */}
      <div className="fixed top-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-200/30 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-violet-200/30 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-6">
          <div>
            <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">Leave Management</h1>
            <p className="text-slate-500 font-medium">Track time off and approvals</p>
          </div>

          {/* Glass Control Bar */}
          <div className="bg-white/60 backdrop-blur-2xl border border-white/60 p-2 rounded-[24px] shadow-lg shadow-indigo-100/30 flex items-center gap-2">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/40 rounded-xl border border-white/50">
              <FiCalendar className="text-indigo-500" />
              <DatePicker
                selected={fromDate} onChange={setFromDate} dateFormat="MMM d"
                className="w-20 bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer"
              />
              <span className="text-slate-300">|</span>
              <DatePicker
                selected={toDate} onChange={setToDate} dateFormat="MMM d"
                className="w-20 bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer"
              />
            </div>
            <button
              onClick={() => { fetchLeaves(); fetchTeamRequests(); }}
              className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-200 transition-all"
            >
              <FiClock className={loading ? "animate-spin" : ""} />
            </button>
            {isHRorSupervisor && (
              <button onClick={() => setShowSettings(true)} className="p-3 bg-white hover:bg-slate-50 text-slate-500 rounded-xl border border-slate-200 shadow-sm transition-all">
                <FiSettings />
              </button>
            )}
          </div>
        </div>

        {showSettings && <LeaveSettings onClose={() => setShowSettings(false)} />}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT: Create Form (Glass Card) */}
          <div className="lg:col-span-4">
            <div className="bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] p-8 shadow-xl shadow-indigo-100/20 sticky top-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-indigo-100/50 text-indigo-600 rounded-2xl"><FiPlusCircle size={24} /></div>
                <div>
                  <h3 className="text-lg font-black text-slate-800">New Request</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Apply for leave</p>
                </div>
              </div>

              <form onSubmit={handleCreateLeave} className="space-y-5">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1.5 block">Leave Type</label>
                  <div className="relative">
                    <select
                      value={form.leave_type_id} onChange={(e) => setForm({ ...form, leave_type_id: e.target.value })} required
                      className="w-full appearance-none px-5 py-4 bg-white/50 border border-white/60 rounded-2xl text-slate-700 font-bold focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                    >
                      <option value="">Select Type...</option>
                      {leaveTypes.map(lt => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1.5 block">From</label>
                    <input type="date" required value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })}
                      className="w-full px-4 py-3 bg-white/50 border border-white/60 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1.5 block">To</label>
                    <input type="date" required value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })}
                      className="w-full px-4 py-3 bg-white/50 border border-white/60 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1.5 block">Reason</label>
                  <textarea rows="3" required value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}
                    placeholder="Brief description..."
                    className="w-full px-5 py-4 bg-white/50 border border-white/60 rounded-2xl text-slate-700 font-medium focus:ring-2 focus:ring-indigo-200 outline-none resize-none"
                  />
                </div>

                <button disabled={creating} type="submit" className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-black text-sm shadow-lg shadow-indigo-200 transform transition-all active:scale-[0.98]">
                  {creating ? "Submitting..." : "Submit Request"}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: List View */}
          <div className="lg:col-span-8 space-y-6">

            {/* View Toggles */}
            {isHRorSupervisor && (
              <div className="bg-white/40 backdrop-blur-xl border border-white/50 p-1.5 rounded-2xl inline-flex shadow-sm">
                <button
                  onClick={() => setViewMode("my")}
                  className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${viewMode === 'my' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:bg-white/50'}`}
                >
                  My Leaves
                </button>
                <button
                  onClick={() => setViewMode("team")}
                  className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${viewMode === 'team' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:bg-white/50'}`}
                >
                  Team
                  {teamRequests.filter(r => r.status.startsWith("pending")).length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                  )}
                </button>
              </div>
            )}

            {/* Content List */}
            {loading ? (
              <div className="py-20 text-center">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-400 font-bold text-sm">Loading requests...</p>
              </div>
            ) : (viewMode === 'team' ? teamRequests : leaveRequests).length === 0 ? (
              <div className="py-20 text-center bg-white/40 backdrop-blur-xl rounded-[32px] border border-white/50 border-dashed">
                <FiCalendar size={40} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 font-bold">No leave requests found</p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {(viewMode === 'team' ? teamRequests : leaveRequests).map((lr, i) => (
                    <motion.div
                      key={lr.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="group bg-white/60 hover:bg-white/80 backdrop-blur-2xl border border-white/60 p-6 rounded-[28px] shadow-sm hover:shadow-lg hover:shadow-indigo-100/20 transition-all"
                    >
                      <div className="flex flex-col md:flex-row gap-6 md:items-start">
                        {/* Date Box */}
                        <div className="flex-shrink-0 flex flex-col items-center justify-center w-20 h-20 bg-white rounded-2xl border border-indigo-50 shadow-sm">
                          <span className="text-xs font-black text-indigo-300 uppercase">{new Date(lr.start_date).toLocaleString('default', { month: 'short' })}</span>
                          <span className="text-2xl font-black text-indigo-600">{new Date(lr.start_date).getDate()}</span>
                          <span className="text-[10px] font-bold text-slate-400">{lr.days} Day{lr.days > 1 ? 's' : ''}</span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-lg font-black text-slate-800">{lr.leave_type_name}</h4>
                              {viewMode === 'team' && (
                                <p className="text-sm font-bold text-indigo-500 flex items-center gap-1.5 mt-0.5">
                                  <FiUser size={12} /> {lr.employee_name}
                                </p>
                              )}
                              <p className="text-xs text-slate-500 mt-1 font-medium line-clamp-1">{lr.reason}</p>
                            </div>
                            <div className="flex flex-col items-end gap-3">
                              {getStatusBadge(lr.status)}
                              <MenuButton leaveId={lr.id} status={lr.status} userRole={userRole} onActionComplete={() => { fetchLeaves(); fetchTeamRequests(); }} />
                            </div>
                          </div>

                          {/* Dates Range Text */}
                          <div className="mt-4 flex items-center gap-3 text-xs font-bold text-slate-400 bg-slate-50/50 px-3 py-1.5 rounded-lg w-fit">
                            <span className="text-slate-600">{lr.start_date}</span>
                            <span>to</span>
                            <span className="text-slate-600">{lr.end_date}</span>
                          </div>

                          {/* Approval History (Accordion Style) */}
                          {lr.actions?.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-slate-100/50">
                              <p className="text-[10px] font-black text-slate-300 uppercase mb-2 flex items-center gap-1"><FiInfo /> History</p>
                              <div className="space-y-2">
                                {lr.actions.map((act, idx) => (
                                  <div key={idx} className="flex items-center gap-2 text-xs">
                                    <div className={`w-1.5 h-1.5 rounded-full ${act.action.includes('approve') ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
                                    <span className="font-bold text-slate-600">{act.acted_by}</span>
                                    <span className="text-slate-400">{act.action.replace('_', ' ')}</span>
                                    <span className="ml-auto text-[10px] text-slate-300">{new Date(act.acted_at).toLocaleDateString()}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}