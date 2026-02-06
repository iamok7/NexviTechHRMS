// src/components/Trade/TradeDetails.js
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiCalendar,
  FiMapPin,
  FiUser,
  FiDollarSign,
  FiClock,
} from "react-icons/fi";

const TradeDetails = ({ open, onClose, trade }) => {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusBadge = (isActive) => {
    return isActive
      ? "px-3 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-sm font-medium"
      : "px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-sm font-medium";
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
            className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {trade.name}
                </h2>
                <p className="text-gray-500 dark:text-gray-400 font-mono">
                  {trade.code}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <span className={getStatusBadge(trade.is_active)}>
                  {trade.is_active ? "Active" : "Inactive"}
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
              {/* Rates Section */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <FiDollarSign className="w-5 h-5 mr-2 text-blue-500" />
                  Rate Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
                        <FiClock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          Per Day Rate
                        </p>
                        <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                          {formatCurrency(trade.per_day_rate)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg">
                        <FiClock className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <p className="text-sm text-green-700 dark:text-green-300">
                          Overtime Rate
                        </p>
                        <p className="text-2xl font-bold text-green-800 dark:text-green-200">
                          {formatCurrency(trade.ot_rate)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Details Section */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <FiUser className="w-5 h-5 mr-2 text-purple-500" />
                  Trade Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiMapPin className="w-4 h-4 mr-2" />
                      Wage Zone
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {trade.min_wage_zone}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiUser className="w-4 h-4 mr-2" />
                      Skill Level
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {trade.min_wage_skill}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center">
                      <FiCalendar className="w-4 h-4 mr-2" />
                      Effective From
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatDate(trade.effective_from)}
                    </span>
                  </div>

                  {trade.effective_to && (
                    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                      <span className="text-gray-500 dark:text-gray-400 flex items-center">
                        <FiCalendar className="w-4 h-4 mr-2" />
                        Effective To
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formatDate(trade.effective_to)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl md:col-span-2">
                    <span className="text-gray-500 dark:text-gray-400">
                      Created At
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatDate(trade.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl">
                <h4 className="font-medium text-yellow-800 dark:text-yellow-300 mb-2">
                  About Trade Management
                </h4>
                <p className="text-sm text-yellow-700 dark:text-yellow-400">
                  Trade rates are versioned by effective dates. When updating
                  rates, a new version is created starting from the specified
                  effective date, and the previous version is automatically
                  ended.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TradeDetails;
