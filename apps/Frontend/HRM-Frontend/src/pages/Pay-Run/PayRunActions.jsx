// src/components/PayRun/PayRunActions.js
import { useState } from "react";
import {
  FiDollarSign,
  FiCheck,
  FiLock,
  FiUnlock,
  FiRefreshCw,
} from "react-icons/fi";
import Api from "../../Api";

const PayRunActions = ({ payRun, onActionComplete }) => {
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  const handleAction = async (action) => {
    setLoading(action);
    setError("");

    try {
      let response;

      switch (action) {
        case "calculate":
          response = await Api.post(`/api/v1/pay-runs/${payRun.id}/calculate`);
          break;
        case "approve":
          response = await Api.post(`/api/v1/pay-runs/${payRun.id}/approve`);
          break;
        case "lock":
          response = await Api.post(`/api/v1/pay-runs/${payRun.id}/lock`);
          break;
        case "unlock":
          response = await Api.post(`/api/v1/pay-runs/${payRun.id}/unlock`);
          break;
        default:
          throw new Error("Unknown action");
      }

      if (response.data.success) {
        onActionComplete(response.data.data);
      } else {
        throw new Error(
          response.data.error?.message || `Failed to ${action} pay run`
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message || err.message || "An error occurred"
      );
    } finally {
      setLoading("");
    }
  };

  const getActionConfig = (action) => {
    const configs = {
      calculate: {
        label: "Calculate",
        icon: FiDollarSign,
        color: "blue",
        allowedStatuses: ["draft", "calculated"],
        loadingLabel: "Calculating...",
      },
      approve: {
        label: "Approve",
        icon: FiCheck,
        color: "green",
        allowedStatuses: ["calculated"],
        loadingLabel: "Approving...",
      },
      lock: {
        label: "Lock",
        icon: FiLock,
        color: "red",
        allowedStatuses: ["approved"],
        loadingLabel: "Locking...",
      },
      unlock: {
        label: "Unlock",
        icon: FiUnlock,
        color: "orange",
        allowedStatuses: ["locked"],
        loadingLabel: "Unlocking...",
      },
    };
    return configs[action] || {};
  };

  const isActionAllowed = (action) => {
    const config = getActionConfig(action);
    return config.allowedStatuses?.includes(payRun.status);
  };

  const getButtonClass = (color) => {
    const colorClasses = {
      blue: "bg-blue-500 hover:bg-blue-600 text-white",
      green: "bg-green-500 hover:bg-green-600 text-white",
      red: "bg-red-500 hover:bg-red-600 text-white",
      orange: "bg-orange-500 hover:bg-orange-600 text-white",
    };
    return `px-4 py-2 rounded-2xl font-medium transition-colors flex items-center space-x-2 ${
      colorClasses[color] || colorClasses.blue
    }`;
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-2xl text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {/* Calculate Button */}
        {isActionAllowed("calculate") && (
          <button
            onClick={() => handleAction("calculate")}
            disabled={loading === "calculate"}
            className={getButtonClass("blue")}
          >
            {loading === "calculate" ? (
              <FiRefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FiDollarSign className="w-4 h-4" />
            )}
            <span>
              {loading === "calculate"
                ? getActionConfig("calculate").loadingLabel
                : getActionConfig("calculate").label}
            </span>
          </button>
        )}

        {/* Approve Button */}
        {isActionAllowed("approve") && (
          <button
            onClick={() => handleAction("approve")}
            disabled={loading === "approve"}
            className={getButtonClass("green")}
          >
            {loading === "approve" ? (
              <FiRefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FiCheck className="w-4 h-4" />
            )}
            <span>
              {loading === "approve"
                ? getActionConfig("approve").loadingLabel
                : getActionConfig("approve").label}
            </span>
          </button>
        )}

        {/* Lock Button */}
        {isActionAllowed("lock") && (
          <button
            onClick={() => handleAction("lock")}
            disabled={loading === "lock"}
            className={getButtonClass("red")}
          >
            {loading === "lock" ? (
              <FiRefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FiLock className="w-4 h-4" />
            )}
            <span>
              {loading === "lock"
                ? getActionConfig("lock").loadingLabel
                : getActionConfig("lock").label}
            </span>
          </button>
        )}

        {/* Unlock Button */}
        {isActionAllowed("unlock") && (
          <button
            onClick={() => handleAction("unlock")}
            disabled={loading === "unlock"}
            className={getButtonClass("orange")}
          >
            {loading === "unlock" ? (
              <FiRefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FiUnlock className="w-4 h-4" />
            )}
            <span>
              {loading === "unlock"
                ? getActionConfig("unlock").loadingLabel
                : getActionConfig("unlock").label}
            </span>
          </button>
        )}
      </div>

      {/* Status Guide */}
      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
        <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-2">
          Pay Run Status Flow
        </h4>
        <div className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
          <div>
            <strong>Draft</strong> → Calculate → <strong>Calculated</strong>
          </div>
          <div>
            <strong>Calculated</strong> → Approve → <strong>Approved</strong>
          </div>
          <div>
            <strong>Approved</strong> → Lock → <strong>Locked</strong>
          </div>
          <div>
            <strong>Locked</strong> → Unlock → <strong>Approved</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayRunActions;
