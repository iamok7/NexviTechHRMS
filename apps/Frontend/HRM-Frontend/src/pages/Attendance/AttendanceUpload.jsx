import React, { useState, useEffect } from "react";
import { FiUploadCloud, FiDownload, FiCheckCircle, FiXCircle, FiCalendar, FiSearch, FiClock, FiUser, FiChevronLeft, FiMapPin, FiActivity } from "react-icons/fi";
import Api from "../../Api";
import { useSelector } from "react-redux";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";

export default function AttendanceUpload() {
  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20 text-white">
              <FiUploadCloud size={24} />
            </div>
            Bulk Attendance Upload
          </h1>
          <p className="text-slate-500 font-medium mt-2 ml-1">Import attendance data from Excel files</p>
        </div>
      </div>

      {/* File Import Component */}
      <FileImport />
    </div>
  );
}

// ----------------------------------------------------------------------
// Sub-component: Daily Attendance Grid with Glassmorphism
// ----------------------------------------------------------------------
function DailyAttendance() {
  const [employees, setEmployees] = useState([]);
  const [attendanceStatus, setAttendanceStatus] = useState({}); // { empId: 'present' | 'absent' | null }
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null); // For detail view
  const [view, setView] = useState("grid"); // "grid" | "detail"
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchTeamAndStatus();
  }, [date]);

  const fetchTeamAndStatus = async () => {
    setLoading(true);
    try {
      // 1. Fetch team employees
      const res = await Api.get("/api/v1/employees?scope=team&limit=1000&status=active");
      if (res.data.success) {
        const emps = res.data.data || [];
        setEmployees(emps);

        // 2. Fetch attendance punches for this date for these employees
        const empIds = emps.map((e) => e.id);
        if (empIds.length > 0) {
          const punchRes = await Api.get(`/api/v1/attendance/punches?from=${date}&to=${date}&limit=2000`);
          if (punchRes.data.success) {
            const punches = punchRes.data.data || [];
            // Build a map: empId -> has punches (present) or not
            const statusMap = {};
            punches.forEach((p) => {
              if (p.direction === "in") {
                statusMap[p.employee_id] = "present";
              }
            });
            setAttendanceStatus(statusMap);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredEmployees.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredEmployees.map((e) => e.id));
    }
  };

  const handleBulkAction = async (status) => {
    if (selectedIds.length === 0) return;

    try {
      setLoading(true);
      await Api.post("/api/v1/attendance/punches/bulk", {
        employee_ids: selectedIds,
        date: date,
        status: status,
      });
      Swal.fire({
        icon: "success",
        title: "Success!",
        text: `Marked ${selectedIds.length} employees as ${status}`,
        confirmButtonColor: "#3b82f6",
      });
      setSelectedIds([]);
      fetchTeamAndStatus(); // Refresh to show new status
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to update attendance",
        confirmButtonColor: "#ef4444",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (emp) => {
    setSelectedEmployee(emp);
    setView("detail");
  };

  const handleBackToGrid = () => {
    setSelectedEmployee(null);
    setView("grid");
  };

  const filteredEmployees = employees.filter(
    (e) =>
      e.first_name?.toLowerCase().includes(search.toLowerCase()) ||
      e.code?.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusTag = (empId) => {
    const status = attendanceStatus[empId];
    if (status === "present") {
      return (
        <span className="px-3 py-1 text-xs font-black uppercase tracking-wider rounded-lg bg-emerald-400 text-white shadow-md shadow-emerald-200">
          PRESENT
        </span>
      );
    }
    return null;
  };

  if (view === "detail" && selectedEmployee) {
    return <EmployeeAttendanceDetail employee={selectedEmployee} onBack={handleBackToGrid} />;
  }

  return (
    <div className="space-y-6">
      {/* Controls Bar - Glassmorphic */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-5 rounded-[24px] shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center justify-between"
      >
        <div className="flex items-center gap-4">
          {/* Select All */}
          <button
            onClick={handleSelectAll}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl font-bold transition-all ${selectedIds.length === filteredEmployees.length && filteredEmployees.length > 0
              ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
              : "bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
          >
            <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${selectedIds.length === filteredEmployees.length && filteredEmployees.length > 0
              ? "border-white bg-white/20"
              : "border-slate-300"
              }`}>
              {selectedIds.length === filteredEmployees.length && filteredEmployees.length > 0 && <FiCheckCircle size={14} />}
            </div>
            Select All
          </button>

          {/* Date Picker */}
          <div className="relative group">
            <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500 z-10" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pl-12 pr-4 py-3 rounded-xl bg-slate-50 border-none text-slate-700 font-bold focus:ring-2 focus:ring-indigo-100 outline-none transition-all cursor-pointer shadow-inner"
            />
          </div>

          {/* Search */}
          <div className="relative">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-12 pr-4 py-3 rounded-xl bg-slate-50 border-none text-slate-700 font-bold placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-100 outline-none w-64 transition-all shadow-inner"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <div className="text-sm font-bold text-slate-500 mr-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
            <FiUser className="inline mr-1" />
            {selectedIds.length} Selected
          </div>
          <button
            onClick={() => handleBulkAction("present")}
            disabled={!selectedIds.length || loading}
            className="flex items-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            <FiCheckCircle />
            Mark Present
          </button>
          <button
            onClick={() => handleBulkAction("absent")}
            disabled={!selectedIds.length || loading}
            className="flex items-center gap-2 px-5 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-rose-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            <FiXCircle />
            Mark Absent
          </button>
        </div>
      </motion.div>

      {/* Employee Grid - Glassmorphic Cards */}
      {loading && employees.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
        >
          {filteredEmployees.map((emp, index) => (
            <motion.div
              key={emp.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02, y: -5 }}
              onClick={() => handleSelectOne(emp.id)}
              className={`relative p-5 rounded-[24px] cursor-pointer transition-all duration-300 group ${selectedIds.includes(emp.id)
                ? "bg-indigo-50 border-2 border-indigo-500 shadow-xl shadow-indigo-100"
                : attendanceStatus[emp.id] === "present"
                  ? "bg-white border-2 border-emerald-400/50 shadow-md shadow-emerald-100"
                  : "bg-white border border-white/60 shadow-sm hover:shadow-lg hover:border-indigo-100"
                }`}
            >
              {/* Checkbox */}
              <div className="absolute top-4 right-4">
                <div
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${selectedIds.includes(emp.id)
                    ? "bg-indigo-600 border-indigo-600"
                    : "border-slate-200 group-hover:border-indigo-300"
                    }`}
                >
                  {selectedIds.includes(emp.id) && (
                    <FiCheckCircle className="text-white" size={14} />
                  )}
                </div>
              </div>

              {/* Status Tag */}
              <div className="absolute top-4 left-4">{getStatusTag(emp.id)}</div>

              {/* Employee Info */}
              <div className="flex items-center gap-4 mt-8 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-xl font-black text-slate-600 shadow-inner">
                  {emp.first_name?.[0]}
                  {emp.last_name?.[0] || ""}
                </div>
                <div>
                  <h3
                    className="font-bold text-slate-800 text-lg line-clamp-1 hover:text-indigo-600 transition-colors"
                    onClick={(e) => { e.stopPropagation(); handleViewDetail(emp); }}
                  >
                    {emp.first_name} {emp.last_name}
                  </h3>
                  <p className="text-xs font-mono text-slate-400 font-medium">{emp.code}</p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-slate-50/50">
                  <span className="text-slate-400 font-medium text-xs uppercase tracking-wider">Designation</span>
                  <span className="font-bold text-slate-700 text-xs">
                    {emp.designation_name || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 px-3 rounded-xl bg-slate-50/50">
                  <span className="text-slate-400 font-medium text-xs uppercase tracking-wider">Status</span>
                  <span className="text-emerald-500 font-bold bg-emerald-50 px-2 py-0.5 rounded text-xs capitalize">
                    {emp.status}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Empty State */}
      {!loading && filteredEmployees.length === 0 && (
        <div className="text-center py-20">
          <FiUser className="mx-auto text-gray-600 mb-4" size={48} />
          <p className="text-gray-400 text-lg">No employees found</p>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Sub-component: File Import with Glassmorphism - Techpro Format
// ----------------------------------------------------------------------
function FileImport() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [targetMonth, setTargetMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  const handleUpload = async () => {
    if (!file) {
      setMessage("⚠️ Please select an Excel file first.");
      return;
    }

    setUploading(true);
    setMessage("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target_month", targetMonth);

      const response = await Api.post("/api/v1/attendance/import/techpro", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data.success) {
        const data = response.data.data;
        setResult(data);
        setMessage(`✅ Import successful! Created ${data.attendance_created} attendance records.`);
        setFile(null);
      } else {
        setMessage(`❌ ${response.data.error || "Upload failed"}`);
      }
    } catch (err) {
      console.error("❌ Upload failed:", err);
      const errMsg = err.response?.data?.error || err.message || "Upload failed";
      setMessage(`❌ ${errMsg}`);
    } finally {
      setUploading(false);
    }
  };

  const handleFileClick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".xlsx, .xls";
    input.onchange = (e) => {
      const selected = e.target.files?.[0];
      if (selected) {
        setFile(selected);
        setResult(null);
        setMessage("");
      }
    };
    input.click();
  };

  return (
    <div className="w-full">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-[32px] shadow-xl border border-white/60"
      >
        {/* Instructions */}
        <div className="mb-6">
          <h2 className="text-xl font-black text-slate-800 mb-2">Techpro Attendance Import</h2>
          <p className="text-slate-500 text-sm font-medium mb-4">
            Upload your <span className="text-indigo-600 font-bold">Techpro Attendance Format</span> Excel file.
            The system will parse employee attendance (P/A) from the date columns using employee codes.
          </p>
        </div>

        {/* Month Selector */}
        <div className="mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Pay Cycle Month</label>
            <p className="text-xs text-slate-400">Select the month for which this attendance applies.</p>
          </div>
          <input
            type="month"
            value={targetMonth}
            onChange={(e) => setTargetMonth(e.target.value)}
            className="bg-white border text-sm font-bold text-slate-700 border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
        </div>

        {/* Upload Zone */}
        <div
          className={`border-2 border-dashed rounded-3xl p-10 text-center cursor-pointer transition-all duration-300 ${file
            ? "border-emerald-400 bg-emerald-50"
            : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50"
            }`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files.length > 0) {
              const dropped = Array.from(e.dataTransfer.files).find(
                (f) => f.name.endsWith(".xlsx") || f.name.endsWith(".xls")
              );
              if (dropped) {
                setFile(dropped);
                setResult(null);
                setMessage("");
              }
            }
          }}
          onClick={handleFileClick}
        >
          <FiUploadCloud
            className={`mx-auto mb-4 ${file ? "text-emerald-500" : "text-indigo-400"}`}
            size={48}
          />
          <p className="text-lg font-bold text-slate-700">
            {file ? file.name : "Drag & Drop or Click to Upload"}
          </p>
          {!file && (
            <p className="text-slate-400 text-sm mt-2 font-medium">
              Supports <code className="text-indigo-500">.xlsx</code> and{" "}
              <code className="text-indigo-500">.xls</code> files
            </p>
          )}
        </div>

        {/* Upload Button */}
        <button
          onClick={handleUpload}
          disabled={uploading || !file}
          className={`w-full mt-6 py-4 rounded-xl font-bold transition-all ${uploading || !file
            ? "bg-slate-200 text-slate-400 cursor-not-allowed"
            : "bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-lg shadow-indigo-200"
            }`}
        >
          {uploading ? "Uploading & Processing..." : "Upload Attendance"}
        </button>

        {/* Status Message */}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-4 p-4 rounded-xl text-sm font-bold ${message.startsWith("✅")
              ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
              : message.startsWith("❌")
                ? "bg-rose-50 text-rose-600 border border-rose-100"
                : "bg-amber-50 text-amber-600 border border-amber-100"
              }`}
          >
            {message}
          </motion.div>
        )}
      </motion.div>

      {/* Results Modal Overlay */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-6 pl-[280px]"
            onClick={() => setResult(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-[32px] shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden flex flex-col ring-1 ring-black/5"
            >
              {/* Modal Header - Premium Gradient */}
              <div className="bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-8 text-white relative overflow-hidden">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl"></div>

                <div className="flex items-center justify-between relative z-10">
                  <div>
                    <h3 className="text-3xl font-black tracking-tight">Import Results</h3>
                    <p className="text-indigo-200 text-sm mt-2 font-medium flex items-center gap-2">
                      <FiCheckCircle className="text-emerald-300" />
                      {result.file_name}
                    </p>
                  </div>
                  <button
                    onClick={() => setResult(null)}
                    className="p-3 hover:bg-white/20 rounded-2xl transition-all duration-200 hover:scale-105"
                  >
                    <FiXCircle size={28} />
                  </button>
                </div>
              </div>

              {/* Stats Cards - Premium Design */}
              <div className="px-8 py-6 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                  <div className="col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-indigo-100 rounded-xl">
                        <FiCalendar className="text-indigo-600" size={20} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date Range</div>
                        <div className="text-sm font-bold text-slate-800 mt-0.5">
                          {result.date_range?.from} → {result.date_range?.to}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Total Days</div>
                    <div className="text-3xl font-black text-indigo-600 mt-2">{result.total_dates}</div>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-5 rounded-2xl border border-emerald-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Records Created</div>
                    <div className="text-3xl font-black text-emerald-600 mt-2">{result.attendance_created}</div>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs font-bold text-amber-500 uppercase tracking-wider">Skipped</div>
                    <div className="text-3xl font-black text-amber-600 mt-2">{result.attendance_skipped}</div>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Employees</div>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-2xl font-black text-emerald-600">{result.employees_found}</span>
                      {result.employees_not_found > 0 && (
                        <span className="text-sm font-bold text-amber-500">/ {result.employees_not_found} missing</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-8 py-6">
                {/* Parse Errors Section */}
                {result.parse_errors && result.parse_errors.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-bold text-amber-600 mb-3 flex items-center gap-2">
                      <FiXCircle />
                      Employees Not Found ({result.parse_errors.length})
                    </h4>
                    <div className="bg-amber-50 rounded-xl border border-amber-100 overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-amber-100/50 border-b border-amber-200">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-bold text-amber-600 uppercase">Row</th>
                            <th className="px-4 py-2 text-left text-xs font-bold text-amber-600 uppercase">Emp Code</th>
                            <th className="px-4 py-2 text-left text-xs font-bold text-amber-600 uppercase">Name</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-amber-100">
                          {result.parse_errors.map((err, i) => (
                            <tr key={i} className="hover:bg-amber-100/30">
                              <td className="px-4 py-2 text-amber-700">{err.row}</td>
                              <td className="px-4 py-2 font-mono font-bold text-amber-800">{err.emp_no}</td>
                              <td className="px-4 py-2 text-amber-700">{err.emp_name}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Employee Summary Table */}
                {result.updated_employees && result.updated_employees.length > 0 && (
                  <div>
                    <h4 className="font-bold text-slate-700 mb-3 flex items-center gap-2">
                      <FiUser className="text-indigo-500" />
                      Employee Summary ({result.updated_employees.length} employees)
                    </h4>
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">#</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Code</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Name</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Total Days</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-emerald-600 uppercase tracking-wider">Created</th>
                            <th className="px-4 py-3 text-center text-xs font-bold text-amber-600 uppercase tracking-wider">Skipped</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {result.updated_employees.map((emp, i) => (
                            <tr key={i} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                              <td className="px-4 py-3">
                                <span className="font-mono text-sm font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                                  {emp.employee_code}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-700 font-medium">{emp.employee_name}</td>
                              <td className="px-4 py-3 text-center font-bold text-slate-600">{emp.total_days}</td>
                              <td className="px-4 py-3 text-center">
                                {emp.created > 0 ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100/50 px-2 py-1 rounded-full">
                                    <FiCheckCircle size={12} /> {emp.created}
                                  </span>
                                ) : (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {emp.skipped > 0 ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100/50 px-2 py-1 rounded-full">
                                    <FiActivity size={12} /> {emp.skipped}
                                  </span>
                                ) : (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setResult(null)}
                  className="px-6 py-2 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-900 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ----------------------------------------------------------------------
// Sub-component: Employee Attendance Detail (Bento Grid)
// ----------------------------------------------------------------------
function EmployeeAttendanceDetail({ employee, onBack }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [punches, setPunches] = useState([]);
  const [stats, setStats] = useState({ present: 0, absent: 0, late: 0, otHours: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMonthlyPunches();
    fetchRollup();
  }, [currentMonth, employee]);

  const fetchRollup = async () => {
    try {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;
      const res = await Api.get(`/api/v1/attendance/monthly-rollups/by-employee?employee_id=${employee.id}&year=${year}&month=${month}`);
      if (res.data.success) {
        const mins = res.data.data.overtime_minutes || 0;
        // Overwrite OT stats
        setStats(prev => ({ ...prev, otHours: Math.round(mins / 60 * 10) / 10 }));
      }
    } catch (err) {
      // Rollup might not exist, keep estimated
    }
  };

  const fetchMonthlyPunches = async () => {
    setLoading(true);
    try {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;
      // First and last day
      const from = `${year}-${month.toString().padStart(2, '0')}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const to = `${year}-${month.toString().padStart(2, '0')}-${lastDay}`;

      const res = await Api.get(`/api/v1/attendance/punches`, {
        params: {
          employee_id: employee.id,
          from,
          to,
          limit: 1000
        }
      });

      if (res.data.success) {
        setPunches(res.data.data);
        calculateStats(res.data.data, lastDay);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data, daysInMonth) => {
    const uniqueDays = new Set(data.filter(p => p.direction === 'in').map(p => p.ts.split('T')[0]));

    let daysPassed = daysInMonth;
    const now = new Date();
    if (currentMonth.getMonth() === now.getMonth() && currentMonth.getFullYear() === now.getFullYear()) {
      daysPassed = now.getDate();
    } else if (currentMonth > now) {
      daysPassed = 0;
    }

    // Calculate OT
    let totalOtMins = 0;
    uniqueDays.forEach(day => {
      const datePunches = data.filter(p => p.ts.startsWith(day));
      // Find Min IN and Max OUT
      const ins = datePunches.filter(p => p.direction === 'in').map(p => new Date(p.ts));
      const outs = datePunches.filter(p => p.direction === 'out').map(p => new Date(p.ts));

      if (ins.length > 0 && outs.length > 0) {
        const minIn = new Date(Math.min(...ins));
        const maxOut = new Date(Math.max(...outs));
        const durationMins = (maxOut - minIn) / (1000 * 60);

        // Standard 9 hours = 540 mins
        if (durationMins > 540) {
          totalOtMins += (durationMins - 540);
        }
      }
    });

    setStats({
      present: uniqueDays.size,
      absent: Math.max(0, daysPassed - uniqueDays.size),
      late: 0,
      otHours: Math.round(totalOtMins / 60 * 10) / 10 // Round to 1 decimal
    });
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const getDayStatus = (day) => {
    const dateStr = `${currentMonth.getFullYear()}-${(currentMonth.getMonth() + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    const dayPunches = punches.filter(p => p.ts.startsWith(dateStr));

    if (dayPunches.length > 0) return 'present';

    const dateObj = new Date(dateStr);
    if (dateObj.getDay() === 0) return 'weekend';

    // Don't mark future dates as absent
    if (dateObj > new Date()) return 'future';

    return 'absent';
  }

  // Generate calendar days
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const startOffset = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay(); // 0-6

  return (
    <div className="space-y-8 relative">

      {/* Ambient Background Glows */}
      <div className="fixed top-[-10%] left-[-5%] w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-violet-200/30 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed top-[50%] right-[20%] w-[300px] h-[300px] bg-fuchsia-200/20 rounded-full blur-[100px] pointer-events-none" />

      {/* Premium Hero Header */}
      <div className="relative z-10">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 rounded-[36px] shadow-2xl shadow-indigo-500/25"></div>
        <div className="absolute inset-0 rounded-[36px]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }}></div>
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 p-6 flex items-center gap-5">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="p-3.5 bg-white/20 backdrop-blur-sm border border-white/30 rounded-2xl text-white hover:bg-white/30 transition-all shadow-lg"
          >
            <FiChevronLeft size={22} />
          </motion.button>
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-[18px] bg-white/25 backdrop-blur-md flex items-center justify-center text-white text-2xl font-black border border-white/30 shadow-2xl shadow-black/10 ring-4 ring-white/10">
              {employee.first_name?.[0]}{employee.last_name?.[0]}
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                {employee.first_name} {employee.last_name}
                <span className="text-xs px-3 py-1.5 rounded-xl bg-white/20 text-white/90 border border-white/30 font-mono font-bold backdrop-blur-sm shadow-inner">
                  #{employee.code}
                </span>
              </h1>
              <p className="text-white/70 font-medium text-sm flex items-center gap-2 mt-1">
                <FiCalendar className="text-amber-300" />
                Attendance Dashboard
                <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                <span className="text-white/50">{employee.designation_name || 'Employee'}</span>
              </p>
            </div>
          </div>
          <div className="ml-auto">
            <div className="flex items-center gap-3 bg-white/15 backdrop-blur-sm rounded-2xl p-2 border border-white/20">
              <button onClick={prevMonth} className="p-2.5 hover:bg-white/20 rounded-xl text-white/80 hover:text-white transition-all"><FiChevronLeft size={18} /></button>
              <span className="text-white font-bold px-2 min-w-[100px] text-center">{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
              <button onClick={nextMonth} className="p-2.5 hover:bg-white/20 rounded-xl text-white/80 hover:text-white transition-all rotate-180"><FiChevronLeft size={18} /></button>
            </div>
          </div>
        </div>
      </div>

      {/* Premium Bento Grid */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* 1. Calendar (Span 2) */}
        <div className="md:col-span-2 bg-white/70 backdrop-blur-2xl border border-white/70 p-7 rounded-[36px] shadow-xl shadow-indigo-100/30 relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-60 h-60 bg-gradient-to-br from-indigo-200/50 to-purple-200/50 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-gradient-to-br from-emerald-100/40 to-teal-100/40 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl text-white shadow-lg shadow-indigo-500/25">
                  <FiCalendar size={18} />
                </div>
                Attendance Calendar
              </h2>
              <div className="flex gap-4 text-xs font-bold text-slate-400">
                <span className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg border border-white/70 shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"></div> Present</span>
                <span className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg border border-white/70 shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-rose-400 to-pink-500"></div> Absent</span>
                <span className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg border border-white/70 shadow-sm"><div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500"></div> Off</span>
              </div>
            </div>



            <div className="grid grid-cols-7 gap-3">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} className="text-center text-xs text-slate-400 font-black uppercase tracking-wider py-2">{d}</div>
              ))}
              {Array(startOffset).fill(null).map((_, i) => <div key={`empty-${i}`}></div>)}
              {days.map(d => {
                const status = getDayStatus(d);
                let bg = "bg-slate-50/80 text-slate-300 border border-transparent";
                if (status === 'present') bg = "bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 border border-emerald-200/50 shadow-sm ring-1 ring-emerald-500/10";
                if (status === 'absent') bg = "bg-gradient-to-br from-rose-50 to-pink-50 text-rose-500 border border-rose-200/50 shadow-sm ring-1 ring-rose-500/10";
                if (status === 'weekend') bg = "bg-gradient-to-br from-amber-50 to-orange-50 text-amber-500 border border-amber-200/50 ring-1 ring-amber-500/10";

                return (
                  <motion.div
                    key={d}
                    whileHover={{ scale: 1.08, y: -2 }}
                    className={`aspect-square rounded-[18px] flex flex-col items-center justify-center font-bold text-sm cursor-pointer transition-all ${bg}`}
                  >
                    {d}
                    {status === 'present' && <div className="w-1.5 h-1.5 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full mt-1"></div>}
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>

        {/* 2. Stats & Shift Info (Span 1) */}
        <div className="space-y-6">
          {/* Monthly Snapshot Card */}
          <div className="bg-white/70 backdrop-blur-2xl border border-white/70 p-6 rounded-[32px] shadow-xl shadow-indigo-100/20 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-indigo-100/50 to-violet-100/50 rounded-full blur-3xl pointer-events-none"></div>
            <h2 className="text-lg font-black text-slate-800 mb-5 flex items-center gap-3 relative z-10">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl text-white shadow-lg shadow-indigo-500/25">
                <FiActivity size={16} />
              </div>
              Monthly Snapshot
            </h2>
            <div className="space-y-3 relative z-10">
              <div className="flex justify-between items-center p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100/50 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"></div>
                  <span className="text-slate-600 font-bold text-sm">Present</span>
                </div>
                <span className="text-2xl font-black text-emerald-600">{stats.present}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-gradient-to-r from-rose-50 to-pink-50 rounded-2xl border border-rose-100/50 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-rose-400 to-pink-500"></div>
                  <span className="text-slate-600 font-bold text-sm">Absent</span>
                </div>
                <span className="text-2xl font-black text-rose-500">{stats.absent}</span>
              </div>
            </div>
          </div>

          {/* Assigned Shift Card - Dark */}
          <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-white p-6 rounded-[32px] shadow-2xl shadow-slate-900/30 relative overflow-hidden border border-white/5">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-full blur-3xl -mr-14 -mt-14 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-br from-amber-500/10 to-orange-500/10 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Assigned Shift</h3>
                <div className="p-2 bg-white/10 rounded-xl"><FiClock className="text-amber-400" /></div>
              </div>
              <div className="text-xl font-black mb-3">General Shift</div>
              <div className="flex items-center gap-3 text-slate-300 font-mono text-sm bg-white/5 px-4 py-2.5 rounded-xl border border-white/10">
                <FiClock className="text-amber-400" />
                <span>09:30 AM</span>
                <span className="text-slate-500">→</span>
                <span>06:30 PM</span>
              </div>
              <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-2 text-xs font-medium text-slate-400">
                <FiMapPin className="text-rose-400" />
                <span>Unit-2, Fabrication</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Recent Activity / Punches List (Span 3) */}
        <div className="md:col-span-3 bg-white p-6 rounded-[32px] shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <FiClock className="text-slate-400" /> Recent Punches
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-100">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="text-xs uppercase bg-slate-50 text-slate-400 font-bold">
                <tr>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Time</th>
                  <th className="px-5 py-4">Direction</th>
                  <th className="px-5 py-4">Method</th>
                  <th className="px-5 py-4">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {punches.slice(0, 5).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4 font-medium">{p.ts.split('T')[0]}</td>
                    <td className="px-5 py-4 font-mono text-slate-800 font-bold">{p.ts.split('T')[1].substring(0, 5)}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${p.direction === 'in' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {p.direction.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-4 capitalize font-medium text-slate-500">{p.method}</td>
                    <td className="px-5 py-4 text-slate-500">{p.device_id || "Manual"}</td>
                  </tr>
                ))}
                {punches.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-5 py-10 text-center text-slate-400 font-medium">No punches found for this month</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
