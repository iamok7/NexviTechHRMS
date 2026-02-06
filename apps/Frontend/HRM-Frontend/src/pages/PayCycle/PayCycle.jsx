import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiCalendar,
  FiRefreshCw,
  FiPlus,
  FiSearch
} from "react-icons/fi";
import Api from "../../Api";
import Swal from "sweetalert2";

// Components
import PayCycleCard from "./PayCycleCard";
import PayCycleDetails from "./PayCycleDetails";
import CreatePayCycle from "./CreatePayCycle";

const PayCycle = () => {
  // Data State
  const [payCycles, setPayCycles] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState(null); // For Details View
  const [editingCycle, setEditingCycle] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchPayCycles();
    fetchCompanies();
  }, []);

  const fetchPayCycles = async () => {
    setLoading(true);
    try {
      const res = await Api.get("/api/v1/pay-cycles?size=100");
      if (res.data.success) setPayCycles(res.data.data || []);
    } catch (err) {
      console.error("Error fetching pay cycles", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await Api.get("/api/v1/master/companies?limit=100");
      if (res.data.success) setCompanies(res.data.data || []);
    } catch (err) {
      console.error("Error fetching companies", err);
    }
  };

  const handleDelete = async (cycleId) => {
    const result = await Swal.fire({
      title: "Delete Pay Cycle?",
      text: "This action cannot be undone",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#94a3b8",
      customClass: {
        popup: 'rounded-[32px] p-8 glass-card border-white shadow-2xl',
        title: 'text-2xl font-black text-slate-800 mt-2',
        confirmButton: 'rounded-2xl px-8 py-3 font-bold',
        cancelButton: 'rounded-2xl px-8 py-3 font-bold'
      }
    });

    if (result.isConfirmed) {
      try {
        await Api.delete(`/api/v1/pay-cycles/${cycleId}`);
        Swal.fire({
          icon: "success",
          title: "Deleted!",
          timer: 1500,
          showConfirmButton: false,
          customClass: {
            popup: 'rounded-[32px] p-8 glass-card border-white shadow-2xl',
            title: 'text-2xl font-black text-slate-800',
          }
        });
        fetchPayCycles();
      } catch (err) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: err.response?.data?.error?.message || "Could not delete",
          confirmButtonColor: '#818CF8',
          customClass: {
            popup: 'rounded-[32px] p-8 glass-card border-white shadow-2xl',
            title: 'text-2xl font-black text-slate-800',
            confirmButton: 'rounded-2xl px-8 py-3 font-bold',
          }
        });
      }
    }
  };

  // Currently CreatePayCycle component doesn't explicitly support 'edit' mode in props based on analysis,
  // but we can pass the cycle as initialData if it gets updated to support it. 
  // For now, onEdit in card will just show a 'Not Implemented' or we can try to reuse CreatePayCycle if updated.
  // Assuming user wants the 'Details' view fixed primarily.
  const handleEdit = (cycle) => {
    setEditingCycle(cycle);
    setShowCreateModal(true);
  };

  const handleCreateSuccess = (newCycle) => {
    fetchPayCycles();
    setShowCreateModal(false);
    setEditingCycle(null);
    Swal.fire({
      icon: "success",
      title: editingCycle ? "Pay Cycle Updated!" : "Pay Cycle Created!",
      timer: 1500,
      showConfirmButton: false,
      customClass: {
        popup: 'rounded-[32px] p-8 glass-card border-white shadow-2xl',
        title: 'text-2xl font-black text-slate-800',
      }
    });
  };

  const handleModalClose = () => {
    setShowCreateModal(false);
    setEditingCycle(null);
  };

  const filteredCycles = payCycles.filter(cycle =>
    cycle.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cycle.company_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen p-6 relative bg-slate-50">

      {/* Background Ambience */}
      <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-200/30 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-200/30 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3 tracking-tight">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25 text-white">
                <FiCalendar size={24} />
              </div>
              Pay Cycles
            </h1>
            <p className="text-slate-500 mt-2 ml-1 font-medium italic">Manage payroll periods and schedules</p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative group flex-1 md:w-64">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input
                type="text"
                placeholder="Search cycles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-white/60 backdrop-blur-sm border border-white/60 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-100 outline-none transition-all placeholder-slate-400 font-medium"
              />
            </div>

            <button
              onClick={fetchPayCycles}
              className="p-3 bg-white/60 hover:bg-white border border-white/60 rounded-xl text-slate-500 hover:text-indigo-600 hover:shadow-md transition-all backdrop-blur-sm"
              title="Refresh"
            >
              <FiRefreshCw className={loading ? "animate-spin" : ""} size={20} />
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all whitespace-nowrap"
            >
              <FiPlus /> Add Cycle
            </motion.button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-100 border-t-indigo-500"></div>
          </div>
        ) : filteredCycles.length === 0 ? (
          <div className="text-center py-24 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] shadow-sm">
            <div className="w-20 h-20 bg-white/50 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-200">
              <FiCalendar size={40} />
            </div>
            <p className="text-slate-500 text-lg font-bold">No pay cycles found</p>
            <p className="text-slate-400 text-sm mt-1">Create a new one to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredCycles.map((cycle, idx) => (
                <motion.div
                  key={cycle.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <PayCycleCard
                    payCycle={cycle}
                    companies={companies}
                    onViewDetails={() => setSelectedCycle(cycle)}
                    onEdit={() => handleEdit(cycle)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Modals */}
      <CreatePayCycle
        open={showCreateModal}
        onClose={handleModalClose}
        onSave={handleCreateSuccess}
        companies={companies}
        initialData={editingCycle}
      />

      <PayCycleDetails
        open={!!selectedCycle}
        onClose={() => setSelectedCycle(null)}
        payCycle={selectedCycle}
        companies={companies}
      />
    </div>
  );
};

export default PayCycle;