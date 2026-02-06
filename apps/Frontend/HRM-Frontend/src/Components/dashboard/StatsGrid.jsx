import {
  FiUsers,
  FiClock,
  FiCalendar,
  FiDollarSign,
  FiGift,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";

const iconComponents = {
  users: FiUsers,
  clock: FiClock,
  calendar: FiCalendar,
  rupee: FaRupeeSign,
  gift: FiGift,
};

const colorClasses = {
  blue: "from-blue-500 to-blue-600",
  green: "from-green-500 to-green-600",
  yellow: "from-yellow-500 to-yellow-600",
  purple: "from-purple-500 to-purple-600",
};

const StatsGrid = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
      {stats.map((stat, index) => {
        const IconComponent = iconComponents[stat.icon] || FiUsers;
        const gradientClass =
          colorClasses[stat.color] || "from-gray-400 to-gray-600";

        return (
          <div
            key={index}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 p-6"
          >
            <div className="flex items-center">
              <div
                className={`p-3 rounded-xl bg-gradient-to-r ${gradientClass}`}
              >
                <IconComponent className="w-6 h-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stat.value}
                </p>
              </div>
              {stat.trend && (
                <div className="ml-auto">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      stat.trend.startsWith("+")
                        ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                        : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                    }`}
                  >
                    {stat.trend}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatsGrid;
