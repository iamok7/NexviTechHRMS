import React from "react";
import { motion } from "framer-motion";
import {
    FiRefreshCw, FiClock, FiPlus, FiFilter, FiDollarSign, FiCalendar, FiArrowRight, FiChevronDown
} from "react-icons/fi";

const PayRunList = ({
    payRuns,
    loading,
    filterYear,
    setFilterYear,
    filterMonth,
    setFilterMonth,
    years,
    months,
    fetchPayRuns,
    handleAutoGenerate,
    openProcessModal,
    getStatusBadge,
    handleViewDetail
}) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="relative"
        >
            {/* Ambient Background (Local to this tab view) */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-[-10%] right-[-5%] w-[400px] h-[400px] bg-indigo-200/40 rounded-full blur-[100px]" />
                <div className="absolute bottom-[10%] left-[-10%] w-[300px] h-[300px] bg-purple-100/30 rounded-full blur-[80px]" />
            </div>

            {/* Header Toolbar */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8 relative z-10">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-800 mb-1">Payroll Sheets</h1>
                    <p className="text-slate-500 font-medium">Manage and process monthly salaries</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={fetchPayRuns}
                        className="p-3 bg-white/60 hover:bg-white backdrop-blur-md border border-white/60 rounded-xl text-slate-500 hover:text-indigo-600 hover:shadow-md transition-all"
                    >
                        <FiRefreshCw className={loading ? "animate-spin" : ""} size={20} />
                    </button>
                    <button
                        onClick={handleAutoGenerate}
                        className="px-5 py-3 bg-white/60 hover:bg-white backdrop-blur-md border border-white/60 rounded-xl shadow-sm hover:shadow-md transition-all text-slate-700 font-bold flex items-center gap-2"
                    >
                        <FiClock className="text-indigo-500" />
                        <span>Auto-Generate</span>
                    </button>
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={openProcessModal}
                        className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg shadow-indigo-500/30 font-bold flex items-center gap-2 transition-all"
                    >
                        <FiPlus />
                        <span>Process New</span>
                    </motion.button>
                </div>
            </div>

            {/* Glass Filters Bar */}
            <div className="bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[24px] p-2 flex flex-wrap gap-2 items-center shadow-lg shadow-indigo-100/10 mb-8 relative z-10">
                <div className="flex items-center gap-2 text-indigo-500 font-bold uppercase text-[10px] tracking-widest px-4">
                    <FiFilter size={14} /> Filters
                </div>

                <div className="h-8 w-[1px] bg-slate-200 hidden sm:block"></div>

                <div className="relative">
                    <select
                        value={filterYear}
                        onChange={(e) => setFilterYear(e.target.value)}
                        className="appearance-none bg-white/50 hover:bg-white border border-transparent hover:border-white rounded-xl pl-4 pr-10 py-2.5 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-100 outline-none cursor-pointer transition-all"
                    >
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                <div className="relative">
                    <select
                        value={filterMonth}
                        onChange={(e) => setFilterMonth(e.target.value)}
                        className="appearance-none bg-white/50 hover:bg-white border border-transparent hover:border-white rounded-xl pl-4 pr-10 py-2.5 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-100 outline-none cursor-pointer transition-all"
                    >
                        <option value="">All Months</option>
                        {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                    </select>
                    <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                <div className="ml-auto text-xs font-bold text-slate-400 px-4">
                    Showing <span className="text-indigo-600 text-sm">{payRuns.length}</span> sheets
                </div>
            </div>

            {/* Grid Content */}
            {loading ? (
                <div className="h-64 flex flex-col items-center justify-center gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                    <p className="text-slate-400 font-medium animate-pulse">Loading payroll data...</p>
                </div>
            ) : payRuns.length === 0 ? (
                <div className="text-center py-24 bg-white/40 backdrop-blur-xl rounded-[32px] border border-white/60 border-dashed relative z-10">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                        <FiDollarSign size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-600">No Payroll Sheets Found</h3>
                    <p className="text-slate-400 mt-1">Try adjusting filters or create a new sheet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 relative z-10">
                    {payRuns.map((run, i) => (
                        <motion.div
                            key={run.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.05 }}
                            onClick={() => handleViewDetail(run)}
                            className="group cursor-pointer bg-white/70 hover:bg-white/90 backdrop-blur-xl border border-white/60 hover:border-white rounded-[32px] p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-100/40 hover:-translate-y-1 transition-all duration-300"
                        >
                            <div className="flex justify-between items-start mb-6">
                                <div className="p-3.5 bg-indigo-50 rounded-2xl text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors shadow-sm">
                                    <FiCalendar size={24} />
                                </div>
                                {getStatusBadge(run.status)}
                            </div>

                            <div className="mb-6">
                                <h3 className="text-lg font-black text-slate-800 mb-1 group-hover:text-indigo-700 transition-colors leading-tight">
                                    {run.run_name}
                                </h3>
                                <p className="text-sm font-bold text-slate-400 uppercase tracking-wide">
                                    {months[(run.month || 1) - 1]} {run.year}
                                </p>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100 group-hover:border-indigo-50 transition-colors">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Created On</span>
                                    <span className="text-xs font-bold text-slate-600">{new Date(run.created_at).toLocaleDateString()}</span>
                                </div>
                                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-all">
                                    <FiArrowRight size={18} />
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </motion.div>
    );
};

export default PayRunList;