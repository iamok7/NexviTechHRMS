import React from "react";
import { motion } from "framer-motion";
import { FiChevronLeft, FiDollarSign, FiCalendar } from "react-icons/fi";

const EmployeePayslipView = ({
    selectedEmployeeItem,
    view,
    setView,
    employeePunches,
    loadingPunches,
    formatCurrency
}) => {
    return (
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => setView("detail")} className="p-3 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-indigo-600 transition-all shadow-sm hover:shadow-md">
                    <FiChevronLeft size={24} />
                </button>
                <div>
                    <h1 className="text-3xl font-black text-slate-800 tracking-tight">{selectedEmployeeItem.employee_name}</h1>
                    <p className="text-slate-500 font-bold text-sm tracking-wide uppercase">{selectedEmployeeItem.employee_code}</p>
                </div>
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                            {/* Earnings Column */}
                            <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                                <div className="text-xs font-black text-emerald-600 uppercase tracking-widest border-b border-emerald-100 pb-3 mb-4 flex justify-between items-center">
                                    <span>Earnings</span>
                                    <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px]">Credit</span>
                                </div>
                                <div className="space-y-3">
                                    {selectedEmployeeItem.components?.filter(c => c.type === 'earning').map((c, i) => (
                                        <div key={i} className="flex justify-between text-sm font-medium">
                                            <span className="text-slate-500">{c.name}</span>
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
                                    {[
                                        { name: "PF", val: selectedEmployeeItem.pf },
                                        { name: "ESI", val: selectedEmployeeItem.esi },
                                        { name: "PT", val: selectedEmployeeItem.pt },
                                        ...(selectedEmployeeItem.components?.filter(c => c.type === 'deduction') || [])
                                    ].map((d, i) => parseFloat(d.val || 0) > 0 && (
                                        <div key={i} className="flex justify-between text-sm font-medium">
                                            <span className="text-slate-500">{d.name}</span>
                                            <span className="text-slate-800 font-bold">{formatCurrency(d.val)}</span>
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