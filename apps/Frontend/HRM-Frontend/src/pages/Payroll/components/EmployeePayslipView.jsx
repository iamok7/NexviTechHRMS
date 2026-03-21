import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { FiChevronLeft, FiDollarSign, FiCalendar, FiDownload, FiClock, FiBriefcase } from "react-icons/fi";
import jsPDF from "jspdf";

// Generates a salary slip PDF for a single employee item
const generateSalarySlipPDF = (item, formatCurrency) => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 210;
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    // Helpers
    const line = () => { pdf.setDrawColor(200); pdf.line(margin, y, pageWidth - margin, y); y += 2; };
    const boldLine = () => { pdf.setDrawColor(50); pdf.setLineWidth(0.5); pdf.line(margin, y, pageWidth - margin, y); pdf.setLineWidth(0.2); y += 3; };

    // Header
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('SALARY SLIP', pageWidth / 2, y, { align: 'center' });
    y += 10;
    boldLine();

    // Employee Info
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Employee Name:', margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(item.employee_name || '', margin + 40, y);

    pdf.setFont('helvetica', 'bold');
    pdf.text('Employee Code:', pageWidth / 2, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(item.employee_code || '', pageWidth / 2 + 40, y);
    y += 6;

    const workingDays = item.calc_meta?.working_days || ((parseFloat(item.paid_days) || 0) + (parseFloat(item.lop_days) || 0));
    pdf.setFont('helvetica', 'bold');
    pdf.text('Working Days:', margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(workingDays), margin + 40, y);

    pdf.setFont('helvetica', 'bold');
    pdf.text('Paid Days:', pageWidth / 2, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(item.paid_days || 0), pageWidth / 2 + 40, y);
    y += 6;

    pdf.setFont('helvetica', 'bold');
    pdf.text('LOP Days:', margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(item.lop_days || 0), margin + 40, y);

    const otHours = item.overtime_minutes ? Math.round(item.overtime_minutes / 60) : (item.ot_hours || 0);
    pdf.setFont('helvetica', 'bold');
    pdf.text('OT Hours:', pageWidth / 2, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(otHours), pageWidth / 2 + 40, y);
    y += 8;
    boldLine();

    // Earnings & Deductions side by side
    const earningsComponents = (item.components || []).filter(c => c.type === 'earning' && parseFloat(c.amount) !== 0);
    // Build deductions: use top-level pf/esi/pt, plus any non-PF/ESI/PT component deductions
    const KNOWN_DED_CODES = new Set(['PF_EMP', 'ESI_EMP', 'PT', 'PT_MH']);
    const topLevelDeds = [];
    if (parseFloat(item.pf) > 0) topLevelDeds.push({ name: 'PF (Employee)', amount: item.pf });
    if (parseFloat(item.esi) > 0) topLevelDeds.push({ name: 'ESI (Employee)', amount: item.esi });
    if (parseFloat(item.pt) > 0) topLevelDeds.push({ name: 'Professional Tax', amount: item.pt });
    const otherDeds = (item.components || []).filter(c => c.type === 'deduction' && !KNOWN_DED_CODES.has(c.code) && parseFloat(c.amount) !== 0);
    const allDeductions = [...topLevelDeds, ...otherDeds];

    const colLeft = margin;
    const colRight = pageWidth / 2 + 2;
    const colMid = pageWidth / 2 - 2;

    // Headers
    pdf.setFillColor(34, 139, 34);
    pdf.rect(colLeft, y, contentWidth / 2 - 2, 7, 'F');
    pdf.setFillColor(178, 34, 34);
    pdf.rect(colRight, y, contentWidth / 2 - 2, 7, 'F');

    pdf.setTextColor(255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('EARNINGS', colLeft + 2, y + 5);
    pdf.text('Amount', colMid - 15, y + 5);
    pdf.text('DEDUCTIONS', colRight + 2, y + 5);
    pdf.text('Amount', pageWidth - margin - 15, y + 5);
    pdf.setTextColor(0);
    y += 10;

    const maxRows = Math.max(earningsComponents.length, allDeductions.length);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');

    for (let i = 0; i < maxRows; i++) {
        if (i < earningsComponents.length) {
            const e = earningsComponents[i];
            pdf.text(e.name || e.code, colLeft + 2, y);
            pdf.text(parseFloat(e.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 }), colMid - 5, y, { align: 'right' });
        }
        if (i < allDeductions.length) {
            const d = allDeductions[i];
            pdf.text(d.name || d.code, colRight + 2, y);
            pdf.text(parseFloat(d.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 }), pageWidth - margin - 5, y, { align: 'right' });
        }
        y += 5;
    }

    y += 2;
    line();
    y += 2;

    // Totals
    pdf.setFont('helvetica', 'bold');
    pdf.text('Total Earnings', colLeft + 2, y);
    pdf.text(parseFloat(item.gross || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }), colMid - 5, y, { align: 'right' });
    pdf.text('Total Deductions', colRight + 2, y);
    pdf.text(parseFloat(item.deductions || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }), pageWidth - margin - 5, y, { align: 'right' });
    y += 10;

    // Net Pay
    boldLine();
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Net Pay:', margin, y + 2);
    const netFormatted = 'Rs. ' + parseFloat(item.net || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    pdf.text(netFormatted, pageWidth - margin, y + 2, { align: 'right' });
    y += 12;
    boldLine();

    // Footer
    y += 10;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'italic');
    pdf.setTextColor(120);
    pdf.text('This is a computer-generated document and does not require a signature.', pageWidth / 2, y, { align: 'center' });
    pdf.setTextColor(0);

    pdf.save(`SalarySlip_${item.employee_code}_${item.employee_name?.replace(/\s+/g, '_')}.pdf`);
};

const EmployeePayslipView = ({
    selectedEmployeeItem,
    view,
    setView,
    employeePunches,
    loadingPunches,
    formatCurrency
}) => {
    // Build unified deductions list: top-level pf/esi/pt + non-statutory deductions from components
    const KNOWN_DED_CODES = new Set(['PF_EMP', 'ESI_EMP', 'PT', 'PT_MH']);
    const deductionsList = useMemo(() => {
        const list = [];
        if (parseFloat(selectedEmployeeItem.pf) > 0) list.push({ name: 'PF (Employee)', amount: selectedEmployeeItem.pf });
        if (parseFloat(selectedEmployeeItem.esi) > 0) list.push({ name: 'ESI (Employee)', amount: selectedEmployeeItem.esi });
        if (parseFloat(selectedEmployeeItem.pt) > 0) list.push({ name: 'Professional Tax', amount: selectedEmployeeItem.pt });
        // Add other component deductions that aren't already covered by top-level fields
        (selectedEmployeeItem.components || [])
            .filter(c => c.type === 'deduction' && !KNOWN_DED_CODES.has(c.code) && parseFloat(c.amount) !== 0)
            .forEach(c => list.push({ name: c.name || c.code, amount: c.amount }));
        return list;
    }, [selectedEmployeeItem]);

    const workingDays = selectedEmployeeItem.calc_meta?.working_days || ((parseFloat(selectedEmployeeItem.paid_days) || 0) + (parseFloat(selectedEmployeeItem.lop_days) || 0));
    const otHours = selectedEmployeeItem.overtime_minutes ? Math.round(selectedEmployeeItem.overtime_minutes / 60) : (selectedEmployeeItem.ot_hours || 0);

    return (
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <button onClick={() => setView("detail")} className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-indigo-600 transition-all shadow-sm hover:shadow-md">
                        <FiChevronLeft size={24} />
                    </button>
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 tracking-tight">{selectedEmployeeItem.employee_name}</h1>
                        <p className="text-slate-500 font-bold text-sm tracking-wide uppercase">{selectedEmployeeItem.employee_code}</p>
                    </div>
                </div>
                <button
                    onClick={() => generateSalarySlipPDF(selectedEmployeeItem, formatCurrency)}
                    className="px-6 py-3 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-2xl shadow-lg hover:shadow-indigo-200/50 font-bold flex items-center gap-2 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                    <FiDownload size={18} /> Download Salary Slip
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Salary Slip Card */}
                <div className="lg:col-span-2 bg-white/80 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-xl shadow-indigo-100/20 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-50 to-white rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

                    <div className="relative z-10">
                        <h3 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-3">
                            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shadow-sm">
                                <FiDollarSign size={24} />
                            </div>
                            Payslip Breakdown
                        </h3>

                        {/* Attendance Summary Strip */}
                        <div className="grid grid-cols-4 gap-4 mb-8">
                            {[
                                { label: 'Working Days', value: workingDays, icon: <FiBriefcase size={14} />, color: 'indigo' },
                                { label: 'Paid Days', value: selectedEmployeeItem.paid_days || 0, icon: <FiCalendar size={14} />, color: 'emerald' },
                                { label: 'LOP Days', value: selectedEmployeeItem.lop_days || 0, icon: <FiCalendar size={14} />, color: 'rose' },
                                { label: 'OT Hours', value: otHours, icon: <FiClock size={14} />, color: 'amber' },
                            ].map((stat, i) => (
                                <div key={i} className={`bg-${stat.color}-50/50 border border-${stat.color}-100 rounded-2xl p-3 text-center`}>
                                    <div className={`text-[10px] font-black text-${stat.color}-600 uppercase tracking-wider mb-1 flex items-center justify-center gap-1`}>
                                        {stat.icon} {stat.label}
                                    </div>
                                    <div className="text-lg font-black text-slate-800">{stat.value}</div>
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                            {/* Earnings Column */}
                            <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                                <div className="text-xs font-black text-emerald-600 uppercase tracking-widest border-b border-emerald-100 pb-3 mb-4 flex justify-between items-center">
                                    <span>Earnings</span>
                                    <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px]">Credit</span>
                                </div>
                                <div className="space-y-3">
                                    {selectedEmployeeItem.components?.filter(c => c.type === 'earning' && parseFloat(c.amount) !== 0).map((c, i) => (
                                        <div key={i} className="flex justify-between text-sm font-medium">
                                            <span className="text-slate-500">{c.name || c.code}</span>
                                            <span className="text-slate-800 font-bold">{formatCurrency(c.amount)}</span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between text-base font-black pt-4 border-t border-dashed border-slate-200 mt-4 text-emerald-700">
                                        <span>Total Earnings</span>
                                        <span>{formatCurrency(selectedEmployeeItem.gross)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Deductions Column */}
                            <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                                <div className="text-xs font-black text-rose-500 uppercase tracking-widest border-b border-rose-100 pb-3 mb-4 flex justify-between items-center">
                                    <span>Deductions</span>
                                    <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded text-[10px]">Debit</span>
                                </div>
                                <div className="space-y-3">
                                    {deductionsList.map((d, i) => (
                                        <div key={i} className="flex justify-between text-sm font-medium">
                                            <span className="text-slate-500">{d.name}</span>
                                            <span className="text-slate-800 font-bold">{formatCurrency(d.amount)}</span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between text-base font-black pt-4 border-t border-dashed border-slate-200 mt-4 text-rose-600">
                                        <span>Total Deductions</span>
                                        <span>{formatCurrency(selectedEmployeeItem.deductions)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Net Pay Footer */}
                        <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gradient-to-r from-white to-slate-50/50 p-6 rounded-3xl shadow-sm border border-slate-100/50">
                            <div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Net Salary Transferred</p>
                                <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                    Processed successfully
                                </p>
                            </div>
                            <div className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">
                                {formatCurrency(selectedEmployeeItem.net)}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Attendance Visualizer */}
                <div className="bg-white/70 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 shadow-xl shadow-indigo-50/50 flex flex-col h-full">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-3">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <FiCalendar size={20} />
                        </div>
                        Monthly Activity
                    </h3>

                    <div className="flex-1 bg-slate-50/50 rounded-3xl p-6 border border-slate-100">
                        <div className="grid grid-cols-7 gap-3 mb-2">
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                                <div key={i} className="text-center text-[10px] font-black text-slate-300 uppercase">{d}</div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7 gap-3">
                            {loadingPunches ? (
                                <div className="col-span-7 h-48 flex items-center justify-center">
                                    <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                                </div>
                            ) : (
                                employeePunches.map((day, idx) => {
                                    const statusColors = {
                                        'Present': 'bg-emerald-400 shadow-emerald-200/50 text-white',
                                        'Absent': 'bg-rose-400 shadow-rose-200/50 text-white',
                                        'WeeklyOff': 'bg-slate-200 text-slate-500',
                                        'Holiday': 'bg-purple-400 shadow-purple-200/50 text-white',
                                        'Leave': 'bg-blue-400 shadow-blue-200/50 text-white'
                                    };
                                    const color = statusColors[day.status] || 'bg-white border border-slate-100 text-slate-300';

                                    return (
                                        <motion.div
                                            key={idx}
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: idx * 0.01 }}
                                            className={`aspect-square rounded-xl flex items-center justify-center text-[10px] font-bold shadow-sm cursor-help transition-transform hover:scale-110 ${color}`}
                                            title={`${new Date(day.date).toDateString()}: ${day.status}`}
                                        >
                                            {new Date(day.date).getDate()}
                                        </motion.div>
                                    )
                                })
                            )}
                        </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-4 justify-center">
                        {[
                            { label: 'Present', color: 'bg-emerald-400' },
                            { label: 'Absent', color: 'bg-rose-400' },
                            { label: 'Holiday', color: 'bg-purple-400' },
                            { label: 'Off', color: 'bg-slate-300' }
                        ].map((status, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${status.color}`}></div>
                                <span className="text-xs font-bold text-slate-500">{status.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default EmployeePayslipView;