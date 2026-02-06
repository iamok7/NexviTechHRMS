// src/Components/Sidebar.jsx
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiHome,
  FiUsers,
  FiClock,
  FiCalendar,
  FiDollarSign,
  FiPieChart,
  FiSettings,
  FiLogOut,
  FiUser,
  FiX,
  FiBriefcase,
  FiRepeat,
  FiMessageSquare,
  FiCamera,
  FiTrello,
  FiActivity,
  FiUserPlus
} from "react-icons/fi";
import Swal from "sweetalert2";
import Cookies from "js-cookie";
import { clearUser } from "../features/userSlice";
import { useDispatch, useSelector } from "react-redux";
import HRMSLogo from "../assets/HRMS.png";

const Sidebar = ({ isOpen, setIsOpen, userRole }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);

  // --- Configuration ---
  const menuItems = {
    admin: [
      {
        section: "Overview",
        items: [
          { id: "/dashboard", label: "Dashboard", icon: <FiHome />, enabled: true },
        ],
      },
      {
        section: "Management",
        items: [
          { id: "/companies", label: "Companies", icon: <FiBriefcase />, enabled: true },
          { id: "/tasks", label: "Task Board", icon: <FiTrello />, enabled: true },
          { id: "/employees", label: "Employees", icon: <FiUsers />, enabled: true },
          { id: "/attendance", label: "Attendance", icon: <FiClock />, enabled: true },
          { id: "/emp-leave", label: "Leaves", icon: <FiCalendar />, enabled: true },
          { id: "/team-management", label: "Team Mgmt", icon: <FiActivity />, enabled: true },
          { id: "/onboarding", label: "Requests", icon: <FiUserPlus />, enabled: true },
          { id: "/msg", label: "Messages", icon: <FiMessageSquare />, enabled: true },
        ],
      },
      {
        section: "Finance",
        items: [
          { id: "/payroll", label: "Payroll Sheet", icon: <FiDollarSign />, enabled: true },
          { id: "/pay-cycles", label: "Pay Cycles", icon: <FiRepeat />, enabled: true },
          { id: "/payslip", label: "Pay Slips", icon: <FiRepeat />, enabled: true },
          { id: "/payroll-settings", label: "Config", icon: <FiSettings />, enabled: true },
        ],
      },
      {
        section: "Insights",
        items: [
          { id: "/reports", label: "Analytics", icon: <FiPieChart />, enabled: true },
        ],
      },
    ],
    hr: [
      {
        section: "Overview",
        items: [
          { id: "/dashboard", label: "Dashboard", icon: <FiHome />, enabled: true },
        ],
      },
      {
        section: "Management",
        items: [
          { id: "/companies", label: "Companies", icon: <FiBriefcase />, enabled: true },
          { id: "/tasks", label: "Task Board", icon: <FiTrello />, enabled: true },
          { id: "/employees", label: "Employees", icon: <FiUsers />, enabled: true },
          { id: "/attendance", label: "Attendance", icon: <FiClock />, enabled: true },
          { id: "/emp-leave", label: "Leaves", icon: <FiCalendar />, enabled: true },
          { id: "/team-management", label: "Team Mgmt", icon: <FiUsers />, enabled: true },
          { id: "/msg", label: "Messages", icon: <FiMessageSquare />, enabled: true },
        ],
      },
      {
        section: "Finance",
        items: [
          { id: "/pay-cycles", label: "Pay Cycles", icon: <FiRepeat />, enabled: true },
          { id: "/payroll-settings", label: "Config", icon: <FiSettings />, enabled: true },
        ],
      },
      {
        section: "Insights",
        items: [
          { id: "/reports", label: "Analytics", icon: <FiPieChart />, enabled: true },
        ],
      },
    ],
    supervisor: [
      {
        section: "Overview",
        items: [
          { id: "/dashboard", label: "Dashboard", icon: <FiHome />, enabled: true },
          { id: "/team", label: "My Team", icon: <FiUsers />, enabled: true },
          { id: "/tasks", label: "Task Board", icon: <FiTrello />, enabled: true },
        ],
      },
      {
        section: "Actions",
        items: [
          { id: user?.employeeId ? `/employees/${user.employeeId}` : '#', label: "My Profile", icon: <FiUser />, enabled: true },
          { id: "/worker-attendance", label: "Worker Attendance", icon: <FiUsers />, enabled: true },
          { id: "/attendance-upload", label: "Fill Attendance", icon: <FiClock />, enabled: true },
          { id: "/requests", label: "Report Issue", icon: <FiBriefcase />, enabled: true },
          { id: "/emp-leave", label: "Apply Leave", icon: <FiCalendar />, enabled: true },
          { id: "/msg", label: "Messages", icon: <FiMessageSquare />, enabled: true },
        ],
      },
    ],
    employee: [
      {
        section: "Overview",
        items: [
          { id: "/dashboard", label: "Dashboard", icon: <FiHome />, enabled: true },
        ],
      },
      {
        section: "My Space",
        items: [
          { id: user?.employeeId ? `/employees/${user.employeeId}` : '#', label: "My Profile", icon: <FiUser />, enabled: true },
          { id: "/tasks", label: "Task Board", icon: <FiTrello />, enabled: true },
          { id: "/attendance-upload", label: "Attendance Sheet", icon: <FiClock />, enabled: true },
          { id: "/emp-leave", label: "My Leaves", icon: <FiCalendar />, enabled: true },
          { id: "/msg", label: "Messages", icon: <FiMessageSquare />, enabled: true },
          { id: "/mark-attendance", label: "Mark Attendance", icon: <FiCamera />, enabled: true },
        ],
      },
    ],
  };

  const roleKey = userRole ? userRole.toLowerCase() : "employee";
  const items = menuItems[roleKey] || menuItems.employee;

  const handleItemClick = (id) => {
    navigate(id);
    if (window.innerWidth < 768) setIsOpen(false);
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Sign Out?",
      text: "See you again soon!",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#818CF8", // Periwinkle
      cancelButtonColor: "#cbd5e1",
      confirmButtonText: "Sign Out",
      background: "rgba(255, 255, 255, 0.9)",
      backdrop: `rgba(99, 102, 241, 0.2)`, // Periwinkle tint
      customClass: {
        popup: 'rounded-3xl shadow-xl border border-white/50 backdrop-blur-xl',
        title: 'text-slate-800 font-bold',
      }
    });

    if (result.isConfirmed) {
      Cookies.remove("access_token");
      Cookies.remove("refresh_token");
      navigate("/login", { replace: true });
      dispatch(clearUser());

      const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        background: "#fff",
        color: "#6366f1"
      })
      Toast.fire({ icon: 'success', title: 'Signed out successfully' })
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-indigo-900/20 backdrop-blur-sm z-20 md:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Container */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-30 
          w-72 flex flex-col
          transform transition-transform duration-500 cubic-bezier(0.25, 1, 0.5, 1)
          md:relative md:translate-x-0
          md:m-4 md:rounded-[32px] md:h-[calc(100vh-2rem)]
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          
          /* Liquid Glass Styles */
          bg-white/60 
          backdrop-blur-2xl 
          border border-white/40 
          shadow-[0_8px_32px_0_rgba(99,102,241,0.15)]
          overflow-hidden
        `}
      >
        {/* Ambient Glows (Decorations) */}
        <div className="absolute top-[-10%] left-[-20%] w-40 h-40 bg-indigo-300/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-20%] w-40 h-40 bg-violet-300/30 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="relative flex items-center justify-center h-40 px-2 z-10 w-full mt-2">
          <div className="relative group cursor-pointer transition-transform hover:scale-[1.02]">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-400/30 to-violet-400/30 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

            {/* Logo Image - Larger */}
            <img
              src={HRMSLogo}
              alt="HRMS"
              className="relative w-40 h-auto object-contain drop-shadow-md filter"
            />
          </div>

          {/* Close button for mobile */}
          <button
            onClick={() => setIsOpen(false)}
            className="absolute right-4 top-1/2 -translate-y-1/2 md:hidden p-2 rounded-full hover:bg-white/50 text-slate-400 hover:text-indigo-500 transition-colors"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto px-5 py-2 custom-scrollbar z-10 space-y-6">
          {items.map((section, idx) => (
            <div key={idx}>
              {section.section && (
                <h3 className="px-4 text-[10px] font-black text-indigo-300 uppercase tracking-widest mb-3">
                  {section.section}
                </h3>
              )}
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.id || location.pathname.startsWith(item.id + '/');
                  return (
                    <li key={item.id} className="relative">
                      <motion.button
                        onClick={() => handleItemClick(item.id)}
                        disabled={!item.enabled}
                        whileHover={{ scale: item.enabled ? 1.02 : 1 }}
                        whileTap={{ scale: 0.98 }}
                        className={`
                            relative flex items-center w-full px-4 py-3.5 text-left rounded-2xl text-sm font-semibold transition-all duration-300
                            ${!item.enabled ? 'opacity-50 cursor-not-allowed grayscale' : ''}
                            ${isActive ? 'text-indigo-600' : 'text-slate-500 hover:text-indigo-500'}
                          `}
                      >
                        {/* Liquid Background for Active State */}
                        {isActive && (
                          <motion.div
                            layoutId="activeNav"
                            className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-50/80 to-violet-50/50 border border-indigo-100/50 shadow-sm"
                            initial={false}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                          />
                        )}

                        <span className="relative z-10 mr-4 text-lg">
                          {item.icon}
                        </span>

                        <span className="relative z-10">{item.label}</span>

                        {!item.enabled && (
                          <span className="relative z-10 ml-auto text-[9px] uppercase font-bold tracking-wider bg-slate-100/80 text-slate-400 px-2 py-0.5 rounded-md border border-slate-200">
                            Soon
                          </span>
                        )}
                      </motion.button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {/* Logout (Bottom of list) */}
          <div className="pt-4 mt-4 border-t border-white/40">
            <motion.button
              onClick={handleLogout}
              whileHover={{ x: 4 }}
              className="flex items-center w-full px-4 py-3 text-left rounded-2xl text-sm font-semibold text-slate-500 hover:text-rose-500 hover:bg-rose-50/50 transition-all"
            >
              <FiLogOut className="mr-4 text-lg" />
              <span>Sign Out</span>
            </motion.button>
          </div>
        </div>

        {/* User Profile Footer (Glass Card) */}
        <div className="p-5 z-10">
          <div
            className="relative overflow-hidden flex items-center gap-3 p-3 rounded-2xl bg-white/40 hover:bg-white/60 border border-white/50 shadow-sm hover:shadow-md hover:shadow-indigo-200/20 transition-all cursor-pointer group"
            onClick={() => navigate(user?.employeeId ? `/employees/${user.employeeId}` : '#')}
          >
            {/* Subtle internal gradient */}
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-50/0 to-indigo-50/50 opacity-0 group-hover:opacity-100 transition-opacity"></div>

            {/* Avatar */}
            <div className="relative w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-md ring-2 ring-white"
              style={{ background: 'linear-gradient(135deg, #818CF8 0%, #6366F1 100%)' }}>
              {userRole?.charAt(0).toUpperCase()}
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-white rounded-full"></div>
            </div>

            <div className="flex-1 min-w-0 relative">
              <p className="text-sm font-bold text-slate-700 truncate group-hover:text-indigo-600 transition-colors">
                {user?.name || "User Account"}
              </p>
              <p className="text-xs text-slate-400 font-medium capitalize truncate">
                {userRole?.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;