// src/pages/Team/TeamList.jsx
import React, { useState, useEffect } from "react";
import Api from "../../Api";
import {
    FiUsers, FiEdit2, FiSave, FiX, FiBriefcase, FiMapPin,
    FiShield, FiGrid, FiSearch, FiCheck, FiMoreHorizontal
} from "react-icons/fi";
import Swal from "sweetalert2";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";

const TeamList = () => {
    const user = useSelector((state) => state.user);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    // Edit state
    const [editingEmp, setEditingEmp] = useState(null);
    const [editForm, setEditForm] = useState({});

    // Dropdown data
    const [companies, setCompanies] = useState([]);
    const [clients, setClients] = useState([]);
    const [roles] = useState(["employee", "manager", "hr", "admin", "supervisor"]);

    useEffect(() => {
        fetchTeam();
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            const res = await Api.get("/api/v1/master/companies?limit=100");
            if (res.data.success) setCompanies(res.data.data || []);
        } catch (err) { console.error(err); }
    };

    const fetchClients = async (companyId) => {
        if (!companyId) { setClients([]); return; }
        try {
            const res = await Api.get(`/api/v1/clients?companyId=${companyId}&limit=100`);
            if (res.data.success) setClients(res.data.data || []);
        } catch (err) { console.error(err); }
    };

    const fetchTeam = async () => {
        setLoading(true);
        try {
            const response = await Api.get("/api/v1/employees?scope=team&limit=100");
            if (response.data.success) {
                setEmployees(response.data.data || []);
            }
        } catch (error) {
            console.error("Error fetching team", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (emp) => {
        setEditingEmp(emp.id);
        setEditForm({
            role: emp.role || "employee",
            company_id: emp.company_id,
            client_id: emp.client_id
        });
        if (emp.company_id) fetchClients(emp.company_id);
    };

    const handleCancelEdit = () => {
        setEditingEmp(null);
        setEditForm({});
    };

    const handleSave = async (id) => {
        try {
            await Api.put(`/api/v1/employees/${id}`, {
                role: editForm.role,
                company_id: editForm.company_id,
                client_id: editForm.client_id
            });

            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
            Toast.fire({ icon: 'success', title: 'Team member updated' });

            setEditingEmp(null);
            fetchTeam();
        } catch (error) {
            Swal.fire({
                title: "Error",
                text: error.response?.data?.error?.message || "Update failed",
                icon: "error",
                confirmButtonColor: "#818CF8"
            });
        }
    };

    const filteredEmployees = employees.filter(emp =>
        emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const canEdit = user?.roles?.includes("admin") || user?.roles?.includes("hr");

    return (
        <div className="min-h-screen bg-slate-50 p-6 relative font-sans text-slate-800">

            {/* Ambient Background */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-indigo-200/30 rounded-full blur-[100px]" />
                <div className="absolute bottom-[10%] left-[-10%] w-[500px] h-[500px] bg-purple-200/30 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-6">
                    <div className="flex items-center gap-4">
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-xl shadow-indigo-200">
                            <FiGrid size={24} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Team Overview</h1>
                            <p className="text-slate-500 font-medium mt-1">Manage team members and roles.</p>
                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative group w-full md:w-80">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                        <input
                            type="text"
                            placeholder="Find team member..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-semibold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all shadow-sm"
                        />
                    </div>
                </div>

                {/* Content Grid */}
                {loading ? (
                    <div className="flex justify-center items-center py-32">
                        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                    </div>
                ) : filteredEmployees.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 bg-white/60 border border-white/60 border-dashed rounded-[32px] text-center">
                        <div className="w-20 h-20 mb-4 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                            <FiUsers size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-700">No Team Members Found</h3>
                        <p className="text-slate-500 mt-2 max-w-xs">Try adjusting your search query.</p>
                    </div>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        <AnimatePresence>
                            {filteredEmployees.map((emp) => (
                                <motion.div
                                    layout
                                    key={emp.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className={`relative bg-white/80 backdrop-blur-xl rounded-[24px] border border-white/50 overflow-hidden transition-all duration-300 ${editingEmp === emp.id ? 'shadow-2xl ring-2 ring-indigo-500/20 scale-[1.02] z-10' : 'shadow-sm hover:shadow-xl hover:shadow-indigo-100/40 hover:-translate-y-1'}`}
                                >
                                    {/* Geometric Header */}
                                    <div className="h-24 bg-gradient-to-r from-indigo-50 to-purple-50 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/30 rounded-full blur-xl -mr-8 -mt-8"></div>
                                        <div className="absolute bottom-0 left-0 w-16 h-16 bg-indigo-200/20 rounded-full blur-lg -ml-4 -mb-4"></div>

                                        {/* Edit Trigger */}
                                        {canEdit && editingEmp !== emp.id && (
                                            <button
                                                onClick={() => handleEditClick(emp)}
                                                className="absolute top-4 right-4 p-2 bg-white/60 hover:bg-white backdrop-blur-md rounded-xl text-slate-500 hover:text-indigo-600 transition-all shadow-sm"
                                            >
                                                <FiEdit2 size={14} />
                                            </button>
                                        )}
                                    </div>

                                    {/* Avatar */}
                                    <div className="px-6 relative">
                                        <div className="w-20 h-20 -mt-10 rounded-2xl bg-white p-1 shadow-md">
                                            <div className="w-full h-full rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl font-black text-white">
                                                {emp.first_name[0]}{emp.last_name?.[0]}
                                            </div>
                                        </div>
                                        <div className={`absolute bottom-1 left-[70px] w-4 h-4 border-2 border-white rounded-full ${emp.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                                    </div>

                                    {/* Body */}
                                    <div className="p-6 pt-4 space-y-6">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-800 leading-tight">{emp.first_name} {emp.last_name}</h3>
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">{emp.designation_name || "No Designation"}</p>
                                        </div>

                                        {editingEmp === emp.id ? (
                                            /* EDIT FORM */
                                            <motion.div
                                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                                className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100"
                                            >
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Role</label>
                                                    <select
                                                        value={editForm.role}
                                                        onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                                                        className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                                                    >
                                                        {roles.map(r => <option key={r} value={r}>{r}</option>)}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Company</label>
                                                    <select
                                                        value={editForm.company_id || ""}
                                                        onChange={e => {
                                                            setEditForm({ ...editForm, company_id: e.target.value, client_id: "" });
                                                            fetchClients(e.target.value);
                                                        }}
                                                        className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                                                    >
                                                        <option value="">Select Company</option>
                                                        {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Client</label>
                                                    <select
                                                        value={editForm.client_id || ""}
                                                        onChange={e => setEditForm({ ...editForm, client_id: e.target.value })}
                                                        disabled={!editForm.company_id}
                                                        className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                                                    >
                                                        <option value="">Select Client</option>
                                                        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                    </select>
                                                </div>

                                                <div className="flex gap-2 pt-2">
                                                    <button onClick={() => handleSave(emp.id)} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg text-xs font-bold transition-colors">Save</button>
                                                    <button onClick={handleCancelEdit} className="flex-1 bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 py-2 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                                                </div>
                                            </motion.div>
                                        ) : (
                                            /* READ ONLY VIEW */
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2 bg-white rounded-lg text-indigo-500 shadow-sm"><FiShield size={14} /></div>
                                                        <div>
                                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Role</p>
                                                            <p className="text-sm font-bold text-slate-700 capitalize">{emp.role || "Employee"}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
                                                    <div className="p-2 bg-slate-50 rounded-lg text-blue-500"><FiBriefcase size={14} /></div>
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Company</p>
                                                        <p className="text-sm font-bold text-slate-700 truncate">{emp.company_name || "-"}</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
                                                    <div className="p-2 bg-slate-50 rounded-lg text-purple-500"><FiMapPin size={14} /></div>
                                                    <div className="min-w-0">
                                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Client</p>
                                                        <p className="text-sm font-bold text-slate-700 truncate">{emp.client_name || "-"}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TeamList;