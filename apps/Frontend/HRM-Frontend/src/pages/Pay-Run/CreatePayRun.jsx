// src/components/PayRun/CreatePayRun.js
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiSave, FiCalendar } from "react-icons/fi";
import Api from "../../Api";

const CreatePayRun = ({ open, onClose, onSave, companies }) => {
  const [formData, setFormData] = useState({
    company_id: "",
    name: "",
    period_start: "",
    period_end: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (companies.length > 0 && !formData.company_id) {
      setFormData((prev) => ({
        ...prev,
        company_id: companies[0].id.toString(),
      }));
    }

    // Set default period to current month
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    setFormData((prev) => ({
      ...prev,
      period_start: firstDay.toISOString().split("T")[0],
      period_end: lastDay.toISOString().split("T")[0],
      name: `${firstDay.toLocaleDateString("en-IN", {
        month: "long",
      })} ${firstDay.getFullYear()}`,
    }));
  }, [companies]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validation
      if (
        !formData.company_id ||
        !formData.period_start ||
        !formData.period_end
      ) {
        throw new Error("Please fill in all required fields");
      }

      const startDate = new Date(formData.period_start);
      const endDate = new Date(formData.period_end);

      if (endDate < startDate) {
        throw new Error("End date must be after start date");
      }

      const payload = {
        ...formData,
        company_id: parseInt(formData.company_id),
      };

      const response = await Api.post("/api/v1/pay-runs", payload);

      if (response.data.success) {
        onSave(response.data.data);
        onClose();
        resetForm();
      } else {
        throw new Error(
          response.data.error?.message || "Failed to create pay run"
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message || err.message || "An error occurred"
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      company_id: companies.length > 0 ? companies[0].id.toString() : "",
      name: "",
      period_start: "",
      period_end: "",
    });
    setError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePeriodChange = (field, value) => {
    setFormData((prev) => {
      const newData = {
        ...prev,
        [field]: value,
      };

      // Auto-generate name based on period
      if (newData.period_start) {
        const startDate = new Date(newData.period_start);
        const month = startDate.toLocaleDateString("en-IN", { month: "long" });
        const year = startDate.getFullYear();
        newData.name = `${month} ${year}`;
      }

      return newData;
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-[#0009] bg-opacity-50 flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Create New Pay Run
              </h2>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-2xl transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6">
              {error && (
                <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-2xl text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                {/* Company */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Company *
                  </label>
                  <select
                    name="company_id"
                    value={formData.company_id}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Company</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Pay Run Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., August 2025 Payroll"
                  />
                </div>

                {/* Period Start */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Period Start *
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      name="period_start"
                      value={formData.period_start}
                      onChange={(e) =>
                        handlePeriodChange("period_start", e.target.value)
                      }
                      required
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiCalendar className="text-gray-400" />
                    </div>
                  </div>
                </div>

                {/* Period End */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Period End *
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      name="period_end"
                      value={formData.period_end}
                      onChange={(e) =>
                        handlePeriodChange("period_end", e.target.value)
                      }
                      required
                      min={formData.period_start}
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiCalendar className="text-gray-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-3 mt-6">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-2xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-2xl transition-colors flex items-center justify-center space-x-2"
                >
                  <FiSave className="w-4 h-4" />
                  <span>{loading ? "Creating..." : "Create Pay Run"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CreatePayRun;
