import React, { useState, useEffect } from "react";
import Api from "../../Api";
import { FiX, FiSettings, FiTrash2, FiEdit2, FiPlus, FiSave, FiAlertCircle, FiCalendar, FiList, FiCheckCircle, FiClock, FiBriefcase, FiLayers } from "react-icons/fi";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";

// Weekday constants
const WEEKDAYS = [
    { value: 0, label: "Monday" },
    { value: 1, label: "Tuesday" },
    { value: 2, label: "Wednesday" },
    { value: 3, label: "Thursday" },
    { value: 4, label: "Friday" },
    { value: 5, label: "Saturday" },
    { value: 6, label: "Sunday" }
];

// --- Weekly Off Tab ---
const WeeklyOffTab = ({ selectedCompany, selectedClient }) => {
    const [rules, setRules] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedDept, setSelectedDept] = useState("");
    const [selectedDesig, setSelectedDesig] = useState("");
    const [selectedWeekdays, setSelectedWeekdays] = useState([]);

    useEffect(() => {
        if (selectedCompany) {
            fetchRules();
            fetchDepartments();
            fetchDesignations();
        }
    }, [selectedCompany, selectedClient]);

    const fetchRules = async () => {
        setLoading(true);
        try {
            const params = { company_id: selectedCompany };
            if (selectedClient && selectedClient !== "") {
                params.client_id = selectedClient;
            }
            const res = await Api.get("/api/v1/weekly-offs", { params });
            setRules(res.data?.data || []);
        } catch (e) {
            console.error("Weekly-offs fetch error:", e);
        }
        setLoading(false);
    };

    const fetchDepartments = async () => {
        try {
            const res = await Api.get("/api/v1/master/departments", { params: { company_id: selectedCompany } });
            setDepartments(res.data?.data || []);
        } catch (e) { console.error(e); }
    };

    const fetchDesignations = async () => {
        try {
            const res = await Api.get("/api/v1/master/designations", { params: { company_id: selectedCompany } });
            setDesignations(res.data?.data || []);
        } catch (e) { console.error(e); }
    };

    const handleToggleWeekday = (dayValue) => {
        setSelectedWeekdays(prev =>
            prev.includes(dayValue)
                ? prev.filter(d => d !== dayValue)
                : [...prev, dayValue]
        );
    };

    const handleSave = async () => {
        if (selectedWeekdays.length === 0) {
            Swal.fire("Error", "Please select at least one weekday", "error");
            return;
        }
        try {
            await Api.post("/api/v1/weekly-offs/bulk", {
                company_id: parseInt(selectedCompany),
                client_id: selectedClient ? parseInt(selectedClient) : null,
                department_id: selectedDept ? parseInt(selectedDept) : null,
                designation_id: selectedDesig ? parseInt(selectedDesig) : null,
                weekdays: selectedWeekdays
            });
            Swal.fire("Success", "Weekly off rules saved!", "success");
            fetchRules();
            setSelectedWeekdays([]);
        } catch (e) {
            Swal.fire("Error", e.response?.data?.error?.message || "Failed to save", "error");
        }
    };

    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: "Delete Rule?",
            text: "This weekly off rule will be removed.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete",
            confirmButtonColor: "#EF4444"
        });
        if (result.isConfirmed) {
            try {
                await Api.delete(`/api/v1/weekly-offs/${id}`);
                fetchRules();
            } catch (e) { console.error(e); }
        }
    };

    // Group rules by hierarchy
    const groupedRules = rules.reduce((acc, rule) => {
        const key = rule.designation_name || rule.department_name || rule.client_name || "Company-wide";
        if (!acc[key]) acc[key] = [];
        acc[key].push(rule);
        return acc;
    }, {});

    return (
        <div className="space-y-6">
            {/* Add New Rule Section */}
            <div className="relative overflow-hidden bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] p-8 shadow-xl shadow-indigo-100/20">
                {/* Background decoration */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-100/50 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-100/50 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none"></div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl shadow-sm">
                            <FiPlus size={24} />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-slate-800">Configure Weekly Offs</h3>
                            <p className="text-slate-500 text-sm font-medium">Select scope and weekdays for recurring offs</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 mb-8">
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block ml-1">Department</label>
                            <div className="relative">
                                <select
                                    value={selectedDept}
                                    onChange={e => setSelectedDept(e.target.value)}
                                    className="w-full appearance-none bg-white/50 border border-white/60 text-slate-700 px-5 py-3.5 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all shadow-sm"
                                >
                                    <option value="">All Departments</option>
                                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block ml-1">Designation</label>
                            <div className="relative">
                                <select
                                    value={selectedDesig}
                                    onChange={e => setSelectedDesig(e.target.value)}
                                    className="w-full appearance-none bg-white/50 border border-white/60 text-slate-700 px-5 py-3.5 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all shadow-sm"
                                >
                                    <option value="">All Designations</option>
                                    {designations.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                            </div>
                        </div>
                    </div>

                    <div className="mb-8">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block ml-1">Select Off Days</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                            {WEEKDAYS.map(day => {
                                const isSelected = selectedWeekdays.includes(day.value);
                                const isWeekend = day.value >= 5;
                                return (
                                    <button
                                        key={day.value}
                                        type="button"
                                        onClick={() => handleToggleWeekday(day.value)}
                                        className={`relative flex flex-col items-center justify-center py-4 rounded-2xl font-bold text-sm transition-all duration-300 shadow-sm border ${isSelected
                                            ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-indigo-200 scale-105 border-transparent"
                                            : isWeekend
                                                ? "bg-rose-50 text-rose-500 border-rose-100 hover:bg-rose-100"
                                                : "bg-white text-slate-500 border-slate-100 hover:bg-slate-50"
                                            }`}
                                    >
                                        <span className="text-[10px] uppercase tracking-widest opacity-80">{day.label.slice(0, 3)}</span>
                                        {isSelected && (
                                            <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white">
                                                <FiCheckCircle size={10} className="text-white" />
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={selectedWeekdays.length === 0}
                        className="w-full md:w-auto px-8 py-3.5 bg-slate-900 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 transition-all duration-300"
                    >
                        <FiSave size={18} /> Save Configuration
                    </button>
                </div>
            </div>

            {/* Existing Rules */}
            <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
                        <div className="p-2 bg-amber-100 text-amber-600 rounded-xl">
                            <FiClock size={20} />
                        </div>
                        Active Rules
                    </h3>
                    <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                        {rules.length} Active
                    </span>
                </div>

                {Object.keys(groupedRules).length === 0 ? (
                    <div className="text-center py-16 bg-white/40 rounded-[24px] border border-dashed border-slate-300">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                            <FiCalendar size={28} />
                        </div>
                        <p className="text-slate-500 font-bold text-sm">No rules configured yet.</p>
                        <p className="text-slate-400 text-xs mt-1">Select days above to create your first rule.</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {Object.entries(groupedRules).map(([scope, scopeRules]) => (
                            <div key={scope} className="bg-white/60 border border-white/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-2 h-8 bg-indigo-500 rounded-full"></div>
                                    <h4 className="text-sm font-black text-slate-700 uppercase tracking-wider">{scope}</h4>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    {scopeRules.map(rule => (
                                        <div
                                            key={rule.id}
                                            className="group relative flex items-center gap-3 bg-white border border-slate-100 text-slate-600 px-5 py-3 rounded-2xl text-sm font-bold shadow-sm hover:shadow-md transition-all"
                                        >
                                            <span className="text-indigo-600">{rule.weekday_name}</span>
                                            <button
                                                onClick={() => handleDelete(rule.id)}
                                                className="p-1.5 rounded-full bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100"
                                            >
                                                <FiX size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Holiday Tab ---
const HolidayTab = ({ selectedCompany, selectedClient }) => {
    const [holidays, setHolidays] = useState([]);
    const [loading, setLoading] = useState(false);
    const [newHoliday, setNewHoliday] = useState({ date: "", name: "", is_recurring: false, description: "" });

    const fetchHolidays = async () => {
        if (!selectedCompany) return;
        setLoading(true);
        try {
            let url = `/api/v1/holidays?company_id=${selectedCompany}&year=${new Date().getFullYear()}`;
            if (selectedClient) url += `&client_id=${selectedClient}`;
            const res = await Api.get(url);
            setHolidays(res.data?.data || []);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    useEffect(() => { fetchHolidays(); }, [selectedCompany, selectedClient]);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!selectedCompany) return Swal.fire("Error", "Please select a company", "error");
        try {
            await Api.post("/api/v1/holidays", {
                company_id: selectedCompany,
                client_id: selectedClient || null,
                ...newHoliday
            });
            Swal.fire({ icon: 'success', title: 'Added', text: 'Holiday added successfully', timer: 1500, showConfirmButton: false });
            setNewHoliday({ date: "", name: "", is_recurring: false, description: "" });
            fetchHolidays();
        } catch (e) { Swal.fire("Error", "Failed to add holiday", "error"); }
    };

    const handleDelete = async (id) => {
        if (!await Swal.fire({ title: "Delete?", icon: "warning", showCancelButton: true, confirmButtonColor: "#EF4444" }).then(r => r.isConfirmed)) return;
        try {
            await Api.delete(`/api/v1/holidays/${id}`);
            fetchHolidays();
        } catch (e) { Swal.fire("Error", "Failed to delete", "error"); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
            {/* Form Column */}
            <div className="lg:col-span-4 space-y-4">
                <div className="bg-white/60 backdrop-blur-2xl p-8 rounded-[32px] shadow-lg border border-white/60 sticky top-4">
                    <h4 className="font-black text-slate-800 mb-6 flex items-center gap-3">
                        <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl"><FiPlus size={20} /></div>
                        Add Holiday
                    </h4>

                    <form onSubmit={handleAdd} className="space-y-5">
                        {!selectedClient ? (
                            <div className="text-xs font-bold text-blue-600 bg-blue-50 p-4 rounded-2xl border border-blue-100">
                                🌍 Global Company Holiday
                            </div>
                        ) : (
                            <div className="text-xs font-bold text-purple-600 bg-purple-50 p-4 rounded-2xl border border-purple-100">
                                🏢 Client Specific Holiday
                            </div>
                        )}

                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1.5 block ml-1">Date</label>
                            <input
                                type="date" required
                                value={newHoliday.date}
                                onChange={e => setNewHoliday({ ...newHoliday, date: e.target.value })}
                                className="w-full border-transparent bg-white/50 border border-white/60 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-100 outline-none transition-all shadow-sm"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1.5 block ml-1">Title</label>
                            <input
                                type="text" required placeholder="e.g. Independence Day"
                                value={newHoliday.name}
                                onChange={e => setNewHoliday({ ...newHoliday, name: e.target.value })}
                                className="w-full border-transparent bg-white/50 border border-white/60 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-100 outline-none transition-all shadow-sm"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1.5 block ml-1">Description</label>
                            <textarea
                                placeholder="Optional details..." rows={2}
                                value={newHoliday.description}
                                onChange={e => setNewHoliday({ ...newHoliday, description: e.target.value })}
                                className="w-full border-transparent bg-white/50 border border-white/60 rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-700 focus:ring-4 focus:ring-blue-100 outline-none transition-all shadow-sm resize-none"
                            />
                        </div>

                        <label className="flex items-center gap-3 p-4 border border-slate-100 bg-white/30 rounded-2xl cursor-pointer hover:bg-white/60 transition-colors">
                            <input
                                type="checkbox"
                                checked={newHoliday.is_recurring}
                                onChange={e => setNewHoliday({ ...newHoliday, is_recurring: e.target.checked })}
                                className="w-5 h-5 text-blue-600 rounded-md focus:ring-blue-500 border-gray-300"
                            />
                            <span className="text-sm font-bold text-slate-600">Recurring Yearly</span>
                        </label>

                        <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white rounded-2xl py-4 text-sm font-bold shadow-xl shadow-slate-200 transition-all hover:-translate-y-0.5">
                            Add to Calendar
                        </button>
                    </form>
                </div>
            </div>

            {/* List Column */}
            <div className="lg:col-span-8">
                <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-sm h-full flex flex-col">
                    <h4 className="font-black text-slate-800 mb-6 flex items-center justify-between">
                        <span className="flex items-center gap-3">
                            <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl"><FiCalendar size={20} /></div>
                            Calendar ({new Date().getFullYear()})
                        </span>
                        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                            {holidays.length} Events
                        </span>
                    </h4>

                    <div className="overflow-y-auto flex-1 pr-2 space-y-3 custom-scrollbar">
                        {loading ? (
                            <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Loading calendar...</div>
                        ) : holidays.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                                <FiCalendar size={48} className="mb-4 opacity-20" />
                                <p className="font-bold">No holidays defined.</p>
                            </div>
                        ) : (
                            holidays.map(h => (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    key={h.id}
                                    className="group flex items-center justify-between p-4 hover:bg-white rounded-2xl border border-transparent hover:border-slate-100 transition-all hover:shadow-md"
                                >
                                    <div className="flex items-center gap-5">
                                        <div className="flex flex-col items-center justify-center w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl shadow-sm border border-blue-100">
                                            <span className="text-[10px] font-black uppercase tracking-wider opacity-70">{new Date(h.date).toLocaleDateString('en-US', { month: 'short' })}</span>
                                            <span className="text-2xl font-black leading-none mt-0.5">{new Date(h.date).getDate()}</span>
                                        </div>
                                        <div>
                                            <h5 className="font-black text-slate-700 text-lg">{h.name}</h5>
                                            <div className="flex items-center gap-2 mt-1.5">
                                                {h.is_recurring && <span className="text-[10px] uppercase font-bold tracking-wider text-purple-600 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-100">Recurring</span>}
                                                {h.client_id ?
                                                    <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">Client</span>
                                                    : <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">Global</span>
                                                }
                                            </div>
                                        </div>
                                    </div>
                                    <button onClick={() => handleDelete(h.id)} className="p-3 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100">
                                        <FiTrash2 size={20} />
                                    </button>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Leave Types Tab ---
const LeaveTypesTab = ({ selectedCompany, selectedClient }) => {
    const [types, setTypes] = useState([]);
    const [form, setForm] = useState({ name: "", code: "", is_paid: true, color: "#3B82F6", sort_order: 0 });

    const fetchTypes = async () => {
        if (!selectedCompany) return;
        try {
            let url = `/api/v1/leave/types?company_id=${selectedCompany}`;
            if (selectedClient) url += `&client_id=${selectedClient}`;
            const res = await Api.get(url);
            setTypes(res.data?.data || []);
        } catch (e) { }
    };

    useEffect(() => { fetchTypes(); }, [selectedCompany, selectedClient]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await Api.post("/api/v1/leave/types", {
                ...form,
                company_id: selectedCompany,
                client_id: selectedClient || null
            });
            Swal.fire({ icon: 'success', title: 'Created', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
            setForm({ name: "", code: "", is_paid: true, color: "#3B82F6", sort_order: 0 });
            fetchTypes();
        } catch (e) {
            Swal.fire("Error", e.response?.data?.error || "Failed", "error");
        }
    };

    const handleDeactivate = async (id) => {
        if (!await Swal.fire({ title: "Deactivate?", text: "This will hide the leave type.", icon: "warning", showCancelButton: true, confirmButtonColor: "#EF4444" }).then(r => r.isConfirmed)) return;
        try {
            await Api.post(`/api/v1/leave/types/${id}/deactivate`);
            fetchTypes();
        } catch (e) { }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Form Column */}
            <div className="lg:col-span-4">
                <div className="relative overflow-hidden bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] p-8 shadow-xl shadow-emerald-100/30 sticky top-4">
                    {/* Decor */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100/50 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shadow-sm">
                                <FiPlus size={24} />
                            </div>
                            <div>
                                <h3 className="text-xl font-black text-slate-800">New Type</h3>
                                <p className="text-slate-500 text-sm font-medium">Create category</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {selectedClient ? (
                                <div className="text-xs font-bold text-purple-600 bg-purple-50 p-3 rounded-xl border border-purple-100">
                                    🏢 Client Specific
                                </div>
                            ) : (
                                <div className="text-xs font-bold text-blue-600 bg-blue-50 p-3 rounded-xl border border-blue-100">
                                    🌍 Global Company
                                </div>
                            )}

                            <div className="grid grid-cols-3 gap-3">
                                <div className="col-span-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase mb-1.5 block ml-1">Name</label>
                                    <input
                                        value={form.name}
                                        onChange={e => setForm({ ...form, name: e.target.value })}
                                        placeholder="e.g. Sick Leave"
                                        required
                                        className="w-full bg-white/50 border border-white/60 px-4 py-3 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-emerald-100 outline-none transition-all shadow-sm"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase mb-1.5 block ml-1">Code</label>
                                    <input
                                        value={form.code}
                                        onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                                        placeholder="SL"
                                        required
                                        className="w-full bg-white/50 border border-white/60 px-4 py-3 rounded-2xl text-sm font-black text-slate-700 focus:ring-4 focus:ring-emerald-100 outline-none transition-all shadow-sm text-center uppercase"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.is_paid}
                                        onChange={e => setForm({ ...form, is_paid: e.target.checked })}
                                        className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                                    />
                                    <span className="text-sm font-bold text-slate-600">Paid Leave</span>
                                </label>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-400">Color</span>
                                    <input
                                        type="color"
                                        value={form.color}
                                        onChange={e => setForm({ ...form, color: e.target.value })}
                                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-200 overflow-hidden"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full px-8 py-3.5 bg-slate-900 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2 transition-all duration-300"
                            >
                                <FiPlus size={18} /> Create Type
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* List Column */}
            <div className="lg:col-span-8">
                <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
                            <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl"><FiList size={20} /></div>
                            Leave Types
                        </h3>
                        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                            {types.length} Types
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <AnimatePresence>
                            {types.map(t => (
                                <motion.div
                                    layout
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    key={t.id}
                                    className={`group relative overflow-hidden rounded-[24px] border transition-all duration-300 ${!t.is_active
                                        ? 'bg-slate-50 border-slate-200 opacity-60 grayscale'
                                        : 'bg-white border-white/60 shadow-sm hover:shadow-xl hover:shadow-indigo-100/40 hover:-translate-y-1'
                                        }`}
                                >
                                    <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: t.color }}></div>

                                    <div className="p-6 pt-7">
                                        {t.is_active && (
                                            <button
                                                onClick={() => handleDeactivate(t.id)}
                                                className="absolute top-4 right-4 p-2 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                                            >
                                                <FiTrash2 size={18} />
                                            </button>
                                        )}

                                        <div className="flex items-start gap-5">
                                            <div
                                                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shrink-0"
                                                style={{ backgroundColor: t.color, boxShadow: `0 8px 20px -6px ${t.color}60` }}
                                            >
                                                {t.code}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h5 className="font-black text-slate-800 text-lg truncate">{t.name}</h5>
                                                <div className="flex gap-2 mt-2">
                                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide ${t.is_paid
                                                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                                        : 'bg-orange-50 text-orange-600 border border-orange-100'
                                                        }`}>
                                                        {t.is_paid ? 'Paid' : 'Unpaid'}
                                                    </span>
                                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide ${t.client_id
                                                        ? 'bg-purple-50 text-purple-600 border border-purple-100'
                                                        : 'bg-blue-50 text-blue-600 border border-blue-100'
                                                        }`}>
                                                        {t.client_id ? 'Client' : 'Global'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {types.length === 0 && (
                            <div className="col-span-full py-20 text-center bg-white/40 rounded-[24px] border border-dashed border-slate-300">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                                    <FiList size={32} />
                                </div>
                                <p className="text-slate-500 font-bold">No leave types defined.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Policy Tab Helper ---
const PolicyRow = ({ type, policy, onSave, weeklyOffRules, year }) => {
    const [draft, setDraft] = useState({
        entitlement_per_year: policy.entitlement_per_year || 0,
        carry_forward_max: policy.carry_forward_max || 0,
        allow_negative: policy.allow_negative || false,
        max_negative_balance: policy.max_negative_balance || 0,
        deduction_multiplier: policy.deduction_multiplier !== undefined ? policy.deduction_multiplier : 1.0
    });

    useEffect(() => {
        setDraft({
            entitlement_per_year: policy.entitlement_per_year || 0,
            carry_forward_max: policy.carry_forward_max || 0,
            allow_negative: policy.allow_negative || false,
            max_negative_balance: policy.max_negative_balance || 0,
            deduction_multiplier: policy.deduction_multiplier !== undefined ? policy.deduction_multiplier : 1.0
        });
    }, [policy]);

    const hasChanged =
        draft.entitlement_per_year != (policy.entitlement_per_year || 0) ||
        draft.carry_forward_max != (policy.carry_forward_max || 0) ||
        draft.allow_negative != (policy.allow_negative || false) ||
        draft.max_negative_balance != (policy.max_negative_balance || 0) ||
        draft.deduction_multiplier != (policy.deduction_multiplier !== undefined ? policy.deduction_multiplier : 1.0);

    const handleAutoCalculate = () => {
        if (!weeklyOffRules || weeklyOffRules.length === 0) {
            Swal.fire("Info", "No general weekly off rules found.", "info");
            return;
        }
        const offWeekdays = new Set(weeklyOffRules.map(r => parseInt(r.weekday)));
        let count = 0;
        const start = new Date(year, 0, 1);
        const end = new Date(year, 11, 31);
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const jsDay = d.getDay();
            const backendDay = jsDay === 0 ? 6 : jsDay - 1;
            if (offWeekdays.has(backendDay)) count++;
        }
        setDraft({ ...draft, entitlement_per_year: count });
    };

    return (
        <div className="bg-white/70 hover:bg-white border border-white/60 rounded-[24px] p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-100/30 transition-all flex flex-col md:flex-row gap-8 items-start md:items-center relative overflow-hidden group">
            {type.client_id && (
                <div className="absolute top-0 right-0 bg-purple-50 text-purple-600 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl border-l border-b border-purple-100">
                    {type.client_name || "Client"}
                </div>
            )}

            <div className="w-56 shrink-0 flex items-center gap-4">
                <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-lg shrink-0"
                    style={{ backgroundColor: type.color, boxShadow: `0 8px 20px -4px ${type.color}50` }}
                >
                    {type.code}
                </div>
                <div>
                    <h5 className="font-black text-slate-800 text-lg leading-tight">{type.name}</h5>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mt-1 inline-block ${type.is_paid ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                        {type.is_paid ? "Full Pay" : "Unpaid"}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 flex-1 w-full">
                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        Yearly Quota
                        <button onClick={handleAutoCalculate} className="text-blue-500 hover:text-blue-700 transition-colors bg-blue-50 p-1 rounded-full">
                            <FiClock size={10} />
                        </button>
                    </label>
                    <div className="relative group/input">
                        <input
                            type="number"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-100 outline-none transition-all group-hover/input:bg-white"
                            value={draft.entitlement_per_year}
                            onChange={e => setDraft({ ...draft, entitlement_per_year: e.target.value })}
                        />
                        <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">days</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Carry Fwd Max</label>
                    <input
                        type="number"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-100 outline-none transition-all hover:bg-white"
                        value={draft.carry_forward_max}
                        onChange={e => setDraft({ ...draft, carry_forward_max: e.target.value })}
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Negative Bal</label>
                    <div className="flex items-center gap-3 h-[38px]">
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={draft.allow_negative} onChange={e => setDraft({ ...draft, allow_negative: e.target.checked })} className="sr-only peer" />
                            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div>
                        </label>
                        {draft.allow_negative ? (
                            <input
                                type="number" placeholder="Max"
                                className="w-20 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-100 outline-none"
                                value={draft.max_negative_balance}
                                onChange={e => setDraft({ ...draft, max_negative_balance: e.target.value })}
                            />
                        ) : <span className="text-xs font-bold text-slate-300">Off</span>}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">LOP Factor</label>
                    <div className="flex items-center gap-2 h-[38px] bg-slate-50 border border-slate-200 rounded-xl px-3">
                        <span className="text-xs font-black text-rose-400">x</span>
                        <input
                            type="number" step="0.1"
                            className="w-full bg-transparent border-none text-center text-sm font-black text-slate-700 focus:ring-0 outline-none"
                            value={draft.deduction_multiplier}
                            onChange={e => setDraft({ ...draft, deduction_multiplier: e.target.value })}
                        />
                    </div>
                </div>
            </div>

            <div className="absolute bottom-6 right-6 md:static md:flex md:justify-center w-12">
                <AnimatePresence>
                    {hasChanged && (
                        <motion.button
                            initial={{ scale: 0, rotate: 45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}
                            onClick={() => onSave(type.id, draft)}
                            className="bg-slate-900 text-white p-3 rounded-xl shadow-lg shadow-slate-900/20 transition-all hover:scale-110 hover:bg-black"
                            title="Save Changes"
                        >
                            <FiSave size={18} />
                        </motion.button>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

// --- Policies Tab ---
const PoliciesTab = ({ selectedCompany, selectedClient, clients }) => {
    const [policies, setPolicies] = useState([]);
    const [types, setTypes] = useState([]);
    const [weeklyOffRules, setWeeklyOffRules] = useState([]);
    const [year, setYear] = useState(new Date().getFullYear());

    const fetchData = async () => {
        if (!selectedCompany) return;
        let typesUrl = `/api/v1/leave/types?company_id=${selectedCompany}`;
        if (selectedClient) typesUrl += `&client_id=${selectedClient}`;
        let policiesUrl = `/api/v1/leave/policies?company_id=${selectedCompany}&year=${year}`;
        if (selectedClient) policiesUrl += `&client_id=${selectedClient}`;
        let rulesUrl = `/api/v1/weekly-offs?company_id=${selectedCompany}`;

        try {
            const [typesRes, policiesRes, rulesRes] = await Promise.all([
                Api.get(typesUrl), Api.get(policiesUrl), Api.get(rulesUrl)
            ]);
            const enrichedTypes = (typesRes.data?.data || []).map(t => ({
                ...t,
                client_name: t.client_id ? clients.find(c => c.id === t.client_id)?.name : null
            }));
            setTypes(enrichedTypes);
            setPolicies(policiesRes.data || []);
            setWeeklyOffRules(rulesRes.data?.data || []);
        } catch (e) { console.error(e); }
    };

    useEffect(() => { fetchData(); }, [selectedCompany, selectedClient, year]);

    const handleSavePolicy = async (typeId, policyData) => {
        const targetClientId = selectedClient ? parseInt(selectedClient) : null;
        const existing = policies.find(p => p.leave_type_id === typeId && p.client_id === targetClientId);
        try {
            if (existing) {
                await Api.put(`/api/v1/leave/policies/${existing.id}`, policyData);
            } else {
                await Api.post("/api/v1/leave/policies", {
                    company_id: selectedCompany,
                    client_id: selectedClient || null,
                    leave_type_id: typeId,
                    year: year,
                    ...policyData
                });
            }
            Swal.fire({ icon: 'success', title: 'Updated', toast: true, position: 'bottom-end', showConfirmButton: false, timer: 1000 });
            fetchData();
        } catch (e) { Swal.fire("Error", "Failed to save policy", "error"); }
    };

    const effectiveRules = weeklyOffRules.filter(r => {
        if (r.department_id || r.designation_id || r.location_id) return false;
        return selectedClient ? (r.client_id === Number(selectedClient) || r.client_id === null) : r.client_id === null;
    });

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center bg-white/60 backdrop-blur-xl border border-white/60 p-6 rounded-[24px] shadow-sm">
                <div className="flex items-center gap-4 mb-4 md:mb-0">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                        <FiSettings size={24} />
                    </div>
                    <div>
                        <h4 className="font-black text-slate-800 text-lg">Policy Context</h4>
                        <div className="flex items-center gap-2 mt-1">
                            {selectedClient ? (
                                <span className="bg-purple-50 text-purple-600 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border border-purple-100">Client Specific</span>
                            ) : (
                                <span className="bg-blue-50 text-blue-600 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border border-blue-100">Company Defaults</span>
                            )}
                            <span className="text-slate-400 text-xs font-medium">{selectedClient ? "Overrides applied" : "Global settings"}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-xl border border-slate-200">
                    <label className="text-[10px] font-bold text-slate-400 uppercase px-2">Year</label>
                    <input
                        type="number"
                        value={year}
                        onChange={e => setYear(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-bold w-20 text-center text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                </div>
            </div>

            <div className="space-y-4">
                {types.map(t => {
                    const targetClientId = selectedClient ? parseInt(selectedClient) : null;
                    const pol = policies.find(p => p.leave_type_id === t.id && p.client_id === targetClientId) || {};
                    return (
                        <PolicyRow
                            key={t.id}
                            type={t}
                            policy={pol}
                            onSave={handleSavePolicy}
                            weeklyOffRules={effectiveRules}
                            year={year}
                        />
                    );
                })}
                {types.length === 0 && (
                    <div className="text-center py-20 bg-white/40 rounded-[24px] border border-dashed border-slate-300">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                            <FiList size={32} />
                        </div>
                        <p className="text-slate-500 font-bold">No leave types found.</p>
                        <p className="text-slate-400 text-sm mt-1">Create leave types in the previous tab to configure policies.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Main Modal ---
export default function LeaveSettings({ onClose }) {
    const [activeTab, setActiveTab] = useState("holidays");
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState("");
    const [clients, setClients] = useState([]);
    const [selectedClient, setSelectedClient] = useState("");

    useEffect(() => {
        Api.get("/api/v1/master/companies").then(res => setCompanies(res.data?.data || [])).catch(console.error);
    }, []);

    useEffect(() => {
        if (!selectedCompany) { setClients([]); setSelectedClient(""); return; }
        Api.get(`/api/v1/clients?company_id=${selectedCompany}`).then(res => setClients(res.data?.data || [])).catch(console.error);
    }, [selectedCompany]);

    const tabs = [
        { id: "holidays", label: "Holiday Calendar", icon: <FiCalendar /> },
        { id: "weeklyoffs", label: "Weekly Offs", icon: <FiClock /> },
        { id: "types", label: "Leave Types", icon: <FiList /> },
        { id: "policies", label: "Policies", icon: <FiCheckCircle /> },
    ];

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            >
                <div className="absolute inset-0" onClick={onClose}></div>
                <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
                    className="bg-[#F8FAFC] w-full max-w-6xl rounded-[40px] shadow-2xl max-h-[90vh] h-full flex flex-col overflow-hidden relative z-10 border border-white/60"
                >
                    {/* Header */}
                    <div className="p-8 bg-white border-b border-slate-100 flex justify-between items-start shrink-0 relative overflow-hidden">
                        <div className="relative z-10 flex flex-col md:flex-row gap-6 items-start md:items-center w-full">
                            <div className="p-4 bg-indigo-50 rounded-[20px] border border-indigo-100">
                                <FiSettings size={32} className="text-indigo-600" />
                            </div>
                            <div className="flex-1 space-y-4 w-full">
                                <div>
                                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Configuration Hub</h2>
                                    <p className="text-slate-500 font-medium text-sm">Manage holidays, leave types, and accrual policies.</p>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                    <div className="relative">
                                        <select
                                            value={selectedCompany}
                                            onChange={e => setSelectedCompany(e.target.value)}
                                            className="appearance-none bg-slate-50 border border-slate-200 hover:border-indigo-300 text-slate-700 pl-4 pr-10 py-3 rounded-xl text-sm font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all w-64 cursor-pointer"
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                    </div>
                                    <div className="relative">
                                        <select
                                            value={selectedClient}
                                            onChange={e => setSelectedClient(e.target.value)}
                                            disabled={!selectedCompany}
                                            className="appearance-none bg-slate-50 border border-slate-200 hover:border-purple-300 text-slate-700 pl-4 pr-10 py-3 rounded-xl text-sm font-bold focus:ring-4 focus:ring-purple-100 outline-none transition-all w-64 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <option value="">Global (All Clients)</option>
                                            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                                    </div>
                                </div>
                            </div>
                            <button onClick={onClose} className="p-3 bg-slate-50 hover:bg-slate-100 rounded-full transition-all text-slate-400 hover:text-slate-600">
                                <FiX size={24} />
                            </button>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="px-8 bg-white border-b border-slate-100 shadow-sm z-10">
                        <div className="flex space-x-1 overflow-x-auto pb-1 custom-scrollbar">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`relative py-4 px-6 text-sm font-bold transition-all flex items-center gap-2 rounded-t-lg ${activeTab === tab.id ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                                >
                                    {tab.icon} {tab.label}
                                    {activeTab === tab.id && <motion.div layoutId="activeTabModal" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 overflow-y-auto p-8 relative bg-[#F8FAFC]">
                        {/* Ambient Background */}
                        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                            <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-100/40 rounded-full blur-[100px]" />
                            <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-100/40 rounded-full blur-[100px]" />
                        </div>

                        {!selectedCompany ? (
                            <div className="flex flex-col items-center justify-center h-full text-center p-10 opacity-60 relative z-10">
                                <div className="w-24 h-24 bg-slate-100 rounded-[32px] flex items-center justify-center mb-6 text-slate-300">
                                    <FiSettings size={40} />
                                </div>
                                <h3 className="text-xl font-black text-slate-800">Select Organization</h3>
                                <p className="text-slate-500 font-medium mt-2">Please select a company above to configure settings.</p>
                            </div>
                        ) : (
                            <div className="relative z-10 h-full">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeTab}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.2 }}
                                        className="h-full"
                                    >
                                        {activeTab === "holidays" && <HolidayTab selectedCompany={selectedCompany} selectedClient={selectedClient} />}
                                        {activeTab === "weeklyoffs" && <WeeklyOffTab selectedCompany={selectedCompany} selectedClient={selectedClient} />}
                                        {activeTab === "types" && <LeaveTypesTab selectedCompany={selectedCompany} selectedClient={selectedClient} />}
                                        {activeTab === "policies" && <PoliciesTab selectedCompany={selectedCompany} selectedClient={selectedClient} clients={clients} />}
                                    </motion.div>
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}