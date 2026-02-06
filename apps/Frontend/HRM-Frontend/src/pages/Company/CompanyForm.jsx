// src/pages/Companies/CompanyForm.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiSave } from "react-icons/fi";
import Api from "../../Api";
import Swal from "sweetalert2";

const CompanyForm = ({ open, onClose, company, onSave }) => {
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    is_active: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (company) {
      setFormData({
        code: company.code || "",
        name: company.name || "",
        is_active: company.is_active !== undefined ? company.is_active : true,
      });
    } else {
      setFormData({
        code: "",
        name: "",
        is_active: true,
      });
    }
  }, [company]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validation
      if (!formData.code || !formData.name) {
        throw new Error("Please fill in all required fields");
      }
      if (formData.code.length > 10) {
        throw new Error("Company code must be 10 characters or less");
      }

      let response;
      if (company) {
        // Update existing company
        response = await Api.put(
          `/api/v1/master/companies/${company.id}`,
          formData
        );
        Swal.fire({
          icon: "success",
          title: "Updated!",
          text: "Company updated successfully.",
          timer: 2000,
          showConfirmButton: false,
          customClass: {
            popup: 'rounded-3xl',
            container: 'backdrop-blur-sm'
          }
        });
      } else {
        // Create new company
        response = await Api.post("/api/v1/master/companies", formData);
        Swal.fire({
          icon: "success",
          title: "Created!",
          text: "Company added successfully.",
          timer: 2000,
          showConfirmButton: false,
          customClass: {
            popup: 'rounded-3xl',
            container: 'backdrop-blur-sm'
          }
        });
      }

      // Pass the API response to parent
      onSave(response.data);

      // Close modal/form
      setFormData({ code: "", name: "", is_active: true });
    } catch (err) {
      console.error("Error saving company:", err);
      setError(
        err.response?.data?.message || err.message || "Something went wrong"
      );

      Swal.fire({
        icon: "error",
        title: "Oops...",
        text:
          err.response?.data?.message || err.message || "Something went wrong",
        customClass: {
          popup: 'rounded-3xl',
          container: 'backdrop-blur-sm'
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="bg-white/90 backdrop-blur-xl border border-white/60 rounded-3xl max-w-md w-full shadow-2xl shadow-slate-200/50 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#1D90D9] to-[#ff6b4a]" />
            {/* Header */}
            <div className="flex items-center justify-between p-8 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                  {company ? "Edit Company" : "New Company"}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-8">
              {error && (
                <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl text-sm border border-rose-100 font-bold animate-pulse">
                  {error}
                </div>
              )}

              <div className="space-y-6">
                {/* Company Code */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">
                    Company Code *
                  </label>
                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleChange}
                    required
                    maxLength={10}
                    placeholder="e.g., TECHCORP"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/50 focus:border-[#ff6b4a] transition-all font-mono uppercase shadow-sm"
                  />
                  <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                    Max 10 characters unique identifier.
                  </p>
                </div>

                {/* Company Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter company full name"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b4a]/50 focus:border-[#ff6b4a] transition-all font-medium shadow-sm"
                  />
                </div>

                {/* Active Status */}
                <div className="flex items-center space-x-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <input
                    type="checkbox"
                    name="is_active"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={handleChange}
                    className="w-6 h-6 text-[#ff6b4a] bg-white border-slate-300 rounded-lg focus:ring-[#ff6b4a] transition-all cursor-pointer"
                  />
                  <label
                    htmlFor="is_active"
                    className="text-sm font-bold text-slate-700 cursor-pointer select-none"
                  >
                    Active Status
                  </label>
                </div>

                {!formData.is_active && (
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                    <p className="text-xs font-bold text-amber-600">
                      Inactive companies won't be available for new employee assignments.
                    </p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex space-x-4 mt-8">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all font-bold border border-slate-200 shadow-sm uppercase tracking-wider text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-3.5 text-white rounded-xl transition-all flex items-center justify-center space-x-2 font-bold shadow-lg shadow-orange-200 uppercase tracking-wider text-xs hover:bg-[#e05e40]"
                  style={{ backgroundColor: '#ff6b4a' }}
                >
                  <FiSave className="w-4 h-4" />
                  <span>
                    {loading ? "Saving..." : company ? "Update Company" : "Create Company"}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CompanyForm;
