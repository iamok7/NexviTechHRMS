// src/components/Trade/TradeCard.js
import {
  FiEdit,
  FiDollarSign,
  FiCalendar,
  FiMapPin,
  FiUser,
} from "react-icons/fi";
import { motion } from "framer-motion";

const TradeCard = ({ trade, onEdit, onEditRates, onViewDetails }) => {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusBadge = (isActive) => {
    return isActive
      ? "px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-medium"
      : "px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-medium";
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
            {trade.name}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">
            {trade.code}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className={getStatusBadge(trade.is_active)}>
            {trade.is_active ? "Active" : "Inactive"}
          </span>
          <button
            onClick={onViewDetails}
            className="p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
          >
            <FiUser className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rates */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
            <FiDollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Day Rate</p>
            <p className="font-semibold text-gray-900 dark:text-white">
              {formatCurrency(trade.per_day_rate)}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
            <FiDollarSign className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">OT Rate</p>
            <p className="font-semibold text-gray-900 dark:text-white">
              {formatCurrency(trade.ot_rate)}
            </p>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiMapPin className="w-4 h-4 mr-2" />
            Wage Zone
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {trade.min_wage_zone}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiUser className="w-4 h-4 mr-2" />
            Skill Level
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {trade.min_wage_skill}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiCalendar className="w-4 h-4 mr-2" />
            Effective From
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {new Date(trade.effective_from).toLocaleDateString()}
          </span>
        </div>

        {trade.effective_to && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400 flex items-center">
              <FiCalendar className="w-4 h-4 mr-2" />
              Effective To
            </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {new Date(trade.effective_to).toLocaleDateString()}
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
          <span>Edit Details</span>
        </button>
        <button
          onClick={onEditRates}
          className="flex-1 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-2xl text-sm font-medium transition-colors flex items-center justify-center space-x-2"
        >
          <FiDollarSign className="w-4 h-4" />
          <span>Update Rates</span>
        </button>
      </div>
    </motion.div>
  );
};

export default TradeCard;
