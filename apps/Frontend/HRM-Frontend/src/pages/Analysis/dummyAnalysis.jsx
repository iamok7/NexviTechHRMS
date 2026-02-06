import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useTheme } from "../../context/ThemeProvider";

const AnalyticsDashboard = () => {
  //   const [isDark, setIsDark] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [timeRange, setTimeRange] = useState("week");
  const [analyticsData, setAnalyticsData] = useState(null);

  // Generate realistic analytics data based on current dates
  const generateAnalyticsData = () => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    // Generate last 7 days for weekly view
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toISOString().split("T")[0],
        day: date.toLocaleDateString("en-US", { weekday: "short" }),
        present: Math.floor(Math.random() * 80) + 20, // 20-100 employees
        absent: Math.floor(Math.random() * 15) + 1,
        late: Math.floor(Math.random() * 12) + 1,
        overtime: Math.floor(Math.random() * 25) + 5,
      };
    });

    // Generate monthly data for current year
    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(currentYear, i).toLocaleDateString("en-US", {
        month: "short",
      }),
      attendance: Math.floor(Math.random() * 85) + 10,
      productivity: Math.floor(Math.random() * 20) + 80, // 80-100%
      leaves: Math.floor(Math.random() * 8) + 1,
    }));

    // Department-wise distribution
    const departmentData = [
      { name: "Engineering", value: 35, color: "#8884d8" },
      { name: "Sales", value: 25, color: "#82ca9d" },
      { name: "Marketing", value: 15, color: "#ffc658" },
      { name: "HR", value: 10, color: "#ff8042" },
      { name: "Operations", value: 15, color: "#0088fe" },
    ];

    // Key metrics
    const metrics = {
      totalEmployees: 143,
      presentToday: 128,
      absentToday: 15,
      attendanceRate: 89.5,
      avgHours: 8.7,
      overtimeHours: 42,
      lateArrivals: 8,
    };

    return {
      weekly: last7Days,
      monthly: monthlyData,
      departments: departmentData,
      metrics,
      currentPeriod: `${currentDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })}`,
    };
  };

  useEffect(() => {
    setAnalyticsData(generateAnalyticsData());
  }, [timeRange]);

  if (!analyticsData) return <div>Loading analytics...</div>;

  const { weekly, monthly, departments, metrics, currentPeriod } =
    analyticsData;

  return (
    <div
      className={`min-h-screen p-6 transition-colors duration-200 ${
        isDark ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-900"
      }`}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">HR Analytics Dashboard</h1>
          <p className={`mt-2 ${isDark ? "text-gray-400" : "text-gray-600"}`}>
            Real-time insights and workforce analytics • {currentPeriod}
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className={`px-3 py-2 rounded-lg border ${
              isDark
                ? "bg-gray-800 border-gray-700 text-white"
                : "bg-white border-gray-300 text-gray-900"
            }`}
          >
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
          </select>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Total Employees"
          value={metrics.totalEmployees}
          change="+2.1%"
          isDark={isDark}
          icon="👥"
        />
        <MetricCard
          title="Present Today"
          value={metrics.presentToday}
          change="+1.2%"
          isDark={isDark}
          icon="✅"
        />
        <MetricCard
          title="Attendance Rate"
          value={`${metrics.attendanceRate}%`}
          change="+0.8%"
          isDark={isDark}
          icon="📊"
        />
        <MetricCard
          title="Avg. Hours"
          value={metrics.avgHours}
          change="-0.3%"
          isDark={isDark}
          icon="⏰"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Attendance Trend */}
        <ChartContainer title="Attendance Trend (Last 7 Days)" isDark={isDark}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={weekly}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? "#374151" : "#e5e7eb"}
              />
              <XAxis dataKey="day" stroke={isDark ? "#9ca3af" : "#6b7280"} />
              <YAxis stroke={isDark ? "#9ca3af" : "#6b7280"} />
              <Tooltip
                contentStyle={
                  isDark
                    ? {
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        color: "white",
                      }
                    : {}
                }
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="present"
                stroke="#8884d8"
                strokeWidth={2}
                name="Present"
              />
              <Line
                type="monotone"
                dataKey="absent"
                stroke="#ff8042"
                strokeWidth={2}
                name="Absent"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Department Distribution */}
        <ChartContainer title="Department Distribution" isDark={isDark}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={departments}
                cx="50%"
                cy="50%"
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
              >
                {departments.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={
                  isDark
                    ? {
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        color: "white",
                      }
                    : {}
                }
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Bottom Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overtime Hours */}
        <ChartContainer title="Overtime & Late Arrivals" isDark={isDark}>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={weekly}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? "#374151" : "#e5e7eb"}
              />
              <XAxis dataKey="day" stroke={isDark ? "#9ca3af" : "#6b7280"} />
              <YAxis stroke={isDark ? "#9ca3af" : "#6b7280"} />
              <Tooltip
                contentStyle={
                  isDark
                    ? {
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        color: "white",
                      }
                    : {}
                }
              />
              <Legend />
              <Bar dataKey="overtime" fill="#82ca9d" name="Overtime Hours" />
              <Bar dataKey="late" fill="#ffc658" name="Late Arrivals" />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Monthly Performance */}
        <ChartContainer title="Monthly Performance Trends" isDark={isDark}>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={monthly}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? "#374151" : "#e5e7eb"}
              />
              <XAxis dataKey="month" stroke={isDark ? "#9ca3af" : "#6b7280"} />
              <YAxis stroke={isDark ? "#9ca3af" : "#6b7280"} />
              <Tooltip
                contentStyle={
                  isDark
                    ? {
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        color: "white",
                      }
                    : {}
                }
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="attendance"
                stroke="#8884d8"
                strokeWidth={2}
                name="Attendance %"
              />
              <Line
                type="monotone"
                dataKey="productivity"
                stroke="#82ca9d"
                strokeWidth={2}
                name="Productivity %"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Quick Stats Footer */}
      <div
        className={`mt-8 p-6 rounded-xl ${
          isDark ? "bg-gray-800" : "bg-white border border-gray-200"
        }`}
      >
        <h3 className="text-lg font-semibold mb-4">Quick Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div
            className={`p-3 rounded-lg ${
              isDark ? "bg-gray-700" : "bg-blue-50"
            }`}
          >
            <span className="font-medium">Peak Attendance:</span> Wednesday
            (94%)
          </div>
          <div
            className={`p-3 rounded-lg ${
              isDark ? "bg-gray-700" : "bg-green-50"
            }`}
          >
            <span className="font-medium">Best Department:</span> Engineering
            (96% attendance)
          </div>
          <div
            className={`p-3 rounded-lg ${
              isDark ? "bg-gray-700" : "bg-yellow-50"
            }`}
          >
            <span className="font-medium">Attention Needed:</span> Sales team
            late arrivals increased 15%
          </div>
        </div>
      </div>
    </div>
  );
};

// Reusable Metric Card Component
const MetricCard = ({ title, value, change, isDark, icon }) => (
  <div
    className={`p-6 rounded-xl transition-all duration-200 ${
      isDark
        ? "bg-gray-800 hover:bg-gray-750 border border-gray-700"
        : "bg-white hover:bg-gray-50 border border-gray-200 shadow-sm"
    }`}
  >
    <div className="flex justify-between items-start mb-2">
      <span className="text-2xl">{icon}</span>
      <span
        className={`text-sm font-medium ${
          change.startsWith("+") ? "text-green-500" : "text-red-500"
        }`}
      >
        {change}
      </span>
    </div>
    <h3
      className={`text-lg font-semibold mb-1 ${
        isDark ? "text-gray-300" : "text-gray-700"
      }`}
    >
      {title}
    </h3>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

// Reusable Chart Container Component
const ChartContainer = ({ title, children, isDark }) => (
  <div
    className={`p-6 rounded-xl ${
      isDark
        ? "bg-gray-800 border border-gray-700"
        : "bg-white border border-gray-200 shadow-sm"
    }`}
  >
    <h3
      className={`text-lg font-semibold mb-4 ${
        isDark ? "text-gray-300" : "text-gray-700"
      }`}
    >
      {title}
    </h3>
    {children}
  </div>
);

export default AnalyticsDashboard;
