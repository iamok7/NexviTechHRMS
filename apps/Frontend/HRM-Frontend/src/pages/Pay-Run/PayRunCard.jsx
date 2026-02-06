// src/components/PayRun/PayRunCard.js
import {
  FiCalendar,
  FiDollarSign,
  FiUsers,
  FiEdit,
  FiEye,
} from "react-icons/fi";
import { motion } from "framer-motion";
import { STATUS_COLORS } from "./payRunConstants";

const PayRunCard = ({ payRun, companies, onEdit, onViewDetails }) => {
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
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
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

  const getDateRange = (start, end) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const month = startDate.toLocaleDateString("en-IN", { month: "long" });
    const year = startDate.getFullYear();
    return `${month} ${year}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {payRun.name ||
              getDateRange(payRun.period_start, payRun.period_end)}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {getCompanyName(payRun.company_id)}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className={getStatusBadge(payRun.status)}>{payRun.status}</span>
          <button
            onClick={onViewDetails}
            className="p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
          >
            <FiEye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Period Information */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiCalendar className="w-4 h-4 mr-2" />
            Period
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {formatDate(payRun.period_start)} - {formatDate(payRun.period_end)}
          </span>
        </div>

        {/* Totals */}
        {payRun.totals && (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400 flex items-center">
                <FiUsers className="w-4 h-4 mr-2" />
                Employees
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {payRun.totals.count || 0}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400 flex items-center">
                <FiDollarSign className="w-4 h-4 mr-2" />
                Gross Total
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {formatCurrency(payRun.totals.gross)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400 flex items-center">
                <FiDollarSign className="w-4 h-4 mr-2" />
                Net Total
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {formatCurrency(payRun.totals.net)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Timeline */}
      <div className="space-y-2 mb-4">
        {payRun.calculated_at && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-gray-400">Calculated</span>
            <span className="text-gray-900 dark:text-white">
              {formatDate(payRun.calculated_at)}
            </span>
          </div>
        )}
        {payRun.approved_at && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-gray-400">Approved</span>
            <span className="text-gray-900 dark:text-white">
              {formatDate(payRun.approved_at)}
            </span>
          </div>
        )}
        {payRun.locked_at && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500 dark:text-gray-400">Locked</span>
            <span className="text-gray-900 dark:text-white">
              {formatDate(payRun.locked_at)}
            </span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex space-x-2 pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onEdit}
          className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl text-sm font-medium transition-colors flex items-center justify-center space-x-2"
        >
          <FiEdit className="w-4 h-4" />
          <span>View Details</span>
        </button>
      </div>
    </motion.div>
  );
};

export default PayRunCard;
