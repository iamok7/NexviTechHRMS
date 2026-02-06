// src/pages/Attendance/Attendance.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUploadCloud,
  FiRepeat,
  FiCalendar,
  FiCheckCircle,
  FiXCircle,
  FiUsers,
  FiClock,
  FiFilter,
  FiCamera,
  FiChevronDown,
  FiSearch
} from "react-icons/fi";
import Api from "../../Api";
import AttendanceUpload from "./AttendanceUpload";
import EmployeeAttendanceDetail from "./EmployeeAttendanceDetail";

// --- Sub-Component: Stats Card (Liquid Glass Periwinkle) ---
const StatsCard = ({ title, count, icon, colorClass, bgClass, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, type: "spring", stiffness: 100 }}
    className="flex-1 min-w-[200px] relative overflow-hidden bg-white/50 backdrop-blur-2xl border border-white/70 rounded-[32px] p-6 shadow-lg shadow-indigo-100/30 group hover:bg-white/70 hover:shadow-indigo-100/50 transition-all duration-300"
  >
    {/* Decorative Glow blob */}
    <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${bgClass} blur-2xl opacity-50 group-hover:opacity-70 transition-opacity`} />

    <div className="relative z-10 flex justify-between items-start">
      <div>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">{title}</p>
        <h3 className="text-4xl font-black text-slate-800 tracking-tighter group-hover:scale-105 transition-transform origin-left">
          {count}
        </h3>
      </div>
      <div className={`w-14 h-14 rounded-2xl ${bgClass} ${colorClass} flex items-center justify-center text-2xl shadow-sm border border-white/60`}>
        {icon}
      </div>
    </div>
  </motion.div>
);

const Attendance = () => {
  // --- State (Logic Preserved) ---
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [companies, setCompanies] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedDesignation, setSelectedDesignation] = useState("");
  const [attendanceData, setAttendanceData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [view, setView] = useState("list");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // --- Effects (Logic Preserved) ---
  useEffect(() => { fetchCompanies(); }, []);

  useEffect(() => {
    if (selectedCompany) fetchClients();
    else { setClients([]); setSelectedClient(""); }
    setSelectedDesignation("");
  }, [selectedCompany]);

  useEffect(() => { fetchAttendanceForDate(); }, [selectedDate]);

  useEffect(() => { applyFilters(); }, [attendanceData, selectedCompany, selectedClient, selectedDesignation, searchTerm]);

  // --- API Calls (Logic Preserved) ---
  const fetchCompanies = async () => {
    try {
      const response = await Api.get("/api/v1/master/companies?limit=100");
      if (response.data.success) setCompanies(response.data.data || []);
    } catch (error) { console.error("Error", error); }
  };

  const fetchClients = async () => {
    try {
      const response = await Api.get(`/api/v1/clients?companyId=${selectedCompany}&limit=100`);
      if (response.data.success) setClients(response.data.data || []);
    } catch (error) { console.error("Error", error); }
  };

  const fetchAttendanceForDate = async () => {
    setLoading(true);
    try {
      let empQuery = `/api/v1/employees?limit=1000&status=active`;
      if (selectedCompany) empQuery += `&company_id=${selectedCompany}`;
      if (selectedClient) empQuery += `&client_id=${selectedClient}`;

      const [empResponse, punchResponse] = await Promise.all([
        Api.get(empQuery),
        Api.get(`/api/v1/attendance/punches?from=${selectedDate}&to=${selectedDate}&size=1000`)
      ]);

      if (empResponse.data.success) {
        const employees = empResponse.data.data || [];
        const punches = punchResponse.data.success ? (punchResponse.data.data || []) : [];

        const punchMap = {};
        punches.forEach(p => {
          if (!punchMap[p.employee_id]) {
            punchMap[p.employee_id] = { in: false, method: null, hasFace: false };
          }
          if (p.direction === "in") {
            punchMap[p.employee_id].in = true;
            punchMap[p.employee_id].method = p.method;
            if (p.method === "face") punchMap[p.employee_id].hasFace = true;
          }
        });

        const attendanceList = employees.map(emp => {
          const punchData = punchMap[emp.id];
          let status = "Absent";
          let hasFace = false;
          let method = null;

          if (punchData && punchData.in) {
            status = punchData.hasFace ? "Face Marked" : "Present";
            hasFace = punchData.hasFace;
            method = punchData.method;
          }

          return {
            id: emp.id,
            code: emp.code,
            name: `${emp.first_name} ${emp.last_name || ""}`.trim(),
            company_id: emp.company_id,
            company_name: emp.company_name || "-",
            client_id: emp.client_id,
            client_name: emp.client_name || "-",
            designation_name: emp.designation_name || "-",
            status: status,
            hasFace: hasFace,
            method: method,
            first_name: emp.first_name,
            last_name: emp.last_name,
          };
        });

        setAttendanceData(attendanceList);
      }
    } catch (error) {
      console.error("Error fetching attendance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let data = [...attendanceData];
    if (selectedCompany) data = data.filter(emp => String(emp.company_id) === String(selectedCompany));
    if (selectedClient) data = data.filter(emp => String(emp.client_id) === String(selectedClient));
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      data = data.filter(emp =>
        (emp.name && emp.name.toLowerCase().includes(lower)) ||
        (emp.code && emp.code.toLowerCase().includes(lower))
      );
    }
    setFilteredData(data);
  };

  // --- Render Helpers ---
  const formatDisplayDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  };

  const stats = {
    total: filteredData.length,
    present: filteredData.filter(e => e.status === "Present" || e.status === "Face Marked").length,
    face: filteredData.filter(e => e.status === "Face Marked").length,
    absent: filteredData.filter(e => e.status === "Absent").length
  };

  if (view === "detail" && selectedEmployee) {
    return (
      <EmployeeAttendanceDetail
        employee={selectedEmployee}
        onBack={() => { setView("list"); setSelectedEmployee(null); }}
      />
    );
  }

  return (
    <div className="min-h-full pb-10 font-sans text-slate-800 selection:bg-indigo-500/20 relative">

      {/* Ambient Background Glows */}
      <div className="fixed top-[-10%] left-[-5%] w-[400px] h-[400px] bg-indigo-200/40 rounded-full blur-[100px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-violet-200/30 rounded-full blur-[100px] pointer-events-none" />

      {/* Header & Title */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-end gap-6 mb-10">
        <div>
          <h1 className="text-5xl font-black text-slate-800 tracking-tighter mb-2">
            Attendance<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-violet-500">.</span>
          </h1>
          <p className="text-slate-500 font-medium text-lg">
            Snapshot for <span className="text-slate-800 font-bold border-b-2 border-indigo-400/40">{formatDisplayDate(selectedDate)}</span>
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02, boxShadow: "0 20px 40px -10px rgba(99, 102, 241, 0.4)" }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 bg-gradient-to-br from-indigo-500 to-violet-600 text-white px-8 py-4 rounded-2xl shadow-xl shadow-indigo-500/25 backdrop-blur-md border border-white/20 font-bold tracking-wide"
        >
          <FiUploadCloud className="w-5 h-5" />
          <span>Import Excel</span>
        </motion.button>
      </div>

      {/* Stats Row */}
      <div className="relative z-10 flex flex-wrap gap-6 mb-10">
        <StatsCard
          title="Total Emp"
          count={stats.total}
          icon={<FiUsers />}
          bgClass="bg-indigo-100"
          colorClass="text-indigo-600"
          delay={0.05}
        />
        <StatsCard
          title="Present"
          count={stats.present}
          icon={<FiCheckCircle />}
          bgClass="bg-emerald-100"
          colorClass="text-emerald-600"
          delay={0.1}
        />
        <StatsCard
          title="Face Verified"
          count={stats.face}
          icon={<FiCamera />}
          bgClass="bg-violet-100"
          colorClass="text-violet-600"
          delay={0.15}
        />
        <StatsCard
          title="Absent"
          count={stats.absent}
          icon={<FiXCircle />}
          bgClass="bg-rose-100"
          colorClass="text-rose-600"
          delay={0.2}
        />
      </div>

      {/* Control Deck (Liquid Glass Capsule) */}
      <div className="relative z-20 sticky top-4 bg-white/60 backdrop-blur-3xl border border-white/70 p-3 rounded-[28px] shadow-lg shadow-indigo-100/20 mb-8 flex flex-col md:flex-row gap-3 items-center">

        {/* Date Picker */}
        <div className="relative group w-full md:w-auto">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <FiCalendar className="text-indigo-500" />
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full md:w-48 pl-12 pr-4 py-3.5 bg-white/50 border border-white/60 hover:bg-white/80 hover:border-indigo-200 rounded-2xl text-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-indigo-500/15 transition-all cursor-pointer shadow-inner"
          />
        </div>

        <div className="h-10 w-[1px] bg-slate-200/50 hidden md:block mx-1"></div>

        {/* Company Dropdown */}
        <div className="relative w-full md:w-64">
          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            className="w-full appearance-none pl-5 pr-10 py-3.5 bg-white/50 border border-white/60 hover:bg-white/80 hover:border-indigo-200 rounded-2xl text-slate-700 font-semibold focus:outline-none focus:ring-4 focus:ring-indigo-500/15 cursor-pointer transition-all shadow-sm"
          >
            <option value="">All Companies</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <FiChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>

        {/* Client Dropdown */}
        <div className="relative w-full md:w-64">
          <select
            value={selectedClient}
            onChange={(e) => setSelectedClient(e.target.value)}
            disabled={!selectedCompany}
            className="w-full appearance-none pl-5 pr-10 py-3.5 bg-white/50 border border-white/60 hover:bg-white/80 hover:border-indigo-200 rounded-2xl text-slate-700 font-semibold focus:outline-none focus:ring-4 focus:ring-indigo-500/15 cursor-pointer transition-all shadow-sm disabled:opacity-40"
          >
            <option value="">All Clients</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <FiChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-64">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
          <input
            type="text"
            placeholder="Search employee..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 bg-white/50 border border-white/60 hover:bg-white/80 hover:border-indigo-200 rounded-2xl text-slate-700 font-semibold focus:outline-none focus:ring-4 focus:ring-indigo-500/15 transition-all shadow-sm placeholder:text-slate-400"
          />
        </div>

        <div className="flex-1"></div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={fetchAttendanceForDate}
          className="p-4 bg-white/60 text-indigo-600 rounded-2xl border border-white/70 hover:bg-indigo-500 hover:text-white hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
        >
          <FiRepeat className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
        </motion.button>
      </div>

      {/* Main Data List (Floating Glass Rows) */}
      <div className="relative z-10 space-y-4">
        {/* Table Header Row */}
        <div className="hidden md:grid grid-cols-12 gap-4 px-8 py-3 text-xs font-bold text-slate-400 uppercase tracking-widest opacity-80">
          <div className="col-span-1">ID</div>
          <div className="col-span-4">Employee Details</div>
          <div className="col-span-3">Company / Client</div>
          <div className="col-span-2">Designation</div>
          <div className="col-span-2 text-center">Status</div>
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center">
            <div className="w-20 h-20 border-4 border-indigo-100 border-t-indigo-500 rounded-full animate-spin mb-6"></div>
            <p className="text-slate-400 font-medium animate-pulse">Syncing logs...</p>
          </div>
        ) : filteredData.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-24 text-center bg-white/40 backdrop-blur-lg rounded-[32px] border border-white/60"
          >
            <div className="w-24 h-24 bg-indigo-50 rounded-3xl flex items-center justify-center mx-auto mb-6 text-indigo-300 shadow-inner">
              <FiUsers className="text-4xl" />
            </div>
            <h3 className="text-xl font-bold text-slate-700">No records found</h3>
            <p className="text-slate-500 mt-2">No attendance data available.</p>
          </motion.div>
        ) : (
          <AnimatePresence>
            {filteredData.map((emp, index) => (
              <motion.div
                key={emp.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => { setSelectedEmployee(emp); setView("detail"); }}
                className="group relative md:grid grid-cols-12 gap-4 items-center bg-white/50 hover:bg-white/80 backdrop-blur-xl border border-white/60 hover:border-indigo-200 p-5 rounded-3xl shadow-sm hover:shadow-lg hover:shadow-indigo-100/40 hover:-translate-y-1 transition-all duration-300 cursor-pointer"
              >
                {/* ID Pill */}
                <div className="col-span-1">
                  <span className="font-mono text-[10px] font-bold text-slate-400 bg-slate-100/60 px-2.5 py-1.5 rounded-lg border border-slate-200/50 group-hover:border-indigo-300 group-hover:text-indigo-600 transition-colors">
                    {emp.code}
                  </span>
                </div>

                {/* Name & Avatar */}
                <div className="col-span-4 flex items-center gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-indigo-500/25 ring-4 ring-white/60">
                    {emp.first_name?.[0]}{emp.last_name?.[0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-lg group-hover:text-indigo-600 transition-colors">{emp.name}</h4>
                    <div className="md:hidden text-xs text-slate-500">{emp.company_name}</div>
                  </div>
                </div>

                {/* Company Info */}
                <div className="col-span-3 hidden md:block opacity-80 group-hover:opacity-100 transition-opacity">
                  <div className="text-sm font-bold text-slate-700 truncate">{emp.company_name}</div>
                  <div className="text-xs text-slate-400 font-medium truncate mt-0.5">{emp.client_name}</div>
                </div>

                {/* Designation */}
                <div className="col-span-2 hidden md:block">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide bg-slate-50/70 px-3 py-1 rounded-lg border border-slate-100/60">
                    {emp.designation_name}
                  </span>
                </div>

                {/* Status Badge */}
                <div className="col-span-2 flex justify-center">
                  {emp.status === "Face Marked" ? (
                    <span className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-violet-100/70 text-violet-700 border border-violet-200/60 shadow-sm backdrop-blur-md">
                      <FiCamera className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : emp.status === "Present" ? (
                    <span className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-100/70 text-emerald-700 border border-emerald-200/60 shadow-sm backdrop-blur-md">
                      <FiCheckCircle className="w-3.5 h-3.5" /> Present
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-rose-100/70 text-rose-700 border border-rose-200/60 shadow-sm backdrop-blur-md">
                      <FiXCircle className="w-3.5 h-3.5" /> Absent
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Upload Modal (Liquid Glass) */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-md z-50 flex items-center justify-center p-4 pl-[280px]"
          >
            <motion.div
              initial={{ scale: 0.9, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 40 }}
              className="bg-white/90 backdrop-blur-3xl rounded-[40px] shadow-2xl shadow-indigo-500/10 w-full max-w-7xl overflow-hidden border border-white/70"
            >
              <div className="p-8 border-b border-indigo-100/50 flex justify-between items-center bg-gradient-to-r from-indigo-50/50 to-white/50">
                <div>
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight">Bulk Import</h3>
                  <p className="text-slate-500 text-sm font-medium mt-1">Upload logs via Excel</p>
                </div>
                <button onClick={() => setShowUploadModal(false)} className="p-3 bg-white/70 rounded-full hover:bg-rose-50 hover:text-rose-500 transition-colors border border-white/70 shadow-sm">
                  <FiXCircle className="w-6 h-6" />
                </button>
              </div>
              <div className="p-8">
                <AttendanceUpload
                  onClose={() => {
                    setShowUploadModal(false);
                    fetchAttendanceForDate();
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div >
  );
};

export default Attendance;