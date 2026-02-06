// src/pages/Dashboard.jsx
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import Topbar from "../Components/Topbar";
import Sidebar from "../Components/Sidebar";
import StatsGrid from "../Components/dashboard/StatsGrid";
import RecentActivity from "../Components/dashboard/RecentActivity";
import QuickActions from "../Components/dashboard/QuickActions";
import UpcomingHolidays from "../Components/dashboard/UpcomingHolidays";
import AdminHRDashboard from "../Components/dashboard/AdminHRDashboard";
import EmployeeDashboard from "../Components/dashboard/EmployeeDashboard";
import SupervisorDashboard from "../Components/dashboard/SupervisorDashboard";

export default function Dashboard() {
  const user = useSelector((state) => state.user);
  const isAdmin = (user?.roles || []).includes("admin");
  const isHR = (user?.roles || []).includes("hr");
  const isSupervisor = (user?.roles || []).includes("supervisor");

  const statsData = {
    admin: [
      {
        title: "Total Employees",
        value: "77",
        trend: "+12%",
        icon: "users",
        color: "blue",
      },
      {
        title: "Attendance Today",
        value: "58",
        trend: "-3%",
        icon: "clock",
        color: "green",
      },
      {
        title: "Active Leaves",
        value: "12",
        trend: "+8%",
        icon: "calendar",
        color: "yellow",
      },
      {
        title: "Payroll Processed",
        value: "54,023",
        trend: "+2%",
        icon: "rupee",
        color: "purple",
      },
    ],
    employee: [
      {
        title: "My Leaves Balance",
        value: "12",
        trend: "",
        icon: "calendar",
        color: "blue",
      },
      {
        title: "This Month Attendance",
        value: "92%",
        trend: "+2%",
        icon: "clock",
        color: "green",
      },
      {
        title: "Upcoming Holidays",
        value: "3",
        trend: "",
        icon: "gift",
        color: "yellow",
      },
      {
        title: "Pending Requests",
        value: "2",
        trend: "",
        icon: "inbox",
        color: "purple",
      },
    ],
  };

  // 1. Supervisor (Priority Fix: If supervisor, show their dash, UNLESS explicitly Admin)
  // This prevents dual-role users (HR+Supervisor) from getting 403s on HR dashboard if backend forbids it.
  if (isSupervisor && !isAdmin) {
    return <SupervisorDashboard />;
  }

  // 2. Admin / HR
  if (isAdmin || isHR) {
    return <AdminHRDashboard />;
  }

  // 3. Defaults to Employee
  return <EmployeeDashboard />;
}

