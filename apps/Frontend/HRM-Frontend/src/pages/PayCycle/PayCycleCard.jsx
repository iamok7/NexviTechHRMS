// src/components/PayCycle/PayCycleCard.js
import { FiEdit, FiCalendar, FiHome, FiActivity, FiStar, FiClock, FiCheckCircle, FiXCircle } from "react-icons/fi";
import { motion } from "framer-motion";

const PayCycleCard = ({ payCycle, companies, onEdit, onViewDetails }) => {

  const getCompanyName = (companyId) => {
    const company = companies.find((c) => c.id === companyId);
    return company ? company.name : `Company ${companyId}`;
  };

  const getFrequencyStyle = (frequency) => {
    const styles = {
      monthly: { bg: "bg-indigo-50", text: "text-indigo-600", border: "border-indigo-100" },
      weekly: { bg: "bg-blue-50", text: "text-blue-600", border: "border-blue-100" },
      biweekly: { bg: "bg-purple-50", text: "text-purple-600", border: "border-purple-100" },
      semimonthly: { bg: "bg-pink-50", text: "text-pink-600", border: "border-pink-100" },
    };
    return styles[frequency?.toLowerCase()] || styles.monthly;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const freqStyle = getFrequencyStyle(payCycle.frequency);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="group relative bg-white/60 backdrop-blur-2xl border border-white/60 p-6 rounded-[32px] shadow-sm hover:shadow-xl hover:shadow-indigo-100/40 transition-all duration-300 overflow-hidden"
    >
      {/* Decorative Blob */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-100/50 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none transition-transform group-hover:scale-125 duration-500"></div>

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-white ${freqStyle.bg} ${freqStyle.text}`}>
              <FiCalendar />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-800 leading-tight">
                {payCycle.name || "Unnamed Cycle"}
              </h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
                {getCompanyName(payCycle.company_id)}
              </p>
            </div>
          </div>

          <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-1 ${payCycle.active
              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
              : "bg-slate-50 text-slate-400 border-slate-100"
            }`}>
            {payCycle.active ? <FiCheckCircle size={10} /> : <FiXCircle size={10} />}
            {payCycle.active ? "Active" : "Inactive"}
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Frequency */}
          <div className="bg-white/50 p-3 rounded-2xl border border-white/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-1">
              <FiActivity /> Frequency
            </span>
            <span className={`text-sm font-bold capitalize ${freqStyle.text}`}>
              {payCycle.frequency || "Monthly"}
            </span>
          </div>

          {/* Anchor Day */}
          <div className="bg-white/50 p-3 rounded-2xl border border-white/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-1">
              <FiStar /> Anchor Day
            </span>
            <span className="text-sm font-black text-slate-700">
              Day {payCycle.period_anchor_day}
            </span>
          </div>

          {/* Effective From */}
          <div className="bg-white/50 p-3 rounded-2xl border border-white/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-1">
              <FiClock /> Start Date
            </span>
            <span className="text-sm font-bold text-slate-700">
              {formatDate(payCycle.effective_from)}
            </span>
          </div>

          {/* Timezone */}
          <div className="bg-white/50 p-3 rounded-2xl border border-white/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-1">
              <FiHome /> Zone
            </span>
            <span className="text-xs font-bold text-slate-600 truncate" title={payCycle.timezone}>
              {payCycle.timezone || "UTC"}
            </span>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="flex gap-3 mt-auto">
          <button
            onClick={onViewDetails}
            className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:bg-white hover:text-indigo-600 hover:shadow-md transition-all border border-transparent hover:border-slate-100"
            title="View Details"
          >
            <FiActivity size={18} />
          </button>

          <button
            onClick={onEdit}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:shadow-indigo-300 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <FiEdit size={16} />
            <span>Edit Config</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default PayCycleCard;