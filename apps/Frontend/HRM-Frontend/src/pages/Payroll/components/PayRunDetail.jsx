import React, { useMemo, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
    FiChevronLeft, FiRefreshCw, FiTrash2, FiDownload, FiUsers, FiSearch,
    FiPrinter, FiPieChart, FiTrendingUp, FiActivity, FiDollarSign, FiEdit3, FiSave,
    FiChevronDown, FiFileText, FiFile
} from "react-icons/fi";
import {
    Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';
import Api from "../../../Api";
import Swal from "sweetalert2";
import * as XLSX from 'xlsx';

const PayRunDetail = ({
    selectedPayRun,
    payrollData,
    loading,
    processing,
    searchTerm,
    setSearchTerm,
    handleBackToList,
    handleRecalculate,
    handleDeletePayRun,
    handleExportCSV,
    handleViewEmployee,
    getStatusBadge,
    formatCurrency,
    totals: propTotals,
    onDataChange
}) => {
    // --- Editable State ---
    const [localData, setLocalData] = useState([]);
    const [editedRows, setEditedRows] = useState(new Set());
    const [saving, setSaving] = useState(false);
    const [showExportDropdown, setShowExportDropdown] = useState(false);

    // Get current user from JWT (inline decode without library)
    const currentUser = useMemo(() => {
        try {
            const tokens = JSON.parse(localStorage.getItem("authTokens") || "{}");
            if (tokens?.access) {
                const payload = tokens.access.split('.')[1];
                const decoded = JSON.parse(atob(payload));
                return decoded.username || decoded.email || decoded.sub || "HR";
            }
        } catch { }
        return "HR";
    }, []);

    // Sync local data when payrollData changes
    useEffect(() => {
        setLocalData(payrollData.map(item => ({ ...item })));
        setEditedRows(new Set());
    }, [payrollData]);

    // --- Recalculate Totals from Local Data ---
    const totals = useMemo(() => {
        return localData.reduce((acc, item) => ({
            gross: acc.gross + (parseFloat(item.gross) || 0),
            deductions: acc.deductions + (parseFloat(item.deductions) || 0),
            net: acc.net + (parseFloat(item.net) || 0),
        }), { gross: 0, deductions: 0, net: 0 });
    }, [localData]);

    // --- Export Handler (Excel/CSV) ---
    const handleExport = useCallback((format = 'xlsx') => {
        try {
            console.log(`Starting ${format} export...`);
            if (!localData || localData.length === 0) {
                Swal.fire("Empty", "No data to export.", "warning");
                return;
            }

            const getComp = (item, code) => {
                const comp = item.components?.find(c => c.code === code);
                return comp ? parseFloat(comp.amount) || 0 : 0;
            };

            const data = localData.map((item, idx) => {
                const basic = getComp(item, 'BASIC');
                const hra = getComp(item, 'HRA');
                const ot = getComp(item, 'OT');
                const gross = parseFloat(item.gross) || 0;
                const allowances = Math.max(0, gross - basic - hra - ot);

                return {
                    "Sr.No": idx + 1,
                    "Emp Code": item.employee_code || "",
                    "Name": item.employee_name || "",
                    "Paid Days": item.paid_days || 0,
                    "Present": item.present_days || 0,
                    "LOP": item.lop_days || 0,
                    "Basic": basic,
                    "HRA": hra,
                    "Allowances": allowances,
                    "OT Amt": ot,
                    "Gross": gross,
                    "PF": item.pf || 0,
                    "ESI": item.esi || 0,
                    "PT": item.pt || 0,
                    "Total Deductions": item.deductions || 0,
                    "Net Salary": item.net || 0
                };
            });

            // Add Totals Row
            data.push({
                "Sr.No": "", "Emp Code": "", "Name": "GRAND TOTAL",
                "Paid Days": "", "Present": "", "LOP": "",
                "Basic": "", "HRA": "", "Allowances": "", "OT Amt": "",
                "Gross": totals.gross,
                "PF": "", "ESI": "", "PT": "",
                "Total Deductions": totals.deductions,
                "Net Salary": totals.net
            });

            console.log("Creating worksheet...");
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Payroll Summary");

            // Column Widths
            const wscols = [
                { wch: 8 }, { wch: 15 }, { wch: 30 }, { wch: 12 }, { wch: 12 }, { wch: 10 },
                { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 18 },
                { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 18 }
            ];
            ws['!cols'] = wscols;

            const fileName = `Payroll_${selectedPayRun?.run_name || 'Export'}_${new Date().toISOString().split('T')[0]}`;

            console.log(`Writing file: ${fileName}.${format}`);
            if (format === 'csv') {
                XLSX.writeFile(wb, `${fileName}.csv`, { bookType: 'csv' });
            } else {
                XLSX.writeFile(wb, `${fileName}.xlsx`, { bookType: 'xlsx' });
            }

            setShowExportDropdown(false);
            Swal.fire({
                icon: 'success',
                title: 'Export Success',
                text: `File downloaded as ${format.toUpperCase()}`,
                timer: 1500,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        } catch (error) {
            console.error("Export error:", error);
            Swal.fire("Export Failed", error.message, "error");
        }
    }, [localData, totals, selectedPayRun]);

    // --- Handle Field Edit ---
    const handleFieldChange = useCallback((itemId, field, value) => {
        setLocalData(prev => prev.map(item => {
            if (item.id !== itemId) return item;

            // Clone the item
            const updated = { ...item };
            const numValue = parseFloat(value) || 0;

            // Helper to get/set component values
            const getComp = (code) => {
                const comp = updated.components?.find(c => c.code === code);
                return comp ? parseFloat(comp.amount) || 0 : 0;
            };
            const setComp = (code, amt) => {
                if (!updated.components) updated.components = [];
                const existing = updated.components.find(c => c.code === code);
                if (existing) existing.amount = amt;
                else updated.components.push({ code, amount: amt });
            };

            // Get current values
            let basic = getComp('BASIC');
            let hra = getComp('HRA');
            let ot = getComp('OT');
            let pf = parseFloat(updated.pf) || 0;
            let esi = parseFloat(updated.esi) || 0;
            let pt = parseFloat(updated.pt) || 0;

            // Current allowances = gross - basic - hra - ot
            let currentGross = parseFloat(updated.gross) || 0;
            let allowances = Math.max(0, currentGross - basic - hra - ot);

            // Apply the edit
            switch (field) {
                case 'basic':
                    basic = numValue;
                    setComp('BASIC', numValue);
                    break;
                case 'hra':
                    hra = numValue;
                    setComp('HRA', numValue);
                    break;
                case 'ot':
                    ot = numValue;
                    setComp('OT', numValue);
                    break;
                case 'allowances':
                    allowances = numValue;
                    break;
                case 'pf':
                    pf = numValue;
                    updated.pf = numValue;
                    break;
                case 'esi':
                    esi = numValue;
                    updated.esi = numValue;
                    break;
                case 'pt':
                    pt = numValue;
                    updated.pt = numValue;
                    break;
                case 'paid_days':
                    updated.paid_days = numValue;
                    break;
                default:
                    break;
            }

            // Recalculate Gross = Basic + HRA + Allowances + OT
            updated.gross = basic + hra + allowances + ot;

            // Recalculate Deductions = PF + ESI + PT
            updated.deductions = pf + esi + pt;

            // Recalculate Net = Gross - Deductions
            updated.net = updated.gross - updated.deductions;

            // Mark as edited
            updated.edited_by = currentUser;
            updated.edited_at = new Date().toISOString();

            return updated;
        }));
        setEditedRows(prev => new Set(prev).add(itemId));
    }, [currentUser]);

    // --- Save Changes ---
    const handleSaveChanges = async () => {
        if (editedRows.size === 0) return;
        setSaving(true);
        try {
            const editedItems = localData.filter(item => editedRows.has(item.id));
            for (const item of editedItems) {
                await Api.put(`/api/v1/pay-runs/${selectedPayRun.id}/items/${item.id}`, {
                    gross: item.gross,
                    deductions: item.deductions,
                    net: item.net,
                    pf: item.pf,
                    esi: item.esi,
                    pt: item.pt,
                    components: item.components,
                    edited_by: item.edited_by,
                    edited_at: item.edited_at
                });
            }
            Swal.fire({ icon: 'success', title: 'Saved!', text: `${editedRows.size} record(s) updated.`, timer: 2000, showConfirmButton: false });
            setEditedRows(new Set());
            if (onDataChange) onDataChange();
        } catch (err) {
            console.error(err);
            Swal.fire('Error', 'Failed to save changes.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // Filter Data
    const filteredPayrollData = useMemo(() => {
        return localData.filter(item =>
            item.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.employee_code?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [localData, searchTerm]);

    // Chart Data (Periwinkle & Soft Rose Theme)
    const distributionData = useMemo(() => {
        return [
            { name: 'Net Pay', value: totals.net, color: '#818cf8' }, // Indigo-400 (Periwinkle-ish)
            { name: 'Deductions', value: totals.deductions, color: '#fb7185' } // Rose-400
        ];
    }, [totals]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen bg-[#F0F4FF] p-4 md:p-8 font-sans text-slate-600 relative overflow-hidden selection:bg-indigo-200"
        >
            {/* CSS for custom scrollbar to match the theme */}
            <style>{`
                .liquid-scroll::-webkit-scrollbar {
                    width: 8px;
                    height: 8px;
                }
                .liquid-scroll::-webkit-scrollbar-track {
                    background: rgba(255, 255, 255, 0.4);
                    border-radius: 8px;
                }
                .liquid-scroll::-webkit-scrollbar-thumb {
                    background: rgba(165, 180, 252, 0.6);
                    border-radius: 8px;
                    border: 2px solid rgba(255, 255, 255, 0.8);
                }
                .liquid-scroll::-webkit-scrollbar-thumb:hover {
                    background: rgba(129, 140, 248, 0.8);
                }
            `}</style>

            {/* Background Ambience - Aurora Borealis Effect */}
            <div className="fixed top-[-20%] left-[-10%] w-[800px] h-[800px] bg-indigo-300/20 rounded-full blur-[150px] pointer-events-none mix-blend-multiply" />
            <div className="fixed bottom-[-20%] right-[-10%] w-[800px] h-[800px] bg-purple-300/20 rounded-full blur-[150px] pointer-events-none mix-blend-multiply" />
            <div className="fixed top-[20%] left-[30%] w-[400px] h-[400px] bg-blue-200/30 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 max-w-[1920px] mx-auto space-y-8">

                {/* Header Toolbar - Frosted Glass Bar */}
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 bg-white/40 backdrop-blur-3xl p-5 rounded-[2rem] border border-white/60 shadow-[0_8px_32px_0_rgba(31,38,135,0.05)] sticky top-4 z-50 transition-all hover:bg-white/50">
                    <div className="flex items-center gap-5">
                        <button onClick={handleBackToList} className="group p-3.5 bg-white/60 hover:bg-indigo-500 border border-white/80 hover:border-indigo-500 rounded-2xl text-slate-400 hover:text-white transition-all shadow-sm active:scale-95">
                            <FiChevronLeft size={24} className="group-hover:-translate-x-1 transition-transform" />
                        </button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-3xl font-black text-slate-800 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-700 to-slate-500">
                                    {selectedPayRun.run_name}
                                </h1>
                                <div className="scale-90 origin-left">
                                    {getStatusBadge(selectedPayRun.status)}
                                </div>
                            </div>
                            <div className="flex items-center gap-3 text-indigo-900/60 font-bold text-sm mt-1.5">
                                <span className="bg-indigo-100/50 text-indigo-600 px-3 py-1 rounded-lg border border-indigo-100/50 backdrop-blur-sm">
                                    {new Date(selectedPayRun.period_start).toLocaleDateString()} — {new Date(selectedPayRun.period_end).toLocaleDateString()}
                                </span>
                                <span className="w-1 h-1 rounded-full bg-indigo-300"></span>
                                <span>{payrollData.length} Records</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3 w-full md:w-auto">
                        {selectedPayRun.status !== 'locked' && (
                            <>
                                <button onClick={handleRecalculate} disabled={processing} className="px-5 py-3.5 bg-white/50 border border-white/60 rounded-2xl text-slate-600 hover:text-indigo-600 hover:bg-white/80 font-bold transition-all shadow-sm flex items-center gap-2 backdrop-blur-sm">
                                    <FiRefreshCw className={processing ? "animate-spin" : ""} /> Recalculate
                                </button>
                                <button onClick={handleDeletePayRun} className="px-5 py-3.5 bg-white/50 border border-white/60 rounded-2xl text-rose-400 hover:text-rose-600 hover:bg-rose-50/50 font-bold transition-all shadow-sm hover:shadow-rose-100/50 backdrop-blur-sm">
                                    <FiTrash2 size={20} />
                                </button>
                            </>
                        )}
                        <button onClick={() => window.print()} className="px-5 py-3.5 bg-white/50 border border-white/60 rounded-2xl text-slate-600 hover:text-indigo-600 hover:bg-white/80 font-bold transition-all shadow-sm backdrop-blur-sm">
                            <FiPrinter size={20} />
                        </button>
                        {/* Export Dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => setShowExportDropdown(!showExportDropdown)}
                                className="px-8 py-3.5 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-2xl shadow-lg hover:shadow-indigo-200/50 font-bold flex items-center gap-2 transition-all hover:-translate-y-0.5 active:translate-y-0"
                            >
                                <FiDownload /> Export <FiChevronDown className={`transition-transform ${showExportDropdown ? 'rotate-180' : ''}`} />
                            </button>
                            {showExportDropdown && (
                                <>
                                    {/* Invisible backdrop to close dropdown */}
                                    <div
                                        className="fixed inset-0 z-40"
                                        onClick={() => setShowExportDropdown(false)}
                                    />
                                    <div className="absolute right-0 mt-2 w-48 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/60 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <button
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleExport('csv');
                                            }}
                                            className="w-full px-5 py-3.5 text-left text-sm font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center gap-3 transition-colors"
                                        >
                                            <FiFileText size={18} className="text-emerald-500" /> Export as CSV
                                        </button>
                                        <button
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleExport('xlsx');
                                            }}
                                            className="w-full px-5 py-3.5 text-left text-sm font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center gap-3 transition-colors border-t border-slate-100"
                                        >
                                            <FiFile size={18} className="text-indigo-500" /> Export as Excel
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                        {/* Save Changes Button */}
                        {editedRows.size > 0 && selectedPayRun.status !== 'locked' && (
                            <button
                                onClick={handleSaveChanges}
                                disabled={saving}
                                className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-2xl shadow-lg hover:shadow-emerald-200/50 font-bold flex items-center gap-2 transition-all hover:-translate-y-0.5 active:translate-y-0 animate-pulse"
                            >
                                <FiSave className={saving ? "animate-spin" : ""} />
                                Save Changes ({editedRows.size})
                            </button>
                        )}
                    </div>
                </div>

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6">

                    {/* Hero Metric Card - Periwinkle Gradient */}
                    <div className="col-span-1 md:col-span-3 xl:col-span-1 bg-gradient-to-br from-indigo-400 via-indigo-500 to-purple-600 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-indigo-200/50 relative overflow-hidden group border border-white/20">
                        {/* Glass Gloss Effect */}
                        <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent pointer-events-none"></div>
                        <div className="absolute -right-10 -top-10 w-64 h-64 bg-white/20 rounded-full blur-3xl mix-blend-overlay group-hover:scale-110 transition-transform duration-700"></div>

                        <div className="relative z-10 flex flex-col h-full justify-between">
                            <div>
                                <div className="flex justify-between items-start mb-8">
                                    <div className="p-3.5 bg-white/20 rounded-2xl backdrop-blur-md border border-white/20 shadow-inner">
                                        <FiActivity size={24} className="text-white" />
                                    </div>
                                    <span className="bg-black/10 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest backdrop-blur-md border border-white/10 text-indigo-50">Total Outflow</span>
                                </div>

                                <h3 className="text-5xl font-black tracking-tighter tabular-nums drop-shadow-sm">{formatCurrency(totals.net)}</h3>
                                <p className="text-indigo-100 font-medium mt-2 opacity-90">Net Payable Amount</p>
                            </div>

                            <div className="mt-8 pt-6 border-t border-indigo-400/30 flex gap-6">
                                <div>
                                    <div className="text-[10px] text-indigo-200 font-black uppercase tracking-widest mb-1">Gross Pay</div>
                                    <div className="font-bold text-xl tabular-nums">{formatCurrency(totals.gross)}</div>
                                </div>
                                <div className="w-[1px] bg-indigo-400/30 h-10 self-center"></div>
                                <div>
                                    <div className="text-[10px] text-rose-200 font-black uppercase tracking-widest mb-1">Deductions</div>
                                    <div className="font-bold text-xl text-rose-100 tabular-nums">{formatCurrency(totals.deductions)}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Chart - Liquid Glass */}
                    <div className="bg-white/40 backdrop-blur-2xl border border-white/60 rounded-[2.5rem] p-6 shadow-sm flex flex-col justify-between hover:bg-white/50 transition-colors">
                        <div>
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                                <FiPieChart className="text-indigo-400" /> Cost Breakdown
                            </h4>
                            <div className="h-44 relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={distributionData}
                                            cx="50%" cy="50%"
                                            innerRadius={55} outerRadius={75}
                                            paddingAngle={8}
                                            dataKey="value"
                                            stroke="none"
                                            cornerRadius={6}
                                        >
                                            {distributionData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} style={{ filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.1))' }} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.8)', background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)', padding: '12px' }}
                                            itemStyle={{ fontWeight: 'bold', color: '#1e293b', fontSize: '12px' }}
                                            formatter={(value) => formatCurrency(value)}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-[10px] font-black text-slate-400 uppercase">Net</span>
                                    <span className="text-2xl font-black text-slate-700">{((totals.net / totals.gross) * 100).toFixed(0)}%</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stats Cards - Frosted Blocks */}
                    <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="bg-white/40 backdrop-blur-2xl border border-white/60 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:bg-white/60 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-200/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-indigo-300/40 transition-all"></div>
                            <div className="relative z-10">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-100 to-white text-indigo-500 flex items-center justify-center mb-6 shadow-sm border border-indigo-50">
                                    <FiDollarSign size={28} />
                                </div>
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Avg. Net Pay</p>
                                <h3 className="text-4xl font-black text-slate-700 mt-2 tabular-nums tracking-tight">
                                    {formatCurrency(payrollData.length > 0 ? totals.net / payrollData.length : 0)}
                                </h3>
                            </div>
                        </div>

                        <div className="bg-white/40 backdrop-blur-2xl border border-white/60 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl hover:bg-white/60 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-200/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-emerald-300/40 transition-all"></div>
                            <div className="relative z-10">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-100 to-white text-emerald-500 flex items-center justify-center mb-6 shadow-sm border border-emerald-50">
                                    <FiTrendingUp size={28} />
                                </div>
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Overtime Cost</p>
                                <h3 className="text-4xl font-black text-slate-700 mt-2 tabular-nums tracking-tight">
                                    {formatCurrency(payrollData.reduce((acc, curr) => acc + (parseFloat(curr.components?.find(c => c.code === 'OT')?.amount) || 0), 0))}
                                </h3>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Data Table - The Liquid Glass Spreadsheet */}
                <div className="bg-white/30 backdrop-blur-3xl border border-white/50 rounded-[3rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col relative z-0 ring-1 ring-white/40">

                    {/* Top Gloss Shine */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/80 to-transparent opacity-50 z-50"></div>

                    {/* Table Header Bar */}
                    <div className="px-8 py-6 border-b border-white/30 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gradient-to-r from-white/40 via-white/20 to-indigo-50/10">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/60 rounded-2xl shadow-sm border border-white/50 text-indigo-500 backdrop-blur-md">
                                <FiUsers size={24} />
                            </div>
                            <div>
                                <h3 className="font-black text-xl text-slate-700 tracking-tight">Payroll Sheet</h3>
                                <p className="text-indigo-400/80 text-xs font-bold uppercase tracking-widest">{filteredPayrollData.length} Employees</p>
                            </div>
                        </div>

                        <div className="relative group w-full sm:w-96">
                            <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
                            <input
                                type="text"
                                placeholder="Search by name or ID..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-14 pr-6 py-4 bg-white/40 border border-white/60 rounded-2xl font-bold text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-200/30 focus:border-indigo-300/50 transition-all shadow-inner backdrop-blur-sm"
                            />
                        </div>
                    </div>

                    {/* Spreadsheet Container */}
                    <div className="overflow-auto flex-1 max-h-[60vh] relative liquid-scroll">
                        <table className="w-full text-sm border-separate border-spacing-0" style={{ minWidth: '1600px' }}>
                            <thead className="sticky top-0 z-40">
                                {/* Top Header Row - Grouping */}
                                <tr className="drop-shadow-sm">
                                    <th className="sticky left-0 z-50 p-0">
                                        <div className="bg-[#2d3748] text-white h-full px-8 py-4 flex items-center gap-3 border-r border-slate-600 rounded-tl-[2rem] shadow-[4px_0_10px_rgba(0,0,0,0.1)]">
                                            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,1)] animate-pulse"></div>
                                            <span className="text-xs font-black uppercase tracking-widest">Personnel</span>
                                        </div>
                                    </th>
                                    <th colSpan="5" className="px-2 py-3 text-center bg-indigo-50/80 backdrop-blur-xl text-indigo-900 border-b border-indigo-200/50 border-r border-indigo-100/50">
                                        <span className="bg-white/50 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-indigo-100/50 shadow-sm text-indigo-800">Attendance</span>
                                    </th>
                                    <th colSpan="5" className="px-2 py-3 text-center bg-emerald-50/80 backdrop-blur-xl text-emerald-900 border-b border-emerald-200/50 border-r border-emerald-100/50">
                                        <span className="bg-white/50 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-100/50 shadow-sm text-emerald-800">Earnings</span>
                                    </th>
                                    <th colSpan="6" className="px-2 py-3 text-center bg-rose-50/80 backdrop-blur-xl text-rose-900 border-b border-rose-200/50 border-r border-rose-100/50">
                                        <span className="bg-white/50 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-rose-100/50 shadow-sm text-rose-800">Deductions</span>
                                    </th>
                                    <th className="sticky right-0 z-50 p-0">
                                        <div className="bg-indigo-600 text-white h-full px-8 py-4 flex items-center justify-end border-l border-indigo-500 shadow-[-5px_0_20px_rgba(79,70,229,0.2)] rounded-tr-[2rem]">
                                            <span className="text-xs font-black uppercase tracking-widest">Payout</span>
                                        </div>
                                    </th>
                                </tr>
                                {/* Sub Header Row - Columns */}
                                <tr className="bg-white/60 backdrop-blur-md text-slate-500 font-bold text-[10px] uppercase tracking-wider">
                                    <td className="sticky left-0 z-40 bg-[#f8fafc]/95 backdrop-blur-md border-r border-slate-200 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.05)]"></td>

                                    {/* Attendance Cols */}
                                    {['Work Days', 'Paid', 'Present', 'LOP', 'OT Hrs'].map((h, i) => (
                                        <th key={i} className={`px-4 py-4 text-center border-b border-white/40 border-r border-white/40 bg-indigo-50/30 text-indigo-900/60 ${h === 'OT Hrs' ? 'text-indigo-700 font-black bg-indigo-100/30' : ''}`}>{h}</th>
                                    ))}

                                    {/* Earnings Cols */}
                                    {['Basic', 'HRA', 'Allowances', 'OT Amt', 'Gross'].map((h, i) => (
                                        <th key={i} className={`px-5 py-4 text-right border-b border-white/40 border-r border-white/40 bg-emerald-50/20 text-emerald-900/60 ${h === 'Gross' ? 'text-emerald-700 font-black bg-emerald-100/30' : ''}`}>{h}</th>
                                    ))}

                                    {/* Deduction Cols */}
                                    {['PF', 'ESI', 'PT', 'Canteen', 'LWF', 'Total Ded'].map((h, i) => (
                                        <th key={i} className={`px-5 py-4 text-right border-b border-white/40 border-r border-white/40 bg-rose-50/20 text-rose-900/60 ${h === 'Total Ded' ? 'text-rose-700 font-black bg-rose-100/30' : ''}`}>{h}</th>
                                    ))}

                                    <td className="sticky right-0 z-40 bg-indigo-50/90 backdrop-blur-md border-l border-indigo-100 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.05)]"></td>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-indigo-50/50">
                                {filteredPayrollData.map((item, index) => {
                                    const getComp = (code) => {
                                        const comp = item.components?.find(c => c.code === code);
                                        return comp ? parseFloat(comp.amount) || 0 : 0;
                                    };
                                    const basic = getComp('BASIC');
                                    const hra = getComp('HRA');
                                    const ot = getComp('OT');
                                    const gross = parseFloat(item.gross) || 0;
                                    const allowances = Math.max(0, gross - basic - hra - ot);
                                    const isEdited = editedRows.has(item.id);
                                    const isLocked = selectedPayRun.status === 'locked';

                                    const otHours = item.overtime_minutes ? Math.round(item.overtime_minutes / 60) : (item.ot_hours || 0);
                                    const workingDays = (parseFloat(item.paid_days) || 0) + (parseFloat(item.lop_days) || 0);
                                    const canteen = getComp('CANTEEN');
                                    const lwf = getComp('LWF');

                                    // Editable Cell Component
                                    const EditableCell = ({ value, field, className = "" }) => (
                                        isLocked ? (
                                            <span className={className}>{parseFloat(value).toLocaleString('en-IN')}</span>
                                        ) : (
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                value={value}
                                                onClick={(e) => e.stopPropagation()}
                                                onChange={(e) => {
                                                    const v = e.target.value;
                                                    if (v === '' || v === '-' || /^-?\d*\.?\d*$/.test(v)) {
                                                        handleFieldChange(item.id, field, v);
                                                    }
                                                }}
                                                className={`w-20 bg-transparent text-right font-mono text-xs border-none focus:ring-2 focus:ring-indigo-400 focus:bg-white/80 rounded-lg p-1.5 transition-all ${className} ${isEdited ? 'bg-amber-50/50 ring-1 ring-amber-200' : ''}`}
                                            />
                                        )
                                    );

                                    return (
                                        <motion.tr
                                            key={item.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.02, ease: "easeOut" }}
                                            onClick={() => handleViewEmployee(item)}
                                            className={`group cursor-pointer hover:bg-white/60 transition-colors duration-200 ${isEdited ? 'bg-amber-50/30' : ''}`}
                                        >
                                            {/* Sticky Name Col */}
                                            <td className={`sticky left-0 z-30 p-0 border-r border-indigo-50/50 bg-white/90 group-hover:bg-white transition-colors shadow-[4px_0_10px_-4px_rgba(0,0,0,0.02)] backdrop-blur-md ${isEdited ? 'bg-amber-50/30' : ''}`}>
                                                <div className="px-8 py-4 flex items-center gap-4">
                                                    <div className="relative">
                                                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-100 to-white flex items-center justify-center text-sm font-black text-indigo-600 shadow-sm border border-indigo-100/50 group-hover:scale-105 transition-transform">
                                                            {item.employee_name.charAt(0)}
                                                        </div>
                                                        <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${parseFloat(item.net) > 50000 ? 'bg-emerald-400' : 'bg-amber-400'} shadow-sm`}></div>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-slate-700 text-sm truncate group-hover:text-indigo-600 transition-colors">{item.employee_name}</div>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100/50 border border-slate-200/50 inline-block px-1.5 py-0.5 rounded group-hover:bg-indigo-50 group-hover:text-indigo-500 group-hover:border-indigo-100 transition-colors">{item.employee_code}</div>
                                                            {isEdited && (
                                                                <div className="flex items-center gap-1 text-[9px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full border border-amber-200">
                                                                    <FiEdit3 size={10} />
                                                                    <span>Edited by {item.edited_by}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Attendance Cells */}
                                            <td className="px-4 py-5 text-center border-r border-indigo-50/30 bg-white/10">
                                                <span className="font-bold text-indigo-600 text-sm">{workingDays}</span>
                                            </td>
                                            <td className="px-4 py-5 text-center border-r border-indigo-50/30 bg-white/10">
                                                {isLocked ? <span className="font-bold text-slate-600 text-sm">{item.paid_days}</span> : (
                                                    <input type="text" inputMode="decimal" value={item.paid_days || 0} onClick={(e) => e.stopPropagation()} onChange={(e) => { const v = e.target.value; if (v === '' || /^\d*\.?\d*$/.test(v)) handleFieldChange(item.id, 'paid_days', v); }} className={`w-14 bg-transparent text-center font-bold text-slate-600 text-sm border-none focus:ring-2 focus:ring-indigo-400 focus:bg-white/80 rounded-lg p-1 ${isEdited ? 'bg-amber-50/50 ring-1 ring-amber-200' : ''}`} />
                                                )}
                                            </td>
                                            <td className="px-4 py-5 text-center border-r border-indigo-50/30 bg-white/10">
                                                <span className="font-medium text-slate-400 text-sm">{item.present_days}</span>
                                            </td>
                                            <td className="px-4 py-5 text-center font-bold text-rose-400 text-sm border-r border-indigo-50/30 bg-white/10">{item.lop_days > 0 ? item.lop_days : <span className="text-slate-200 font-normal">-</span>}</td>
                                            <td className="px-4 py-5 text-center border-r border-indigo-50/30 bg-indigo-50/10">
                                                <span className="font-black text-indigo-700 text-sm">{otHours}</span>
                                            </td>

                                            {/* Earnings Cells - Editable */}
                                            <td className="px-5 py-5 text-right border-r border-emerald-50/30 bg-emerald-50/5 group-hover:bg-emerald-50/20 transition-colors">
                                                <EditableCell value={basic} field="basic" className="text-slate-500" />
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-emerald-50/30 bg-emerald-50/5 group-hover:bg-emerald-50/20 transition-colors">
                                                <EditableCell value={hra} field="hra" className="text-slate-500" />
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-emerald-50/30 bg-emerald-50/5 group-hover:bg-emerald-50/20 transition-colors">
                                                <EditableCell value={allowances} field="allowances" className="text-slate-500" />
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-emerald-50/30 bg-emerald-50/5 group-hover:bg-emerald-50/20 transition-colors">
                                                <EditableCell value={ot} field="ot" className="text-emerald-600 font-bold" />
                                            </td>
                                            <td className="px-5 py-5 text-right font-mono text-xs font-black text-emerald-700 bg-emerald-50/30 border-r border-emerald-100/50 group-hover:bg-emerald-100/40 transition-colors">{parseFloat(item.gross).toLocaleString('en-IN')}</td>

                                            {/* Deduction Cells - Editable */}
                                            <td className="px-5 py-5 text-right border-r border-rose-50/30 bg-rose-50/5 group-hover:bg-rose-50/20 transition-colors">
                                                <EditableCell value={item.pf || 0} field="pf" className="text-slate-500" />
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-rose-50/30 bg-rose-50/5 group-hover:bg-rose-50/20 transition-colors">
                                                <EditableCell value={item.esi || 0} field="esi" className="text-slate-500" />
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-rose-50/30 bg-rose-50/5 group-hover:bg-rose-50/20 transition-colors">
                                                <EditableCell value={item.pt || 0} field="pt" className="text-slate-500" />
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-rose-50/30 bg-rose-50/5 group-hover:bg-rose-50/20 transition-colors">
                                                <span className="font-mono text-xs text-slate-500">{canteen.toLocaleString('en-IN')}</span>
                                            </td>
                                            <td className="px-5 py-5 text-right border-r border-rose-50/30 bg-rose-50/5 group-hover:bg-rose-50/20 transition-colors">
                                                <span className="font-mono text-xs text-slate-500">{lwf.toLocaleString('en-IN')}</span>
                                            </td>
                                            <td className="px-5 py-5 text-right font-mono text-xs font-black text-rose-600 bg-rose-50/30 border-r border-rose-100/50 group-hover:bg-rose-100/40 transition-colors">{parseFloat(item.deductions).toLocaleString('en-IN')}</td>

                                            {/* Sticky Net Pay */}
                                            <td className={`sticky right-0 z-30 p-0 border-l border-indigo-100/50 bg-indigo-50/40 group-hover:bg-indigo-50/80 transition-colors shadow-[-4px_0_10px_-4px_rgba(0,0,0,0.02)] backdrop-blur-md ${isEdited ? 'bg-amber-50/40' : ''}`}>
                                                <div className="px-8 py-5 text-right">
                                                    <div className={`font-black text-[15px] group-hover:text-indigo-700 transition-colors tabular-nums tracking-tight ${isEdited ? 'text-amber-700' : 'text-slate-700'}`}>₹{parseFloat(item.net).toLocaleString('en-IN')}</div>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    );
                                })}
                            </tbody>

                            {/* Footer Totals */}
                            <tfoot className="sticky bottom-0 z-50 shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.1)]">
                                <tr className="bg-[#1e293b] text-white">
                                    <td className="sticky left-0 z-50 bg-[#1e293b] px-8 py-6 border-t border-slate-700 rounded-bl-[2.5rem]">
                                        <div className="text-xs font-black uppercase tracking-widest text-slate-400">Grand Total</div>
                                    </td>
                                    <td colSpan="5" className="bg-[#1e293b] border-t border-slate-700"></td>
                                    <td colSpan="4" className="bg-[#1e293b] border-t border-emerald-900/50 relative">
                                        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent"></div>
                                    </td>
                                    <td className="px-5 py-6 text-right bg-[#1e293b] border-t border-emerald-900/50">
                                        <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1 opacity-80">Total Gross</div>
                                        <div className="text-lg font-black tabular-nums text-emerald-50">₹{totals.gross.toLocaleString('en-IN')}</div>
                                    </td>
                                    <td colSpan="5" className="bg-[#1e293b] border-t border-rose-900/50 relative">
                                        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-rose-500/50 to-transparent"></div>
                                    </td>
                                    <td className="px-5 py-6 text-right bg-[#1e293b] border-t border-rose-900/50">
                                        <div className="text-[10px] font-bold text-rose-400 uppercase tracking-wider mb-1 opacity-80">Total Ded</div>
                                        <div className="text-lg font-black tabular-nums text-rose-50">₹{totals.deductions.toLocaleString('en-IN')}</div>
                                    </td>
                                    <td className="sticky right-0 z-50 bg-indigo-600 px-8 py-6 border-t border-indigo-500 rounded-br-[2.5rem] shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.3)]">
                                        <div className="text-right">
                                            <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider mb-1">Net Payout</div>
                                            <div className="text-2xl font-black text-white tabular-nums tracking-tighter drop-shadow-md">₹{totals.net.toLocaleString('en-IN')}</div>
                                        </div>
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default PayRunDetail;