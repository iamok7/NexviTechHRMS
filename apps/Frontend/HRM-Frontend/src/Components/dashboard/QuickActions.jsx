import { FiPlus, FiCalendar, FiClock, FiUser } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

const QuickActions = ({ isAdmin }) => {
  const navigate = useNavigate();

  const actions = isAdmin
    ? [
        {
          id: 1,
          label: "Add Employee",
          icon: <FiPlus />,
          color: "blue",
          route: "/employees",
        },
        {
          id: 2,
          label: "Process Payroll",
          icon: <FiCalendar />,
          color: "green",
          route: "/pay-cycles",
        },
        {
          id: 3,
          label: "Approve Leaves",
          icon: <FiUser />,
          color: "yellow",
          route: "/emp-leave",
        },
        {
          id: 4,
          label: "Generate Reports",
          icon: <FiClock />,
          color: "purple",
          route: "/reports",
        },
      ]
    : [
        {
          id: 1,
          label: "Apply Leave",
          icon: <FiPlus />,
          color: "blue",
          route: "/emp-leave",
        },
        // {
        //   id: 2,
        //   label: "Punch In/Out",
        //   icon: <FiClock />,
        //   color: "green",
        //   route: "/punch",
        // },
        // {
        //   id: 4,
        //   label: "Update Profile",
        //   icon: <FiUser />,
        //   color: "purple",
        //   route: "/profile-update",
        // },
      ];

  const colorClasses = {
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-100",
    green: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100",
    yellow:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-100",
    purple:
      "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-100",
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
        Quick Actions
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => navigate(action.route)}
            className={`flex flex-col items-center justify-center p-4 rounded-xl ${
              colorClasses[action.color]
            } hover:opacity-90 transition-opacity`}
          >
            <span className="mb-2">{action.icon}</span>
            <span className="text-xs font-medium text-center">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;
