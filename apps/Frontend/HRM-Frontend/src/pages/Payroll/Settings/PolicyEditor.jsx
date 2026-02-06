import React, { useState, useEffect } from "react";
import Api from "../../../Api";
import { FiSave, FiDownload, FiCheckCircle, FiDollarSign, FiPercent, FiBriefcase, FiShield, FiTrendingUp, FiActivity, FiLayers } from "react-icons/fi";
import Swal from "sweetalert2";

// --- Sub-Components (Moved Outside to prevent re-render focus loss) ---

const GlassInput = ({ label, value, onChange, type = "number", prefix, suffix, className = "" }) => (
    <div className={`group ${className}`}>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 ml-1">{label}</label>
        <div className="relative flex items-center bg-white/50 rounded-xl border border-slate-200 group-focus-within:ring-2 group-focus-within:ring-indigo-400/50 group-focus-within:border-indigo-400 transition-all shadow-sm backdrop-blur-sm group-hover:bg-white/80">
            {prefix && <span className="pl-3 text-slate-400 font-bold">{prefix}</span>}
            <input
                type={type}
                value={value}
                onChange={onChange}
                className="w-full bg-transparent border-none text-slate-800 font-bold placeholder-slate-400 focus:ring-0 py-3 px-3"
                onWheel={(e) => e.target.blur()} // Prevent accidental scroll changes
            />
            {suffix && <span className="pr-3 text-slate-400 text-xs font-bold uppercase">{suffix}</span>}
        </div>
    </div>
);

const Toggle = ({ label, checked, onChange }) => (
    <div className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-white/30 transition-colors">
        <span className="text-sm font-bold text-slate-700">{label}</span>
        <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
            <div className="w-12 h-7 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-indigo-500 peer-checked:to-purple-600 shadow-inner"></div>
        </label>
    </div>
);

const PolicyEditor = ({ company, client, department, designation }) => {
    const [loading, setLoading] = useState(false);
    const [settingId, setSettingId] = useState(null);
    const [templates, setTemplates] = useState([]);

    // OT Rate State (Designation Property)
    const [otRate, setOtRate] = useState(0);

    // Rule State
    const [rules, setRules] = useState({
        basic_amount: 0,
        special_allowance_amount: 0,
        hra_percentage: 5,
        bonus_percentage: 8.33,
        lww_percentage: 5,
        other_allowance_amount: 0,
        pf_enabled: true,
        pf_employee_contribution: 12,
        pf_employer_contribution: 12,
        esi_enabled: true,
        esi_employee_contribution: 0.75,
        esi_employer_contribution: 3.25,
        pt_enabled: true,
        lwf_enabled: true,
        lwf_amount: 0,

        canteen_deduction: 0,
        site_allowance_amount: 0,
        traveling_allowance_amount: 0
    });

    useEffect(() => {
        fetchSettings();
        fetchTemplates();
        setOtRate(designation.ot_rate || 0);
    }, [company.id, client.id, department.id, designation.id]);

    const fetchTemplates = async () => {
        try {
            const res = await Api.get("/api/v1/payroll/templates");
            if (res.data.success) {
                setTemplates(res.data.data);
            }
        } catch (err) {
            console.error("Failed to load templates", err);
        }
    };

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const res = await Api.get("/api/v1/payroll/settings", {
                params: {
                    company_id: company.id,
                    client_id: client.id,
                    department_id: department.id,
                    designation_id: designation.id
                }
            });

            if (res.data.success && res.data.data) {
                const data = res.data.data;
                setSettingId(data.id);
                if (data.rules) {
                    setRules({ ...rules, ...data.rules });
                }
            } else {
                setSettingId(null);
                setRules({
                    basic_amount: 0,
                    special_allowance_amount: 0,
                    hra_percentage: 5,
                    bonus_percentage: 8.33,
                    lww_percentage: 5,
                    other_allowance_amount: 0,
                    pf_enabled: true,
                    pf_employee_contribution: 12,
                    pf_employer_contribution: 12,
                    esi_enabled: true,
                    esi_employee_contribution: 0.75,
                    esi_employer_contribution: 3.25,
                    pt_enabled: true,
                    lwf_enabled: true,
                    lwf_amount: 0,

                    canteen_deduction: 0,
                    site_allowance_amount: 0,
                    traveling_allowance_amount: 0
                });
            }
        } catch (err) {
            console.error("Failed to load settings", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            // Convert to numbers before saving
            const safeRules = Object.fromEntries(
                Object.entries(rules).map(([k, v]) => [k, typeof v === 'boolean' ? v : (v === '' ? 0 : parseFloat(v))])
            );

            const payload = {
                company_id: company.id,
                client_id: client.id,
                department_id: department.id,
                designation_id: designation.id,
                rules: safeRules
            };
            const res = await Api.post("/api/v1/payroll/settings", payload);
            if (res.data.success) {
                // Also update Designation OT Rate
                await Api.put(`/api/v1/master/designations/${designation.id}`, { ot_rate: parseFloat(otRate) || 0 });

                setSettingId(res.data.data.id);
                Swal.fire("Saved!", "Payroll policies updated successfully.", "success");
            }
        } catch (err) {
            Swal.fire("Error", "Failed to save settings.", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleSaveTemplate = async () => {
        const { value: name } = await Swal.fire({
            title: 'Save as Template',
            input: 'text',
            inputLabel: 'Template Name',
            inputPlaceholder: 'e.g., Standard Pune Structure',
            showCancelButton: true,
            inputValidator: (value) => {
                if (!value) return 'You need to write something!'
            },
            customClass: {
                popup: 'glass-card bg-white/95 rounded-2xl shadow-2xl border border-slate-100',
                input: 'bg-slate-50 border-slate-200 text-slate-800 rounded-xl focus:ring-indigo-500'
            }
        });

        if (name) {
            try {
                const res = await Api.post("/api/v1/payroll/templates", {
                    name,
                    description: "Created from policy editor",
                    rules: rules
                });
                if (res.data.success) {
                    Swal.fire("Created!", "Template saved.", "success");
                    fetchTemplates();
                }
            } catch (err) {
                Swal.fire("Error", "Failed to create template", "error");
            }
        }
    };

    const loadTemplate = (templateId) => {
        const tpl = templates.find(t => t.id === parseInt(templateId));
        if (tpl) {
            setRules({ ...rules, ...tpl.rules });
            Swal.fire({
                title: "Template Loaded",
                text: "Settings updated from template. Click Save to apply.",
                icon: "info",
                timer: 2000,
                showConfirmButton: false
            });
        }
    };

    // Keep values as strings/raw during editing to prevent cursor jumping or "0" blocking backspace
    const handleChange = (field, value) => {
        setRules(prev => ({ ...prev, [field]: value }));
    };

    if (loading && !rules) return <div className="text-white">Loading editor...</div>;

    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">

            {/* Header Card */}
            <div className="glass-card p-8 rounded-[32px] border-white/60 shadow-xl shadow-slate-100/50 mb-8 relative overflow-hidden bg-white/40 backdrop-blur-xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                    <div>
                        <div className="flex items-center space-x-2 text-sm font-bold text-indigo-600 mb-2 uppercase tracking-wide">
                            <FiBriefcase className="w-4 h-4" />
                            <span>Active Configuration</span>
                        </div>
                        <h2 className="text-3xl font-black text-slate-800 tracking-tight">
                            {designation.name} <span className="text-slate-400 font-medium text-xl">at {department.name}</span>
                        </h2>
                    </div>

                    <div className="flex items-center space-x-3 bg-white/50 p-2 rounded-2xl border border-white/60 shadow-sm backdrop-blur-md">
                        <select
                            className="bg-transparent border-none text-sm font-bold text-slate-600 focus:ring-0 cursor-pointer min-w-[150px]"
                            onChange={(e) => loadTemplate(e.target.value)}
                            defaultValue=""
                        >
                            <option value="" disabled>Load Template...</option>
                            {templates.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                        <button
                            onClick={handleSaveTemplate}
                            className="p-3 bg-white rounded-xl text-slate-500 hover:text-indigo-600 shadow-sm hover:shadow-md transition-all"
                            title="Save as Template"
                        >
                            <FiDownload className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Bento Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                {/* EARNINGS COLUMN (Span 7) */}
                <div className="lg:col-span-7 space-y-8">
                    <div className="glass-card p-8 rounded-[32px] border-white/60 shadow-lg shadow-slate-100/50 h-full relative overflow-hidden bg-white/60 backdrop-blur-xl">
                        <div className="absolute top-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl -ml-24 -mt-24 pointer-events-none"></div>

                        <div className="flex items-center space-x-4 mb-8 relative z-10">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-200">
                                <FiTrendingUp size={24} />
                            </div>
                            <h3 className="text-2xl font-black text-slate-800">Earnings Structure</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                            <GlassInput
                                label="Basic Salary"
                                value={rules.basic_amount}
                                onChange={(e) => handleChange("basic_amount", e.target.value)}
                                prefix={<FiDollarSign />}
                                className="col-span-2"
                            />

                            <GlassInput
                                label="Special Allowance"
                                value={rules.special_allowance_amount}
                                onChange={(e) => handleChange("special_allowance_amount", e.target.value)}
                                prefix={<FiDollarSign />}
                            />

                            <GlassInput
                                label="Site Allowance"
                                value={rules.site_allowance_amount}
                                onChange={(e) => handleChange("site_allowance_amount", e.target.value)}
                                prefix={<FiDollarSign />}
                            />

                            <GlassInput
                                label="Traveling Allowance"
                                value={rules.traveling_allowance_amount}
                                onChange={(e) => handleChange("traveling_allowance_amount", e.target.value)}
                                prefix={<FiDollarSign />}
                            />

                            <GlassInput
                                label="HRA Percentage"
                                value={rules.hra_percentage}
                                onChange={(e) => handleChange("hra_percentage", e.target.value)}
                                suffix={<FiPercent />}
                            />

                            <GlassInput
                                label="Bonus Percentage"
                                value={rules.bonus_percentage}
                                onChange={(e) => handleChange("bonus_percentage", e.target.value)}
                                suffix={<FiPercent />}
                            />

                            <GlassInput
                                label="LWW Percentage"
                                value={rules.lww_percentage}
                                onChange={(e) => handleChange("lww_percentage", e.target.value)}
                                suffix={<FiPercent />}
                            />

                            <GlassInput
                                label="Overtime Rate (Per Hour)"
                                value={otRate}
                                onChange={(e) => setOtRate(e.target.value)}
                                prefix={<FiDollarSign />}
                                className="bg-amber-50/50 rounded-xl"
                            />

                            <div className="col-span-2 pt-6 border-t border-slate-100">
                                <GlassInput
                                    label="Other / Fixed Allowance"
                                    value={rules.other_allowance_amount}
                                    onChange={(e) => handleChange("other_allowance_amount", e.target.value)}
                                    prefix={<FiDollarSign />}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* DEDUCTIONS & COMPLIANCE COLUMN (Span 5) */}
                <div className="lg:col-span-5 space-y-8">

                    {/* PF Card */}
                    <div className="glass-card p-8 rounded-[32px] border-white/60 shadow-lg shadow-slate-100/50 relative overflow-hidden bg-white/60 backdrop-blur-xl">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                        <div className="flex items-center space-x-4 mb-6 relative z-10">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-200">
                                <FiShield size={24} />
                            </div>
                            <h3 className="text-2xl font-black text-slate-800">Provident Fund</h3>
                        </div>

                        <div className="relative z-10">
                            <Toggle label="Enable PF Deduction" checked={rules.pf_enabled} onChange={(v) => handleChange("pf_enabled", v)} />

                            {rules.pf_enabled && (
                                <div className="grid grid-cols-2 gap-4 mt-6 animate-in fade-in slide-in-from-top-2">
                                    <GlassInput
                                        label="Employee %"
                                        value={rules.pf_employee_contribution}
                                        onChange={(e) => handleChange("pf_employee_contribution", e.target.value)}
                                        suffix="%"
                                    />
                                    <GlassInput
                                        label="Employer %"
                                        value={rules.pf_employer_contribution}
                                        onChange={(e) => handleChange("pf_employer_contribution", e.target.value)}
                                        suffix="%"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ESIC & Other Card */}
                    <div className="glass-card p-8 rounded-[32px] border-white/60 shadow-lg shadow-slate-100/50 relative overflow-hidden bg-white/60 backdrop-blur-xl">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                        <div className="flex items-center space-x-4 mb-6 relative z-10">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-lg shadow-violet-200">
                                <FiActivity size={24} />
                            </div>
                            <h3 className="text-2xl font-black text-slate-800">Compliance</h3>
                        </div>

                        <div className="space-y-4 relative z-10">
                            <Toggle label="Enable ESIC" checked={rules.esi_enabled} onChange={(v) => handleChange("esi_enabled", v)} />

                            {rules.esi_enabled && (
                                <div className="grid grid-cols-2 gap-4 pl-4 border-l-2 border-violet-200 mb-6">
                                    <GlassInput
                                        label="Employee %"
                                        value={rules.esi_employee_contribution}
                                        onChange={(e) => handleChange("esi_employee_contribution", e.target.value)}
                                    />
                                    <GlassInput
                                        label="Employer %"
                                        value={rules.esi_employer_contribution}
                                        onChange={(e) => handleChange("esi_employer_contribution", e.target.value)}
                                    />
                                </div>
                            )}

                            <div className="h-px bg-slate-100 my-6"></div>

                            <Toggle label="Professional Tax (PT)" checked={rules.pt_enabled} onChange={(v) => handleChange("pt_enabled", v)} />
                            <Toggle label="Labour Welfare Fund (LWF)" checked={rules.lwf_enabled} onChange={(v) => handleChange("lwf_enabled", v)} />

                            {rules.lwf_enabled && (
                                <div className="mt-4">
                                    <GlassInput
                                        label="LWF Amount"
                                        value={rules.lwf_amount}
                                        onChange={(e) => handleChange("lwf_amount", e.target.value)}
                                        prefix="₹"
                                    />
                                </div>
                            )}

                            <div className="mt-6 pt-6 border-t border-slate-100">
                                <GlassInput
                                    label="Canteen / Other Deduction"
                                    value={rules.canteen_deduction}
                                    onChange={(e) => handleChange("canteen_deduction", e.target.value)}
                                    prefix="₹"
                                />
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Bottom Floating Action Bar */}
            <div className="fixed bottom-8 right-8 z-50">
                <button
                    onClick={handleSave}
                    disabled={loading}
                    className="flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl shadow-xl shadow-indigo-200 hover:shadow-2xl hover:shadow-indigo-300 hover:-translate-y-1 transition-all transform font-bold text-lg disabled:opacity-70 disabled:scale-100"
                >
                    {loading ? "Saving..." : <><FiCheckCircle className="mr-3" /> Save Changes</>}
                </button>
            </div>
        </div>
    );
};

export default PolicyEditor;
