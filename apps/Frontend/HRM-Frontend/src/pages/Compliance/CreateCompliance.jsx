// src/components/Compliance/CreateCompliance.js
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiSave,
  FiCalendar,
  FiPercent,
  FiDollarSign,
} from "react-icons/fi";
import Api from "../../Api";
import {
  COMPLIANCE_TYPES,
  INDIAN_STATES,
  BASE_TAGS,
  ENTRY_RULES,
} from "./complianceConstants";

const CreateCompliance = ({ open, onClose, onSave, companies }) => {
  const [formData, setFormData] = useState({
    type: "PF",
    company_id: "",
    state: "MH",
    effective_from: new Date().toISOString().split("T")[0],
    effective_to: "",
    priority: 100,
    value: {
      // PF specific
      base_tag: "BASIC_DA",
      emp_rate: 0.12,
      er_epf_rate: 0.0367,
      er_eps_rate: 0.0833,
      wage_cap: 15000,
      // ESI specific
      er_rate: 0.0325,
      threshold: 21000,
      entry_rule: "period_locking",
      // PT specific
      slabs: [],
      // LWF specific
      emp_amount: 0,
      er_amount: 0,
    },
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
  }, [companies]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validation
      if (!formData.type || !formData.effective_from) {
        throw new Error("Please fill in all required fields");
      }

      if (formData.priority < 0 || formData.priority > 999) {
        throw new Error("Priority must be between 0 and 999");
      }

      // Type-specific validation
      if (formData.type === "PF") {
        if (!formData.value.base_tag) {
          throw new Error("Base tag is required for PF");
        }
        if (
          formData.value.emp_rate <= 0 ||
          formData.value.er_epf_rate <= 0 ||
          formData.value.er_eps_rate <= 0
        ) {
          throw new Error("PF rates must be positive numbers");
        }
      } else if (formData.type === "ESI") {
        if (formData.value.emp_rate <= 0 || formData.value.er_rate <= 0) {
          throw new Error("ESI rates must be positive numbers");
        }
      }

      const payload = {
        ...formData,
        company_id: formData.company_id
          ? parseInt(formData.company_id)
          : undefined,
        scope_company_id: formData.company_id
          ? parseInt(formData.company_id)
          : undefined,
        scope_state: formData.state || undefined,
        priority: parseInt(formData.priority),
        effective_to: formData.effective_to || undefined,
      };

      // Clean up value object based on type
      const cleanValue = { ...formData.value };
      if (formData.type !== "PF") {
        delete cleanValue.base_tag;
        delete cleanValue.er_epf_rate;
        delete cleanValue.er_eps_rate;
        delete cleanValue.wage_cap;
      }
      if (formData.type !== "ESI") {
        delete cleanValue.er_rate;
        delete cleanValue.threshold;
        delete cleanValue.entry_rule;
      }
      if (formData.type !== "PT") {
        delete cleanValue.slabs;
      }
      if (formData.type !== "LWF") {
        delete cleanValue.emp_amount;
        delete cleanValue.er_amount;
      }

      payload.value = cleanValue;

      const response = await Api.post(
        "/api/v1/compliance/stat-config",
        payload
      );

      if (response.data.success) {
        onSave(response.data.data);
        onClose();
        resetForm();
      } else {
        throw new Error(
          response.data.error?.message ||
            "Failed to create compliance configuration"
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
      type: "PF",
      company_id: companies.length > 0 ? companies[0].id.toString() : "",
      state: "MH",
      effective_from: new Date().toISOString().split("T")[0],
      effective_to: "",
      priority: 100,
      value: {
        base_tag: "BASIC_DA",
        emp_rate: 0.12,
        er_epf_rate: 0.0367,
        er_eps_rate: 0.0833,
        wage_cap: 15000,
        er_rate: 0.0325,
        threshold: 21000,
        entry_rule: "period_locking",
        slabs: [],
        emp_amount: 0,
        er_amount: 0,
      },
    });
    setError("");
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;

    if (name.startsWith("value.")) {
      const field = name.replace("value.", "");
      setFormData((prev) => ({
        ...prev,
        value: {
          ...prev.value,
          [field]: type === "number" ? parseFloat(value) : value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === "number" ? parseFloat(value) : value,
      }));
    }
  };

  const renderPFFields = () => (
    <div className="space-y-4">
      <h4 className="font-medium text-blue-700 dark:text-blue-300">
        PF Configuration
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Base Tag *
          </label>
          <select
            name="value.base_tag"
            value={formData.value.base_tag}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {BASE_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Wage Cap (₹)
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.wage_cap"
              value={formData.value.wage_cap}
              onChange={handleChange}
              min="0"
              step="100"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiDollarSign className="text-gray-400" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employee Rate *
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.emp_rate"
              value={formData.value.emp_rate}
              onChange={handleChange}
              required
              min="0"
              max="1"
              step="0.0001"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiPercent className="text-gray-400" />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Current: {(formData.value.emp_rate * 100).toFixed(2)}%
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employer EPF Rate *
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.er_epf_rate"
              value={formData.value.er_epf_rate}
              onChange={handleChange}
              required
              min="0"
              max="1"
              step="0.0001"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiPercent className="text-gray-400" />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Current: {(formData.value.er_epf_rate * 100).toFixed(2)}%
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employer EPS Rate *
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.er_eps_rate"
              value={formData.value.er_eps_rate}
              onChange={handleChange}
              required
              min="0"
              max="1"
              step="0.0001"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiPercent className="text-gray-400" />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Current: {(formData.value.er_eps_rate * 100).toFixed(2)}%
          </p>
        </div>
      </div>
    </div>
  );

  const renderESIFields = () => (
    <div className="space-y-4">
      <h4 className="font-medium text-green-700 dark:text-green-300">
        ESI Configuration
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employee Rate *
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.emp_rate"
              value={formData.value.emp_rate}
              onChange={handleChange}
              required
              min="0"
              max="1"
              step="0.0001"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiPercent className="text-gray-400" />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Current: {(formData.value.emp_rate * 100).toFixed(2)}%
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employer Rate *
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.er_rate"
              value={formData.value.er_rate}
              onChange={handleChange}
              required
              min="0"
              max="1"
              step="0.0001"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiPercent className="text-gray-400" />
            </div>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Current: {(formData.value.er_rate * 100).toFixed(2)}%
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Threshold (₹)
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.threshold"
              value={formData.value.threshold}
              onChange={handleChange}
              min="0"
              step="100"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiDollarSign className="text-gray-400" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Entry Rule
          </label>
          <select
            name="value.entry_rule"
            value={formData.value.entry_rule}
            onChange={handleChange}
            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {ENTRY_RULES.map((rule) => (
              <option key={rule} value={rule}>
                {rule.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  const renderPTFields = () => (
    <div className="space-y-4">
      <h4 className="font-medium text-purple-700 dark:text-purple-300">
        Professional Tax Configuration
      </h4>
      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl">
        <p className="text-sm text-yellow-700 dark:text-yellow-400">
          PT configuration uses tax slabs. You can configure slabs after
          creating the base configuration.
        </p>
      </div>
    </div>
  );

  const renderLWFFields = () => (
    <div className="space-y-4">
      <h4 className="font-medium text-orange-700 dark:text-orange-300">
        LWF Configuration
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employee Amount (₹)
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.emp_amount"
              value={formData.value.emp_amount}
              onChange={handleChange}
              min="0"
              step="1"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiDollarSign className="text-gray-400" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Employer Amount (₹)
          </label>
          <div className="relative">
            <input
              type="number"
              name="value.er_amount"
              value={formData.value.er_amount}
              onChange={handleChange}
              min="0"
              step="1"
              className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiDollarSign className="text-gray-400" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTypeSpecificFields = () => {
    switch (formData.type) {
      case "PF":
        return renderPFFields();
      case "ESI":
        return renderESIFields();
      case "PT":
        return renderPTFields();
      case "LWF":
        return renderLWFFields();
      default:
        return null;
    }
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
            className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Create Compliance Configuration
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* Compliance Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Compliance Type *
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {COMPLIANCE_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Company */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Company
                  </label>
                  <select
                    name="company_id"
                    value={formData.company_id}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Companies</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* State */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    State *
                  </label>
                  <select
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {INDIAN_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Priority *
                  </label>
                  <input
                    type="number"
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    required
                    min="0"
                    max="999"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Lower numbers have higher priority
                  </p>
                </div>

                {/* Effective From */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Effective From *
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      name="effective_from"
                      value={formData.effective_from}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiCalendar className="text-gray-400" />
                    </div>
                  </div>
                </div>

                {/* Effective To */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Effective To
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      name="effective_to"
                      value={formData.effective_to}
                      onChange={handleChange}
                      min={formData.effective_from}
                      className="w-full px-3 py-2 pl-10 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiCalendar className="text-gray-400" />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Leave empty for ongoing configuration
                  </p>
                </div>
              </div>

              {/* Type-specific Fields */}
              {renderTypeSpecificFields()}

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
                  <span>
                    {loading ? "Creating..." : "Create Configuration"}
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

export default CreateCompliance;
