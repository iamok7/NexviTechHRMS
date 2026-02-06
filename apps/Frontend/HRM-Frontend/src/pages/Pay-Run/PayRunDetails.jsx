// src/components/PayRun/PayRunDetails.js
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiCalendar,
  FiDollarSign,
  FiUsers,
  FiHome,
  FiClock,
} from "react-icons/fi";
import PayRunActions from "./PayRunActions";
import PayRunItems from "./PayRunItems";
import { STATUS_COLORS } from "./payRunConstants";

const PayRunDetails = ({
  open,
  onClose,
  payRun,
  companies,
  onActionComplete,
}) => {
  const getCompanyName = (companyId) => {
    const company = companies.find((c) => c.id === companyId);
    return company ? company.name : `Company ${companyId}`;
  };

  const getStatusBadge = (status) => {
    return `px-3 py-1 rounded-full text-sm font-medium ${
      STATUS_COLORS[status] || STATUS_COLORS.draft
    }`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return "₹0";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (!payRun) return null;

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
            className="bg-white dark:bg-gray-800 rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {payRun.name || "Pay Run Details"}
                </h2>
                <p className="text-gray-500 dark:text-gray-400">
                  {getCompanyName(payRun.company_id)}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <span className={getStatusBadge(payRun.status)}>
                  {payRun.status}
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
            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-800 rounded-lg">
                      <FiCalendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Period
                      </p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {formatDate(payRun.period_start)} -{" "}
                        {formatDate(payRun.period_end)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 dark:bg-green-800 rounded-lg">
                      <FiHome className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Company
                      </p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {getCompanyName(payRun.company_id)}
                      </p>
                    </div>
                  </div>
                </div>

                {payRun.totals && (
                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-purple-100 dark:bg-purple-800 rounded-lg">
                        <FiUsers className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Employees
                        </p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {payRun.totals.count || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Totals Summary */}
              {payRun.totals && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          Gross Total
                        </p>
                        <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                          {formatCurrency(payRun.totals.gross)}
                        </p>
                      </div>
                      <FiDollarSign className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>

                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-green-700 dark:text-green-300">
                          Net Total
                        </p>
                        <p className="text-2xl font-bold text-green-800 dark:text-green-200">
                          {formatCurrency(payRun.totals.net)}
                        </p>
                      </div>
                      <FiDollarSign className="w-8 h-8 text-green-600 dark:text-green-400" />
                    </div>
                  </div>

                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-red-700 dark:text-red-300">
                          Total Deductions
                        </p>
                        <p className="text-2xl font-bold text-red-800 dark:text-red-200">
                          {formatCurrency(
                            (payRun.totals.gross || 0) -
                              (payRun.totals.net || 0)
                          )}
                        </p>
                      </div>
                      <FiDollarSign className="w-8 h-8 text-red-600 dark:text-red-400" />
                    </div>
                  </div>
                </div>
              )}

              {/* Timeline */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-2xl p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <FiClock className="w-5 h-5 mr-2" />
                  Timeline
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Created
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {formatDate(payRun.created_at)}
                    </p>
                  </div>
                  {payRun.calculated_at && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Calculated
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {formatDate(payRun.calculated_at)}
                      </p>
                    </div>
                  )}
                  {payRun.approved_at && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Approved
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {formatDate(payRun.approved_at)}
                      </p>
                    </div>
                  )}
                  {payRun.locked_at && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Locked
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {formatDate(payRun.locked_at)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Pay Run Actions
                </h3>
                <PayRunActions
                  payRun={payRun}
                  onActionComplete={onActionComplete}
                />
              </div>

              {/* Pay Run Items */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Employee Items
                </h3>
                <PayRunItems payRunId={payRun.id} />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PayRunDetails;
