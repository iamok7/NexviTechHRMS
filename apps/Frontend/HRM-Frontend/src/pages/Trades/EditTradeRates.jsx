// src/components/Trade/EditTradeRates.js
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiSave, FiCalendar, FiDollarSign } from "react-icons/fi";
import Api from "../../Api";

const EditTradeRates = ({ open, onClose, trade, onSave }) => {
  const [formData, setFormData] = useState({
    per_day_rate: "",
    ot_rate: "",
    effective_from: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (trade) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      setFormData({
        per_day_rate: trade.per_day_rate || "",
        ot_rate: trade.ot_rate || "",
        effective_from: tomorrow.toISOString().split("T")[0],
      });
    }
  }, [trade]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (
        !formData.per_day_rate ||
        !formData.ot_rate ||
        !formData.effective_from
      ) {
        throw new Error("Please fill in all required fields");
      }

      if (formData.per_day_rate <= 0 || formData.ot_rate <= 0) {
        throw new Error("Rates must be positive numbers");
      }

      const effectiveFrom = new Date(formData.effective_from);
      const currentEffectiveFrom = new Date(trade.effective_from);

      if (effectiveFrom <= currentEffectiveFrom) {
        throw new Error(
          "New effective date must be after the current version's effective date"
        );
      }

      const payload = {
        per_day_rate: parseFloat(formData.per_day_rate),
        ot_rate: parseFloat(formData.ot_rate),
        effective_from: formData.effective_from,
      };

      const response = await Api.put(
        `/api/v1/trades/${trade.id}/rates`,
        payload
      );

      if (response.data.success) {
        onSave(response.data.data);
      } else {
        throw new Error(
          response.data.error?.message || "Failed to update rates"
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <AnimatePresence>
      {open && trade && (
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
                Update Trade Rates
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

              {/* Current Rates Info */}
              <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-2">
                  Current Rates (Effective from{" "}
                  {new Date(trade.effective_from).toLocaleDateString()})
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-blue-700 dark:text-blue-400">
                      Day Rate:
                    </span>
                    <div className="font-semibold text-blue-800 dark:text-blue-300">
                      {formatCurrency(trade.per_day_rate)}
                    </div>
                  </div>
                  <div>
                    <span className="text-blue-700 dark:text-blue-400">
                      OT Rate:
                    </span>
                    <div className="font-semibold text-blue-800 dark:text-blue-300">
                      {formatCurrency(trade.ot_rate)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {/* Per Day Rate */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    New Per Day Rate (₹) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="per_day_rate"
                      value={formData.per_day_rate}
                      onChange={handleChange}
                      required
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiDollarSign className="text-gray-400" />
                    </div>
                  </div>
                </div>

                {/* OT Rate */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    New OT Rate (₹) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="ot_rate"
                      value={formData.ot_rate}
                      onChange={handleChange}
                      required
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiDollarSign className="text-gray-400" />
                    </div>
                  </div>
                </div>

                {/* Effective From */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Effective From Date *
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      name="effective_from"
                      value={formData.effective_from}
                      onChange={handleChange}
                      required
                      min={
                        new Date(new Date().setDate(new Date().getDate() + 1))
                          .toISOString()
                          .split("T")[0]
                      }
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiCalendar className="text-gray-400" />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Must be after{" "}
                    {new Date(trade.effective_from).toLocaleDateString()}
                  </p>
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
                  className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white rounded-2xl transition-colors flex items-center justify-center space-x-2"
                >
                  <FiSave className="w-4 h-4" />
                  <span>{loading ? "Updating..." : "Update Rates"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default EditTradeRates;
