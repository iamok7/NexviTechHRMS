// src/components/Compliance/ComplianceDetails.js
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiCalendar,
  FiHome,
  FiPercent,
  FiDollarSign,
  FiMapPin,
} from "react-icons/fi";

const ComplianceDetails = ({ open, onClose, compliance, companies }) => {
  const getCompanyName = (companyId) => {
    const company = companies.find((c) => c.id === companyId);
    return company ? company.name : `Company ${companyId}`;
  };

  const getTypeBadge = (type) => {
    const typeColors = {
      PF: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      ESI: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      PT: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      LWF: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
    };

    return `px-3 py-1 rounded-full text-sm font-medium ${
      typeColors[type] || "bg-gray-100 text-gray-800"
    }`;
  };

  const getStatusBadge = (effectiveTo) => {
    const isActive = !effectiveTo || new Date(effectiveTo) > new Date();
    return isActive
      ? "px-3 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-sm font-medium"
      : "px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-sm font-medium";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatPercentage = (value) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const renderPFDetails = (value) => (
    <div className="space-y-4">
      <h4 className="text-lg font-semibold text-blue-700 dark:text-blue-300 mb-4 flex items-center">
        <FiPercent className="w-5 h-5 mr-2" />
        PF Configuration Details
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
              <FiPercent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Employee Rate
              </p>
              <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                {formatPercentage(value.emp_rate)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
              <FiPercent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Employer EPF Rate
              </p>
              <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                {formatPercentage(value.er_epf_rate)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
              <FiPercent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Employer EPS Rate
              </p>
              <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                {formatPercentage(value.er_eps_rate)}
              </p>
            </div>
          </div>
        </div>

        {value.wage_cap && (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
                <FiDollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Wage Cap
                </p>
                <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                  {formatCurrency(value.wage_cap)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl md:col-span-2">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
              <FiPercent className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Base Tag
              </p>
              <p className="text-lg font-bold text-blue-800 dark:text-blue-200">
                {value.base_tag}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderESIDetails = (value) => (
    <div className="space-y-4">
      <h4 className="text-lg font-semibold text-green-700 dark:text-green-300 mb-4 flex items-center">
        <FiPercent className="w-5 h-5 mr-2" />
        ESI Configuration Details
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg">
              <FiPercent className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-green-700 dark:text-green-300">
                Employee Rate
              </p>
              <p className="text-2xl font-bold text-green-800 dark:text-green-200">
                {formatPercentage(value.emp_rate)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg">
              <FiPercent className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-green-700 dark:text-green-300">
                Employer Rate
              </p>
              <p className="text-2xl font-bold text-green-800 dark:text-green-200">
                {formatPercentage(value.er_rate)}
              </p>
            </div>
          </div>
        </div>

        {value.threshold && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg">
                <FiDollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-green-700 dark:text-green-300">
                  Threshold
                </p>
                <p className="text-2xl font-bold text-green-800 dark:text-green-200">
                  {formatCurrency(value.threshold)}
                </p>
              </div>
            </div>
          </div>
        )}

        {value.entry_rule && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg">
                <FiPercent className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-green-700 dark:text-green-300">
                  Entry Rule
                </p>
                <p className="text-lg font-bold text-green-800 dark:text-green-200">
                  {value.entry_rule.replace("_", " ").toUpperCase()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderTypeDetails = () => {
    if (!compliance?.value) return null;

    switch (compliance.type) {
      case "PF":
        return renderPFDetails(compliance.value);
      case "ESI":
        return renderESIDetails(compliance.value);
      case "PT":
        return (
          <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-2xl">
            <h4 className="text-lg font-semibold text-purple-700 dark:text-purple-300 mb-4">
              PT Configuration
            </h4>
            <p className="text-purple-600 dark:text-purple-400">
              Professional Tax configuration with{" "}
              {compliance.value.slabs?.length || 0} tax slabs.
            </p>
          </div>
        );
      case "LWF":
        return (
          <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl">
            <h4 className="text-lg font-semibold text-orange-700 dark:text-orange-300 mb-4">
              LWF Configuration
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-orange-600 dark:text-orange-400">
                  Employee Amount
                </p>
                <p className="text-xl font-bold text-orange-700 dark:text-orange-300">
                  {formatCurrency(compliance.value.emp_amount || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-orange-600 dark:text-orange-400">
                  Employer Amount
                </p>
                <p className="text-xl font-bold text-orange-700 dark:text-orange-300">
                  {formatCurrency(compliance.value.er_amount || 0)}
                </p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  if (!compliance) return null;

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
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {compliance.type} Compliance Configuration
                </h2>
                <p className="text-gray-500 dark:text-gray-400">
                  Configuration ID: {compliance.id}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <span className={getStatusBadge(compliance.effective_to)}>
                  {compliance.effective_to &&
                  new Date(compliance.effective_to) < new Date()
                    ? "Expired"
                    : "Active"}
                </span>
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-2xl transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Basic Information */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiPercent className="w-4 h-4 mr-2" />
                      Type
                    </span>
                    <span className={getTypeBadge(compliance.type)}>
                      {compliance.type}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiMapPin className="w-4 h-4 mr-2" />
                      State
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {compliance.scope_state || "All States"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiHome className="w-4 h-4 mr-2" />
                      Company
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {compliance.scope_company_id
                        ? getCompanyName(compliance.scope_company_id)
                        : "All Companies"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiDollarSign className="w-4 h-4 mr-2" />
                      Priority
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {compliance.priority}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiCalendar className="w-4 h-4 mr-2" />
                      Effective From
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatDate(compliance.effective_from)}
                    </span>
                  </div>

                  {compliance.effective_to && (
                    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                      <span className="text-gray-500 dark:text-gray-400 flex items-center">
                        <FiCalendar className="w-4 h-4 mr-2" />
                        Effective To
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formatDate(compliance.effective_to)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Type-specific Details */}
              {renderTypeDetails()}

              {/* Additional Information */}
              <div className="mt-8 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl">
                <h4 className="font-medium text-yellow-800 dark:text-yellow-300 mb-2">
                  About Compliance Configuration
                </h4>
                <p className="text-sm text-yellow-700 dark:text-yellow-400">
                  Compliance configurations are resolved based on priority and
                  scope. Company-specific configurations take precedence over
                  state-specific ones, which take precedence over global
                  configurations.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ComplianceDetails;
