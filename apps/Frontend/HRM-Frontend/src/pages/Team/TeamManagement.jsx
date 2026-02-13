// src/pages/Team/TeamManagement.jsx
import React, { useState, useEffect } from "react";
import Api from "../../Api";
import {
    FiUsers, FiPlus, FiTrash2, FiSearch, FiShield,
    FiBriefcase, FiMapPin, FiLayers, FiX, FiCheckCircle, FiStar
} from "react-icons/fi";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";

const TeamManagement = () => {
    // State
    const [leaders, setLeaders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);

    // Form State
    const [searchEmp, setSearchEmp] = useState("");
    const [foundEmployees, setFoundEmployees] = useState([]);
    const [selectedEmp, setSelectedEmp] = useState(null);
    const [role, setRole] = useState("supervisor");

    // Structure Utils
    const [companies, setCompanies] = useState([]);
    const [clients, setClients] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [selComp, setSelComp] = useState("");
    const [selClient, setSelClient] = useState("");
    const [selDept, setSelDept] = useState("");

    useEffect(() => {
        fetchLeaders();
        fetchCompanies();
    }, []);

    const fetchLeaders = async () => {
        setLoading(true);
        try {
            const res = await Api.get("/api/v1/employees?roles=hr,supervisor,manager,admin&limit=100");
            if (res.data.success) {
                setLeaders(res.data.data || []);
            }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    // --- Form Utils ---
    const fetchCompanies = async () => {
        const res = await Api.get("/api/v1/master/companies?limit=100");
        if (res.data.success) setCompanies(res.data.data || []);
    };
    const fetchClients = async (cid) => {
        const res = await Api.get(`/api/v1/clients?companyId=${cid}&limit=100`);
        if (res.data.success) setClients(res.data.data || []);
    };
    const fetchDep = async (clid) => {
        const res = await Api.get(`/api/v1/master/departments?client_id=${clid}&limit=100`);
        if (res.data.success) setDepartments(res.data.data || []);
    };

    const handleSearch = async (term) => {
        setSearchEmp(term);
        if (term.length > 2) {
            try {
                const res = await Api.get(`/api/v1/employees?search=${term}&limit=10`);
                if (res.data.success) setFoundEmployees(res.data.data || []);
            } catch (err) { }
        } else {
            setFoundEmployees([]);
        }
    };

    const handlePromote = async () => {
        if (!selectedEmp || !selComp || !selClient || !selDept || !role) {
            return Swal.fire("Incomplete", "Please complete all steps.", "warning");
        }

        try {
            await Api.post("/api/v1/employees/promote", {
                employee_id: selectedEmp.id,
                role_code: role,
                company_id: parseInt(selComp),
                client_id: parseInt(selClient),
                department_id: parseInt(selDept)
            });
            Swal.fire({
                title: "Success",
                text: "User promoted successfully",
                icon: "success",
                timer: 1500,
                showConfirmButton: false
            });
            setShowModal(false);
            setLeaders([]);
            fetchLeaders();
            setSelectedEmp(null); setSearchEmp(""); setRole("supervisor");
        } catch (err) {
            Swal.fire("Error", "Failed to promote user", "error");
        }
    };

    const handleDeactivate = async (emp) => {
        const result = await Swal.fire({
            title: "Revoke Access?",
            text: `This will remove ${emp.first_name}'s leadership privileges.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#EF4444",
            cancelButtonColor: "#94a3b8",
            confirmButtonText: "Yes, Revoke",
            customClass: { popup: "rounded-[24px]" }
        });

        if (result.isConfirmed) {
            try {
                await Api.put(`/api/v1/employees/${emp.id}`, { status: "inactive" });
                Swal.fire("Revoked", "User access removed.", "success");
                fetchLeaders();
            } catch (err) {
                Swal.fire("Error", "Could not deactivate user.", "error");
            }
        }
    };

    const getRoleBadgeColor = (roleName) => {
        if (roleName?.includes('admin')) return 'bg-rose-100 text-rose-700 border-rose-200';
        if (roleName?.includes('hr')) return 'bg-purple-100 text-purple-700 border-purple-200';
        if (roleName?.includes('manager')) return 'bg-indigo-100 text-indigo-700 border-indigo-200';
        return 'bg-blue-100 text-blue-700 border-blue-200';
    };

    // --- Edit User Functionality ---
    const [showEditModal, setShowEditModal] = useState(false);
    const [editUser, setEditUser] = useState(null);
    const [editEmail, setEditEmail] = useState("");
    const [editPassword, setEditPassword] = useState("");

    const handleEditUser = (emp) => {
        setEditUser(emp);
        setEditEmail(emp.email || "");
        setEditPassword("");
        setShowEditModal(true);
    };

    const handleUpdateUser = async () => {
        if (!editUser || !editUser.user_id) {
            Swal.fire("Error", "User account not linked.", "error");
            return;
        }

        try {
            await Api.put(`/api/v1/users/${editUser.user_id}`, {
                email: editEmail,
                password: editPassword || undefined
            });

            Swal.fire("Success", "User credentials updated.", "success");
            setShowEditModal(false);
            fetchLeaders(); // Refresh data
        } catch (err) {
            Swal.fire("Error", err.response?.data?.error || "Update failed", "error");
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-800 relative overflow-hidden">
            {/* Ambient Background */}
            <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-indigo-200/30 rounded-full blur-[120px]" />
                <div className="absolute bottom-[10%] left-[-10%] w-[500px] h-[500px] bg-purple-200/30 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-6">
                    <div className="flex items-center gap-4">
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 shadow-xl shadow-indigo-200 text-white">
                            <FiShield size={28} />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Leadership Team</h1>
                            <p className="text-slate-500 font-medium mt-1">Manage Supervisors & Managers access</p>
                        </div>
                    </div>
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowModal(true)}
                        className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-6 py-3.5 rounded-2xl shadow-lg shadow-slate-300 transition-all font-bold"
                    >
                        <FiPlus size={20} />
                        <span>Add New Leader</span>
                    </motion.button>
                </div>

                {/* Loading State */}
                {loading ? (
                    <div className="flex justify-center py-32">
                        <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                    </div>
                ) : leaders.length === 0 ? (
                    <div className="text-center py-24 bg-white/40 backdrop-blur-xl border border-white/60 border-dashed rounded-[32px]">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                            <FiUsers size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-700">No Leaders Found</h3>
                        <p className="text-slate-500 mt-2">Start by promoting an employee to a leadership role.</p>
                    </div>
                ) : (
                    /* Cards Grid */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence>
                            {leaders.map((l, i) => (
                                <motion.div
                                    key={l.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="group relative bg-white/60 backdrop-blur-xl rounded-[32px] p-6 shadow-sm border border-white/60 hover:border-white hover:shadow-xl hover:shadow-indigo-100/40 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                                >
                                    {/* Decorative Header Gradient */}
                                    <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-slate-50/50 to-indigo-50/30 -z-10"></div>

                                    {/* Role Badge */}
                                    <div className="flex justify-end mb-4">
                                        <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${getRoleBadgeColor(l.role)}`}>
                                            {l.role}
                                        </span>
                                    </div>

                                    {/* Avatar & Name */}
                                    <div className="flex flex-col items-center text-center mb-6">
                                        <div className="relative mb-3">
                                            <div className="w-20 h-20 rounded-2xl bg-white flex items-center justify-center text-2xl font-black text-indigo-600 shadow-lg border border-slate-100">
                                                {l.first_name[0]}{l.last_name?.[0]}
                                            </div>
                                            <div className={`absolute -bottom-1 -right-1 w-5 h-5 border-4 border-white rounded-full ${l.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                                        </div>
                                        <h3 className="text-xl font-black text-slate-800 leading-tight">{l.first_name} {l.last_name}</h3>
                                        <p className="text-xs font-mono font-bold text-slate-400 mt-1 bg-slate-100 px-2 py-0.5 rounded-md">{l.code}</p>
                                    </div>

                                    {/* Scope Info */}
                                    <div className="space-y-3 bg-white/50 rounded-2xl p-4 border border-white/60">
                                        <div className="flex items-center gap-3 text-sm">
                                            <div className="p-1.5 bg-blue-50 text-blue-500 rounded-lg"><FiBriefcase size={14} /></div>
                                            <span className="font-bold text-slate-700 truncate">{l.company_name || "No Company"}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm">
                                            <div className="p-1.5 bg-purple-50 text-purple-500 rounded-lg"><FiMapPin size={14} /></div>
                                            <span className="font-medium text-slate-600 truncate">{l.client_name || "No Client"}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm">
                                            <div className="p-1.5 bg-emerald-50 text-emerald-500 rounded-lg"><FiLayers size={14} /></div>
                                            <span className="font-medium text-slate-600 truncate">{l.department_name || "No Dept"}</span>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="mt-6 pt-4 border-t border-slate-100/50 flex justify-between gap-2">
                                        <button
                                            onClick={() => handleEditUser(l)}
                                            className="flex-1 text-slate-500 hover:text-indigo-600 text-xs font-bold flex items-center justify-center gap-2 transition-colors px-4 py-2 hover:bg-indigo-50 rounded-xl"
                                        >
                                            <FiBriefcase className="rotate-0" /> Edit User
                                        </button>
                                        <button
                                            onClick={() => handleDeactivate(l)}
                                            className="flex-1 text-slate-400 hover:text-rose-500 text-xs font-bold flex items-center justify-center gap-2 transition-colors px-4 py-2 hover:bg-rose-50 rounded-xl"
                                        >
                                            <FiTrash2 /> Revoke
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Promotion Modal (Liquid Glass) */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowModal(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />

                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="bg-white/95 backdrop-blur-2xl border border-white w-full max-w-2xl max-h-[90vh] rounded-[40px] shadow-2xl flex flex-col relative z-[101] overflow-hidden"
                        >
                            {/* Modal Header */}
                            <div className="px-8 py-6 border-b border-slate-100 bg-white/50 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                                        <FiStar size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-black text-slate-800">Promote Employee</h2>
                                        <p className="text-slate-500 text-sm font-medium">Grant leadership access</p>
                                    </div>
                                </div>
                                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"><FiX size={24} /></button>
                            </div>

                            {/* Modal Body */}
                            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-slate-50/30">

                                {/* Step 1: Select */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm shadow-md">1</div>
                                        <h3 className="font-bold text-slate-700 text-lg">Select Employee</h3>
                                    </div>

                                    {!selectedEmp ? (
                                        <div className="relative group">
                                            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                                            <input
                                                type="text"
                                                placeholder="Search by name or code..."
                                                value={searchEmp}
                                                onChange={e => handleSearch(e.target.value)}
                                                className="w-full pl-11 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-700 font-semibold focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 focus:outline-none transition-all shadow-sm"
                                                autoFocus
                                            />
                                            {foundEmployees.length > 0 && (
                                                <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-20 max-h-60 overflow-y-auto">
                                                    {foundEmployees.map(e => (
                                                        <div key={e.id} onClick={() => { setSelectedEmp(e); setSearchEmp(""); setFoundEmployees([]); }} className="p-4 hover:bg-indigo-50 cursor-pointer flex items-center gap-4 border-b border-slate-50 last:border-0 transition-colors">
                                                            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-bold">{e.first_name[0]}</div>
                                                            <div>
                                                                <p className="font-bold text-slate-700">{e.first_name} {e.last_name}</p>
                                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{e.code}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between p-4 bg-white border border-indigo-100 rounded-2xl shadow-sm">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-md">{selectedEmp.first_name[0]}</div>
                                                <div>
                                                    <p className="font-bold text-slate-800 text-lg">{selectedEmp.first_name} {selectedEmp.last_name}</p>
                                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{selectedEmp.code}</p>
                                                </div>
                                            </div>
                                            <button onClick={() => setSelectedEmp(null)} className="text-xs font-bold text-rose-500 bg-rose-50 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition-colors">Change</button>
                                        </div>
                                    )}
                                </div>

                                {/* Step 2: Role & Scope */}
                                <div className={`space-y-6 transition-all duration-500 ${selectedEmp ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-4 pointer-events-none'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm shadow-md">2</div>
                                        <h3 className="font-bold text-slate-700 text-lg">Define Access Scope</h3>
                                    </div>

                                    <div className="grid grid-cols-2 gap-5">
                                        <div className="col-span-2 md:col-span-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Role</label>
                                            <div className="relative">
                                                <select value={role} onChange={e => setRole(e.target.value)} className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none">
                                                    <option value="supervisor">Supervisor</option>
                                                    <option value="manager">Manager</option>
                                                    <option value="hr">HR Manager</option>
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                            </div>
                                        </div>
                                        <div className="col-span-2 md:col-span-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Company</label>
                                            <div className="relative">
                                                <select value={selComp} onChange={e => { setSelComp(e.target.value); fetchClients(e.target.value); }} className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all appearance-none">
                                                    <option value="">Select Company</option>
                                                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-5">
                                        <div className="col-span-2 md:col-span-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Client Site</label>
                                            <div className="relative">
                                                <select value={selClient} onChange={e => { setSelClient(e.target.value); fetchDep(e.target.value); }} disabled={!selComp} className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-50 disabled:cursor-not-allowed appearance-none">
                                                    <option value="">Select Client</option>
                                                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                            </div>
                                        </div>
                                        <div className="col-span-2 md:col-span-1">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block ml-1">Department</label>
                                            <div className="relative">
                                                <select value={selDept} onChange={e => setSelDept(e.target.value)} disabled={!selClient} className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-50 disabled:cursor-not-allowed appearance-none">
                                                    <option value="">Select Dept</option>
                                                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>

                            {/* Footer Actions */}
                            <div className="p-6 border-t border-slate-100 bg-white flex justify-end gap-3 sticky bottom-0 z-10">
                                <button onClick={() => setShowModal(false)} className="px-6 py-3.5 rounded-2xl text-slate-500 font-bold hover:bg-slate-50 transition-colors">Cancel</button>
                                <button
                                    onClick={handlePromote}
                                    disabled={!selectedEmp || !selDept}
                                    className="px-8 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none transition-all flex items-center gap-2 hover:-translate-y-0.5"
                                >
                                    <FiCheckCircle /> Confirm Promotion
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Edit User Modal */}
            <AnimatePresence>
                {showEditModal && editUser && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowEditModal(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />

                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="bg-white/95 backdrop-blur-2xl border border-white w-full max-w-md rounded-[32px] shadow-2xl flex flex-col relative z-[101] overflow-hidden"
                        >
                            <div className="px-8 py-6 border-b border-slate-100 bg-white/50 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
                                <h2 className="text-xl font-black text-slate-800">Edit Credentials</h2>
                                <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"><FiX size={24} /></button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">Login Email (User ID)</label>
                                        <input
                                            type="email"
                                            value={editEmail}
                                            onChange={e => setEditEmail(e.target.value)}
                                            className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 focus:ring-4 focus:ring-indigo-500/10 focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block">New Password</label>
                                        <input
                                            type="password"
                                            placeholder="Leave empty to keep current"
                                            value={editPassword}
                                            onChange={e => setEditPassword(e.target.value)}
                                            className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-700 focus:ring-4 focus:ring-indigo-500/10 focus:outline-none"
                                        />
                                        <p className="text-xs text-slate-400 mt-2 font-medium">Min 6 characters if changing</p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 border-t border-slate-100 bg-white flex justify-end gap-3">
                                <button onClick={() => setShowEditModal(false)} className="px-6 py-3 rounded-2xl text-slate-500 font-bold hover:bg-slate-50">Cancel</button>
                                <button onClick={handleUpdateUser} className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200">Save Changes</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TeamManagement;