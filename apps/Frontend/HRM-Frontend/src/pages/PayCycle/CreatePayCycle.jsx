// src/pages/PayCycle/CreatePayCycle.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiSave, FiCalendar, FiCheck } from "react-icons/fi";
import Api from "../../Api";

const ANCHOR_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

const CreatePayCycle = ({ open, onClose, onSave, companies, initialData = null }) => {
  const [level, setLevel] = useState("company"); // company, client, department

  const [formData, setFormData] = useState({
    company_id: "",
    client_id: "",
    department_id: "",
    start_day: 1,
  });

  const [clients, setClients] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!initialData;

  // Initialize from props
  useEffect(() => {
    if (open) {
      if (initialData) {
        // Edit Mode (Not fully supported yet for "View All", assuming create for now or basic edit)
        // If initialData is passed, we might need to deduce level. 
        // For now, let's treat this mostly as a Configuration Form.
        setFormData({
          company_id: initialData.company_id || "",
          client_id: initialData.client_id || "",
          department_id: initialData.department_id || "",
          start_day: initialData.pay_cycle_start_day || 1,
        });
      } else {
        // Create Mode
        setFormData({
          company_id: companies.length > 0 ? companies[0].id.toString() : "",
          client_id: "",
          department_id: "",
          start_day: 1,
        });
        setLevel("company");
      }
      setError("");
    }
  }, [initialData, companies, open]);

  // Fetch Clients/Depts when Company changes
  useEffect(() => {
    if (formData.company_id) {
      fetchClients(formData.company_id);
    }
  }, [formData.company_id]);

  // Fetch Depts when Company (and optional Client) changes
  useEffect(() => {
    if (formData.company_id) {
      fetchDepartments(formData.company_id, formData.client_id);
    }
  }, [formData.company_id, formData.client_id]);

  const fetchClients = async (companyId) => {
    try {
      const res = await Api.get(`/api/v1/clients?company_id=${companyId}`);
      if (res.data.success) {
        setClients(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch clients", err);
    }
  };

  const fetchDepartments = async (companyId, clientId) => {
    try {
      let url = `/api/v1/master/departments?company_id=${companyId}`;
      if (clientId) url += `&client_id=${clientId}`;
      const res = await Api.get(url);
      if (res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch departments", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      let entity_id = null;
      if (level === "company") entity_id = formData.company_id;
      else if (level === "client") entity_id = formData.client_id;
      else if (level === "department") entity_id = formData.department_id;

      if (!entity_id) {
        throw new Error(`Please select a ${level}`);
      }

      const payload = {
        level,
        entity_id: parseInt(entity_id),
        start_day: parseInt(formData.start_day),
      };

      const response = await Api.post("/api/v1/attendance/pay-cycle-config", payload);

      if (response.data.success) {
        onSave && onSave(response.data.data);
        onClose();
      } else {
        throw new Error(response.data.error?.message || "Failed to update configuration");
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message || err.message || "An error occurred"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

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
            className="bg-white/95 backdrop-blur-2xl border border-white rounded-[40px] shadow-2xl shadow-indigo-500/20 w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-slate-100 bg-white/50 sticky top-0 z-10 backdrop-blur-md">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl shadow-inner">
                  <FiCalendar size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                    Configure Pay Cycle
                  </h2>
                  <p className="text-sm text-slate-500 font-medium">
                    Set pay cycle start dates for specific entities
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-3 bg-slate-50 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                type="button"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              {error && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl text-sm font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                  {error}
                </div>
              )}

              {/* Level Selector */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 ml-1">
                  Apply To
                </label>
                <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl">
                  {['company', 'client', 'department'].map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLevel(l)}
                      className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all ${level === l
                        ? "bg-white text-indigo-600 shadow-sm"
                        : "text-slate-400 hover:text-slate-600"
                        }`}
                    >
                      {l.charAt(0).toUpperCase() + l.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Company Selection (Always Visible) */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                  Organization
                </label>
                <div className="relative">
                  <select
                    name="company_id"
                    value={formData.company_id}
                    onChange={handleChange}
                    required
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 hover:border-indigo-200 rounded-2xl text-slate-800 font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Select Company</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                </div>
              </div>

              {/* Client Selection (If Level >= Client) */}
              {(level === 'client' || level === 'department') && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                >
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Client {level === 'department' && <span className="text-slate-300 font-normal">(Optional Filter)</span>}
                  </label>
                  <div className="relative">
                    <select
                      name="client_id"
                      value={formData.client_id}
                      onChange={handleChange}
                      required={level === 'client'}
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 hover:border-indigo-200 rounded-2xl text-slate-800 font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all appearance-none cursor-pointer"
                    >
                      <option value="">{level === 'department' ? "All Clients (Filter)" : "Select Client"}</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                  </div>
                </motion.div>
              )}

              {/* Department Selection (If Level == Department) */}
              {level === 'department' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                >
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Department
                  </label>
                  <div className="relative">
                    <select
                      name="department_id"
                      value={formData.department_id}
                      onChange={handleChange}
                      required
                      className="w-full px-5 py-4 bg-slate-50 border border-slate-200 hover:border-indigo-200 rounded-2xl text-slate-800 font-bold focus:ring-4 focus:ring-indigo-100 outline-none transition-all appearance-none cursor-pointer"
                    >
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">▼</div>
                  </div>
                </motion.div>
              )}

              {/* Start Day Config */}
              <div className="pt-4 border-t border-slate-100">
                <label className="block text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 ml-1">
                  Pay Cycle Start Day
                </label>
                <div className="relative">
                  <select
                    name="start_day"
                    value={formData.start_day}
                    onChange={handleChange}
                    required
                    className="w-full px-5 py-4 bg-indigo-50/50 border border-indigo-100 hover:border-indigo-200 rounded-2xl text-indigo-900 font-black focus:ring-4 focus:ring-indigo-100 outline-none transition-all appearance-none cursor-pointer"
                  >
                    {ANCHOR_DAYS.map((day) => (
                      <option key={day} value={day}>
                        Day {day} {day === 1 ? "(Calendar Month)" : day === 26 ? "(Standard Payroll)" : ""}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-400">▼</div>
                </div>
                <p className="mt-2 text-xs text-slate-400 font-medium ml-1">
                  If set to 26, the cycle is <b>26th Previous Month - 25th Current Month</b>.
                </p>
              </div>

              {/* Footer Actions */}
              <div className="flex gap-4 pt-6 mt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:shadow-indigo-300 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed hover:-translate-y-0.5"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <FiSave size={20} />
                      <span>{isEdit ? "Update Configuration" : "Save Configuration"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CreatePayCycle;