// src/pages/Employees/EmployeeList.jsx
import { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { Link, Navigate } from "react-router-dom";
import EmployeeForm from "./EmployeeForm";
import EmployeeImportModal from "./EmployeeImportModal";
import Api from "../../Api";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiEdit,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiChevronUp,
  FiUser,
  FiBriefcase,
  FiFilter,
  FiUsers,
  FiCheckCircle,
  FiXCircle,
  FiUploadCloud,
} from "react-icons/fi";

// --- Sub-Component: Stats Card ---
const StatsCard = ({ title, count, icon, colorClass, bgClass, glowClass }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -2 }}
    className="flex-1 bg-white/60 backdrop-blur-xl border border-white/60 p-4 rounded-[24px] shadow-sm flex items-center justify-between min-w-[150px] relative overflow-hidden group"
  >
    <div className={`absolute -right-6 -top-6 w-20 h-20 rounded-full blur-2xl opacity-40 transition-all group-hover:opacity-60 ${glowClass}`} />

    <div className="relative z-10">
      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">{title}</p>
      <h3 className="text-3xl font-black text-slate-800 tracking-tight">{count}</h3>
    </div>
    <div className={`w-12 h-12 rounded-2xl ${bgClass} ${colorClass} flex items-center justify-center text-xl shadow-inner border border-white/50 relative z-10`}>
      {icon}
    </div>
  </motion.div>
);

const EmployeeList = ({ clientId, companyId }) => {
  const user = useSelector((state) => state.user);
  const userRoles = user?.roles || [];
  const canAccess = userRoles.includes("admin") || userRoles.includes("hr");

  // Redirect if unauthorized
  if (!canAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  // --- State Management ---
  const [companies, setCompanies] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(companyId || "");
  const [selectedClient, setSelectedClient] = useState(clientId || "");

  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line
  const [error, setError] = useState("");

  const [openForm, setOpenForm] = useState(false);
  const [openImportModal, setOpenImportModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortField, setSortField] = useState("first_name");
  const [sortDirection, setSortDirection] = useState("asc");
  const [totalPages, setTotalPages] = useState(1);

  // --- Stats Calculation ---
  const stats = useMemo(() => {
    return {
      total: employees.length,
      active: employees.filter(e => e.status === 'active').length,
      inactive: employees.filter(e => e.status !== 'active').length
    };
  }, [employees]);

  // --- Fetch Logic (Kept Intact) ---
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const response = await Api.get("/api/v1/master/companies?page=1&limit=100");
        if (response.data.success) setCompanies(response.data.data || []);
      } catch (error) { console.error(error); }
    };
    fetchCompanies();
  }, []);

  useEffect(() => {
    const fetchClients = async () => {
      if (!selectedCompany) { setClients([]); return; }
      try {
        const response = await Api.get(`/api/v1/clients?companyId=${selectedCompany}&limit=100`);
        if (response.data.success) setClients(response.data.data || []);
      } catch (error) { console.error(error); }
    };
    fetchClients();
  }, [selectedCompany]);

  useEffect(() => {
    const FetchEmployee = async () => {
      try {
        setLoading(true);
        setError(null);
        let url = `/api/v1/employees?page=1&limit=1000`;
        if (selectedClient) url += `&clientId=${selectedClient}`;
        else if (clientId) url += `&clientId=${clientId}`;
        if (selectedCompany) url += `&companyId=${selectedCompany}`;
        else if (companyId) url += `&companyId=${companyId}`;

        const res = await Api.get(url);
        const { data } = res.data;
        const employeeList = Array.isArray(data) ? data : (data?.data || []);
        setEmployees(employeeList);
        setFilteredEmployees(employeeList);
      } catch (err) {
        console.error(err);
        setError("Failed to load employees");
      } finally {
        setLoading(false);
      }
    };
    FetchEmployee();
  }, [selectedClient, selectedCompany, clientId, companyId]);

  // --- Filtering & Sorting ---
  useEffect(() => {
    let result = employees.filter(
      (emp) =>
        emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    result.sort((a, b) => {
      let aVal = a[sortField] || "";
      let bVal = b[sortField] || "";
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    setFilteredEmployees(result);
    setTotalPages(Math.ceil(result.length / itemsPerPage) || 1);
    setCurrentPage(1);
  }, [searchTerm, employees, sortField, sortDirection, itemsPerPage]);

  const currentItems = filteredEmployees.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleSort = (field) => {
    if (sortField === field) setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDirection("asc"); }
  };

  const handleDelete = async () => {
    if (!employeeToDelete) return;
    try {
      await Api.delete(`/api/v1/employees/${employeeToDelete}`);
      setEmployees((prev) => prev.map((emp) => emp.id === employeeToDelete ? { ...emp, status: "inactive" } : emp));
      setDeleteDialog(false);
    } catch (err) { alert("Error deleting employee"); }
    finally { setEmployeeToDelete(null); }
  };

  const handleSave = (newEmployee) => {
    if (editingEmployee) {
      setEmployees((prev) => prev.map((emp) => emp.id === editingEmployee.id ? { ...emp, ...newEmployee } : emp));
    } else {
      const newEmp = { ...newEmployee, id: newEmployee.id || Date.now(), code: newEmployee.code || `E-${Date.now()}` };
      setEmployees((prev) => [...prev, newEmp]);
    }
    setOpenForm(false);
    setEditingEmployee(null);
  };

  // --- Render Helpers ---
  const getStatusBadge = (status) => {
    const isActive = status === "active";
    return (
      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 w-fit border ${isActive ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-100 text-slate-500 border-slate-200"
        }`}>
        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-400"}`}></span>
        {status}
      </span>
    );
  };

  const getEmploymentTypeBadge = (type) => {
    let colorClass = "bg-blue-50 text-blue-600 border-blue-100";
    if (type === 'parttime') colorClass = "bg-amber-50 text-amber-600 border-amber-100";
    if (type === 'contract') colorClass = "bg-purple-50 text-purple-600 border-purple-100";
    return (
      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border capitalize ${colorClass}`}>
        {type}
      </span>
    );
  };

  const SortIcon = ({ field }) => (
    sortField === field ?
      (sortDirection === "asc" ? <FiChevronUp className="ml-1 text-indigo-500" /> : <FiChevronDown className="ml-1 text-indigo-500" />)
      : <FiChevronDown className="ml-1 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
  );

  return (
    <div className="font-sans text-slate-800 pb-10 relative">

      <div className="relative z-10 max-w-7xl mx-auto space-y-6 pt-4">

        {/* Header & Title */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-6 animate-fade-in-up">
          <div>
            <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
              People <span className="text-indigo-600">Directory</span>
            </h1>
            <p className="text-slate-500 font-medium">Manage your workforce, assignments, and roles.</p>
          </div>

          {canAccess && (
            <div className="flex gap-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setOpenImportModal(true)}
                className="flex items-center gap-2 bg-white/80 backdrop-blur text-slate-600 border border-white/60 px-5 py-3.5 rounded-2xl shadow-sm hover:shadow-md transition-all font-bold tracking-wide"
              >
                <FiUploadCloud className="w-5 h-5 text-indigo-500" />
                <span className="hidden sm:inline">Import</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: "0 10px 25px -5px rgba(99, 102, 241, 0.4)" }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setOpenForm(true)}
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-600 text-white px-6 py-3.5 rounded-2xl shadow-lg shadow-indigo-200 transition-all font-bold tracking-wide"
              >
                <FiPlus className="w-5 h-5" />
                <span>Add Employee</span>
              </motion.button>
            </div>
          )}
        </div>

        {/* Stats Row */}
        <div className="flex flex-wrap gap-4">
          <StatsCard
            title="Total Staff"
            count={stats.total}
            icon={<FiUsers />}
            bgClass="bg-indigo-50"
            colorClass="text-indigo-500"
            glowClass="bg-indigo-400"
          />
          <StatsCard
            title="Active Now"
            count={stats.active}
            icon={<FiCheckCircle />}
            bgClass="bg-emerald-50"
            colorClass="text-emerald-500"
            glowClass="bg-emerald-400"
          />
          <StatsCard
            title="Inactive / Left"
            count={stats.inactive}
            icon={<FiXCircle />}
            bgClass="bg-slate-100"
            colorClass="text-slate-400"
            glowClass="bg-slate-300"
          />
        </div>

        {/* Glass Control Bar */}
        <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-2 rounded-[24px] shadow-sm flex flex-col md:flex-row gap-2 items-center ring-1 ring-white/40">

          {/* Search */}
          <div className="relative group w-full md:w-80">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <FiSearch className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Search name, code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white/50 border-none rounded-xl text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 placeholder:text-slate-400 transition-all"
            />
          </div>

          <div className="h-8 w-[1px] bg-slate-200 hidden md:block mx-2"></div>

          {/* Filters */}
          <div className="flex gap-2 w-full md:w-auto flex-1">
            <div className="relative w-full">
              <select
                value={selectedCompany}
                onChange={(e) => { setSelectedCompany(e.target.value); setSelectedClient(""); }}
                className="w-full appearance-none pl-4 pr-10 py-3 bg-transparent hover:bg-white/50 border-none rounded-xl text-slate-700 font-medium focus:outline-none cursor-pointer transition-colors"
              >
                <option value="">All Companies</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <FiBriefcase className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative w-full">
              <select
                value={selectedClient}
                onChange={(e) => setSelectedClient(e.target.value)}
                disabled={!selectedCompany}
                className="w-full appearance-none pl-4 pr-10 py-3 bg-transparent hover:bg-white/50 border-none rounded-xl text-slate-700 font-medium focus:outline-none cursor-pointer transition-colors disabled:opacity-40"
              >
                <option value="">All Clients</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <FiFilter className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Data List (Floating Rows) */}
        <div className="space-y-3">
          {/* Header Row */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <div className="col-span-1 cursor-pointer hover:text-indigo-600 flex items-center group" onClick={() => handleSort("code")}>
              ID <SortIcon field="code" />
            </div>
            <div className="col-span-3 cursor-pointer hover:text-indigo-600 flex items-center group" onClick={() => handleSort("first_name")}>
              Employee Name <SortIcon field="first_name" />
            </div>
            <div className="col-span-3">Assignment</div>
            <div className="col-span-2">Type</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-2 text-right">Action</div>
          </div>

          {loading ? (
            <div className="py-20 flex justify-center"><div className="w-12 h-12 border-4 border-slate-200 border-t-indigo-500 rounded-full animate-spin"></div></div>
          ) : filteredEmployees.length === 0 ? (
            <div className="py-20 text-center bg-white/40 rounded-[32px] border border-white/60 border-dashed backdrop-blur-sm">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300"><FiSearch className="text-3xl" /></div>
              <h3 className="text-lg font-bold text-slate-700">No employees found</h3>
              <p className="text-slate-500 text-sm mt-1">Try adjusting your filters or add a new employee.</p>
            </div>
          ) : (
            <AnimatePresence>
              {currentItems.map((emp, index) => (
                <motion.div
                  key={emp.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="group relative md:grid grid-cols-12 gap-4 items-center bg-white/40 hover:bg-white/80 backdrop-blur-md border border-white/50 p-4 rounded-2xl shadow-sm hover:shadow-[0_8px_30px_rgba(99,102,241,0.1)] hover:-translate-y-1 transition-all"
                >
                  {/* ID */}
                  <div className="col-span-1">
                    <span className="font-mono text-[10px] font-bold text-slate-500 bg-white/50 px-2 py-1 rounded border border-slate-200 group-hover:border-indigo-200 transition-colors">
                      {emp.code || `#${emp.id}`}
                    </span>
                  </div>

                  {/* Name & Avatar */}
                  <div className="col-span-3 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-indigo-200">
                      {emp.first_name?.[0]}{emp.last_name?.[0]}
                    </div>
                    <div>
                      <Link to={`/employees/${emp.id}`} className="font-bold text-slate-800 hover:text-indigo-600 transition-colors block leading-tight">
                        {emp.first_name} {emp.last_name}
                      </Link>
                      <span className="text-[11px] text-slate-400 font-medium truncate block max-w-[200px]">
                        {emp.designation_name || 'No Designation'}
                      </span>
                    </div>
                  </div>

                  {/* Assignment */}
                  <div className="col-span-3 hidden md:block">
                    <div className="text-sm font-semibold text-slate-700 truncate" title={emp.company_name}>{emp.company_name}</div>
                    <div className="text-[11px] text-slate-400 truncate" title={emp.client_name}>{emp.client_name || "-"}</div>
                  </div>

                  {/* Type */}
                  <div className="col-span-2 hidden md:block">
                    {getEmploymentTypeBadge(emp.employment_type)}
                  </div>

                  {/* Status */}
                  <div className="col-span-1 hidden md:block">
                    {getStatusBadge(emp.status)}
                  </div>

                  {/* Actions (Reveal on Hover) */}
                  <div className="col-span-2 flex justify-end gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link to={`/employees/${emp.id}`} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><FiUser /></Link>
                    <button onClick={() => { setEditingEmployee(emp); setOpenForm(true); }} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><FiEdit /></button>
                    <button onClick={() => { setEmployeeToDelete(emp.id); setDeleteDialog(true); }} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"><FiTrash2 /></button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Pagination (Glass Style) */}
        {filteredEmployees.length > 0 && (
          <div className="bg-white/60 backdrop-blur-xl border border-white/60 p-2 rounded-2xl flex items-center justify-between shadow-sm">
            <span className="text-xs font-bold text-slate-400 ml-4">
              Showing <span className="text-slate-700">{Math.min((currentPage - 1) * itemsPerPage + 1, filteredEmployees.length)}-{Math.min(currentPage * itemsPerPage, filteredEmployees.length)}</span> of {filteredEmployees.length}
            </span>
            <div className="flex gap-2">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-xl hover:bg-white disabled:opacity-50 text-slate-500 transition-all"><FiChevronLeft /></button>
              <span className="px-3 py-2 bg-white rounded-xl text-xs font-bold text-slate-700 shadow-sm border border-slate-100">{currentPage}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-xl hover:bg-white disabled:opacity-50 text-slate-500 transition-all"><FiChevronRight /></button>
            </div>
          </div>
        )}
      </div>

      {/* Forms & Modals */}
      <EmployeeForm
        open={openForm}
        onClose={() => { setOpenForm(false); setEditingEmployee(null); }}
        employee={editingEmployee}
        onSave={handleSave}
      />

      {/* Import Modal */}
      <AnimatePresence>
        {openImportModal && (
          <EmployeeImportModal
            onClose={() => setOpenImportModal(false)}
            onSuccess={() => {
              // Refresh data logic
              // We can reuse the effect or force a reload
              setOpenImportModal(false);
              // Trigger fetching data by toggling a dummy state or just calling fetch logic if exposed
              // Here we will just reload the page or optimistically wait for the user to refresh
              // A better way is to move fetch logic to a reusable function, but for now specific window reload or just simpler logic:
              window.location.reload();
            }}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteDialog && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-rose-500"></div>
              <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mb-6 mx-auto border border-rose-100 shadow-inner">
                <FiTrash2 className="text-3xl" />
              </div>
              <h3 className="text-xl font-black text-slate-800 text-center mb-2">Delete Employee?</h3>
              <p className="text-slate-500 text-center mb-8 text-sm leading-relaxed">
                Are you sure you want to remove this employee? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteDialog(false)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-sm transition-colors">Cancel</button>
                <button onClick={handleDelete} className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-rose-200 transition-all">Delete</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div >
  );
};

export default EmployeeList;