// src/components/Compliance/ComplianceCard.js
import {
  FiEdit,
  FiDollarSign,
  FiPercent,
  FiCalendar,
  FiMapPin,
  FiHome,
} from "react-icons/fi";
import { motion } from "framer-motion";

const ComplianceCard = ({ compliance, companies, onEdit, onViewDetails }) => {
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

    return `px-2 py-1 rounded-full text-xs font-medium ${
      typeColors[type] || "bg-gray-100 text-gray-800"
    }`;
  };

  const getStatusBadge = (effectiveTo) => {
    const isActive = !effectiveTo || new Date(effectiveTo) > new Date();
    return isActive
      ? "px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-medium"
      : "px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-medium";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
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
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employee Rate:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatPercentage(value.emp_rate)}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employer EPF:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatPercentage(value.er_epf_rate)}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employer EPS:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatPercentage(value.er_eps_rate)}
        </span>
      </div>
      {value.wage_cap && (
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-gray-400">Wage Cap:</span>
          <span className="font-medium text-gray-900 dark:text-white">
            {formatCurrency(value.wage_cap)}
          </span>
        </div>
      )}
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Base Tag:</span>
        <span className="font-medium text-gray-900 dark:text-white text-xs">
          {value.base_tag}
        </span>
      </div>
    </div>
  );

  const renderESIDetails = (value) => (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employee Rate:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatPercentage(value.emp_rate)}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employer Rate:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatPercentage(value.er_rate)}
        </span>
      </div>
      {value.threshold && (
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-gray-400">Threshold:</span>
          <span className="font-medium text-gray-900 dark:text-white">
            {formatCurrency(value.threshold)}
          </span>
        </div>
      )}
      {value.entry_rule && (
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-gray-400">Entry Rule:</span>
          <span className="font-medium text-gray-900 dark:text-white text-xs">
            {value.entry_rule}
          </span>
        </div>
      )}
    </div>
  );

  const renderPTDetails = (value) => (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Slabs:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {value.slabs?.length || 0} tax slabs
        </span>
      </div>
      {value.state && (
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-gray-400">State:</span>
          <span className="font-medium text-gray-900 dark:text-white">
            {value.state}
          </span>
        </div>
      )}
    </div>
  );

  const renderLWFDetails = (value) => (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employee:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatCurrency(value.emp_amount || 0)}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-500 dark:text-gray-400">Employer:</span>
        <span className="font-medium text-gray-900 dark:text-white">
          {formatCurrency(value.er_amount || 0)}
        </span>
      </div>
    </div>
  );

  const renderTypeDetails = () => {
    if (!compliance.value) return null;

    switch (compliance.type) {
      case "PF":
        return renderPFDetails(compliance.value);
      case "ESI":
        return renderESIDetails(compliance.value);
      case "PT":
        return renderPTDetails(compliance.value);
      case "LWF":
        return renderLWFDetails(compliance.value);
      default:
        return null;
    }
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
            {compliance.type} Configuration
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {getCompanyName(compliance.scope_company_id)}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className={getStatusBadge(compliance.effective_to)}>
            {compliance.effective_to &&
            new Date(compliance.effective_to) < new Date()
              ? "Expired"
              : "Active"}
          </span>
          <button
            onClick={onViewDetails}
            className="p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
          >
            <FiPercent className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiMapPin className="w-4 h-4 mr-2" />
            State
          </span>
          <span className={getTypeBadge(compliance.type)}>
            {compliance.scope_state || "All States"}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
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

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiCalendar className="w-4 h-4 mr-2" />
            Effective From
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {formatDate(compliance.effective_from)}
          </span>
        </div>

        {compliance.effective_to && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400 flex items-center">
              <FiCalendar className="w-4 h-4 mr-2" />
              Effective To
            </span>
            <span className="font-medium text-gray-900 dark:text-white">
              {formatDate(compliance.effective_to)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400 flex items-center">
            <FiDollarSign className="w-4 h-4 mr-2" />
            Priority
          </span>
          <span className="font-medium text-gray-900 dark:text-white">
            {compliance.priority}
          </span>
        </div>
      </div>

      {/* Type-specific Details */}
      {renderTypeDetails()}

      {/* Actions */}
      <div className="flex space-x-2 pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onEdit}
          className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl text-sm font-medium transition-colors flex items-center justify-center space-x-2"
        >
          <FiEdit className="w-4 h-4" />
          <span>Edit</span>
        </button>
      </div>
    </motion.div>
  );
};

export default ComplianceCard;
