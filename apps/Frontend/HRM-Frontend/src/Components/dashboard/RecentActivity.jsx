// src/components/dashboard/RecentActivity.jsx
import { useState, useEffect } from "react";
import { FiClock, FiCheckCircle, FiXCircle, FiActivity } from "react-icons/fi";
import attendanceService from "../../services/attendanceService";

const RecentActivity = ({ isAdmin }) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivity();
    // Poll every 30 seconds
    const interval = setInterval(fetchActivity, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchActivity = async () => {
    try {
      // Use punches as a proxy for activity, sorted by time desc
      const response = await attendanceService.getLatestPunches({ limit: 5 });
      setActivities(response.data || []);
      setLoading(false);
    } catch (error) {
      console.error("Failed to load activity", error);
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    // Punches are usually "present" implicit, but we can check if they are late/etc if backend provided
    // For now showing simple icons based on direction
    return <FiClock className="w-4 h-4 text-blue-500" />;
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
          Recent Activity
        </h2>
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-gray-100 dark:bg-gray-700 rounded-lg"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
        Recent Activity
      </h2>
      <div className="space-y-4">
        {activities.length === 0 ? (
          <div className="text-center text-gray-400 py-4">No recent activity</div>
        ) : (
          activities.map((activity) => (
            <div key={activity.id} className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 dark:text-blue-300 font-medium text-sm">
                    {activity.direction === "in" ? "IN" : "OUT"}
                  </span>
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {activity.employee_id ? `Employee #${activity.employee_id}` : "You"}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Punched {activity.direction?.toUpperCase()} via {activity.method}
                </p>
              </div>
              <div className="text-xs text-gray-400">
                {new Date(activity.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecentActivity;
