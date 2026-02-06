// src/components/PayCycle/PayCycleDetails.js
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiCalendar, FiHome, FiActivity, FiStar, FiClock, FiCheckCircle, FiXCircle } from "react-icons/fi";

const PayCycleDetails = ({ open, onClose, payCycle, companies }) => {

  const getCompanyName = (companyId) => {
    const company = companies.find((c) => c.id === companyId);
    return company ? company.name : `Company ${companyId}`;
  };

  const getFrequencyBadge = (frequency) => {
    const frequencyColors = {
      monthly: "bg-indigo-50 text-indigo-600 border-indigo-100",
      weekly: "bg-blue-50 text-blue-600 border-blue-100",
      biweekly: "bg-purple-50 text-purple-600 border-purple-100",
      semimonthly: "bg-pink-50 text-pink-600 border-pink-100",
    };
    return `px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${frequencyColors[frequency] || "bg-slate-50 text-slate-500 border-slate-200"}`;
  };

  const getStatusBadge = (isActive) => {
    return isActive
      ? "flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-full text-xs font-bold uppercase tracking-wider"
      : "flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-600 border border-rose-100 rounded-full text-xs font-bold uppercase tracking-wider";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (!payCycle) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="bg-white/95 backdrop-blur-2xl border border-white rounded-[40px] shadow-2xl shadow-indigo-500/20 w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-slate-100 bg-white/50 sticky top-0 z-10 backdrop-blur-md">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl shadow-inner">
                  <FiActivity size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                    {payCycle.name || "Unnamed Cycle"}
                  </h2>
                  <p className="text-sm text-slate-500 font-medium">{getCompanyName(payCycle.company_id)}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className={getStatusBadge(payCycle.active)}>
                  {payCycle.active ? <FiCheckCircle /> : <FiXCircle />}
                  {payCycle.active ? "Active" : "Inactive"}
                </span>
                <button
                  onClick={onClose}
                  className="p-2 bg-slate-50 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-8 space-y-8">

              {/* Cycle Information */}
              <div>
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <FiCalendar /> Cycle Configuration
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500">Frequency</span>
                    <span className={getFrequencyBadge(payCycle.frequency)}>
                      {payCycle.frequency}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500">Anchor Day</span>
                    <span className="text-sm font-black text-slate-800 bg-white px-3 py-1 rounded-lg shadow-sm border border-slate-200">
                      Day {payCycle.period_anchor_day}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500">Priority</span>
                    <span className="text-sm font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-100">
                      Level {payCycle.priority}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500">Timezone</span>
                    <span className="text-xs font-bold text-slate-600 truncate max-w-[120px]" title={payCycle.timezone}>
                      {payCycle.timezone}
                    </span>
                  </div>
                </div>
              </div>

              {/* Effective Dates */}
              <div>
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <FiClock /> Timeline
                </h3>
                <div className="bg-white border border-slate-100 rounded-3xl p-1 shadow-sm flex flex-col md:flex-row">
                  <div className="flex-1 p-4 flex flex-col items-center border-b md:border-b-0 md:border-r border-slate-100">
                    <span className="text-xs font-bold text-slate-400 uppercase mb-1">Effective From</span>
                    <span className="text-lg font-black text-emerald-600">{formatDate(payCycle.effective_from)}</span>
                  </div>
                  {payCycle.effective_to && (
                    <div className="flex-1 p-4 flex flex-col items-center">
                      <span className="text-xs font-bold text-slate-400 uppercase mb-1">Effective To</span>
                      <span className="text-lg font-black text-rose-500">{formatDate(payCycle.effective_to)}</span>
                    </div>
                  )}
                </div>
                <div className="mt-4 text-center text-xs font-medium text-slate-400">
                  Created on {formatDate(payCycle.created_at)}
                </div>
              </div>

              {/* Company Info */}
              <div className="bg-gradient-to-br from-slate-50 to-white border border-slate-200 rounded-3xl p-6 flex items-center gap-4">
                <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 text-indigo-500">
                  <FiHome size={24} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Associated Organization</p>
                  <p className="text-lg font-black text-slate-800">{getCompanyName(payCycle.company_id)}</p>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">ID: {payCycle.company_id}</p>
                </div>
              </div>

            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PayCycleDetails;