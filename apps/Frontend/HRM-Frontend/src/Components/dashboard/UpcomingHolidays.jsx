// src/components/dashboard/UpcomingHolidays.jsx
import { FiGift } from "react-icons/fi";

const UpcomingHolidays = () => {
  const holidays = [
    { id: 1, name: "New Year", date: "Jan 1, 2024", type: "National" },
    { id: 2, name: "Republic Day", date: "Jan 26, 2024", type: "National" },
    { id: 3, name: "Holi", date: "Mar 10, 2024", type: "Festival" },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
        Upcoming Holidays
      </h2>
      <div className="space-y-4">
        {holidays.map((holiday) => (
          <div key={holiday.id} className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                <FiGift className="w-5 h-5 text-red-600 dark:text-red-300" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {holiday.name}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {holiday.date} · {holiday.type}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UpcomingHolidays;
