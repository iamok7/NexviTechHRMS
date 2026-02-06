// src/layouts/MainLayout.jsx
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import Cookies from "js-cookie";

import Sidebar from "./Components/Sidebar";
import Topbar from "./Components/Topbar";

import Api from "./Api";

import { setUser, resetAttendance } from "./features/userSlice";
// import useTokenManager from "./UseTokenManager";

export default function MainLayout() {
  // const { checkTokenHealth } = useTokenManager();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const location = useLocation();

  // --- Logic 1: Attendance Reset Check ---
  useEffect(() => {
    const checkAndResetAttendance = () => {
      const today = new Date().toDateString();
      const lastReset = localStorage.getItem("lastAttendanceReset");

      if (lastReset !== today) {
        dispatch(resetAttendance());
        localStorage.setItem("lastAttendanceReset", today);
      }
    };
    checkAndResetAttendance();
  }, [dispatch]);

  // --- Logic 2: User Persistence ---
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = Cookies.get("access_token");
        if (!token) return;

        // Optimization: Only fetch if we don't have user data yet
        if (user?.id) return;

        const res = await Api.get("/api/v1/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.data?.success) {
          dispatch(setUser(res.data.data));
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    };
    fetchUser();
  }, [dispatch, user?.id]);

  return (
    // Main Container: Sets the global light theme background
    <div className="flex h-screen w-full bg-[#F8FAFC] overflow-hidden relative selection:bg-orange-100 selection:text-orange-600 font-sans">

      {/* --- Global Ambient Background (The "Glass" Effect Source) --- */}
      {/* Top Left Blob (Purple/Blue) */}
      <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[120px] pointer-events-none z-0 mix-blend-multiply" />

      {/* Bottom Right Blob (Coral/Orange) */}
      <div className="fixed bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-[#FF6B4A]/10 rounded-full blur-[140px] pointer-events-none z-0 mix-blend-multiply" />

      {/* Center Subtle Glow */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-white/40 rounded-full blur-[100px] pointer-events-none z-0" />


      {/* --- Sidebar (Z-Index 20 to sit above background) --- */}
      <div className="relative z-20 flex-shrink-0">
        <Sidebar
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
          userRole={user?.roles?.[0]}
        />
      </div>

      {/* --- Main Content Area --- */}
      <div className="flex flex-col flex-1 min-w-0 relative z-10">

        {/* Topbar */}
        <Topbar setSidebarOpen={setSidebarOpen} user={user} />

        {/* Scrollable Page Content */}
        <main className={`flex-1 overflow-y-auto overflow-x-hidden scroll-smooth custom-scrollbar ${['/msg', '/tasks'].includes(location.pathname) ? 'p-0' : 'p-4 md:p-6'}`}>
          {/* AnimatePresence allows pages to fade in/out smoothly.
              The 'wait' mode ensures the old page leaves before the new one enters.
          */}
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`mx-auto ${['/msg', '/tasks'].includes(location.pathname) ? 'w-full h-full' : 'w-full max-w-7xl pb-10'}`}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Modals */}

    </div>
  );
}