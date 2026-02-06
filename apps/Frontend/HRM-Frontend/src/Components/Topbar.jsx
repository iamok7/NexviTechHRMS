// src/components/Topbar.jsx
import { useState } from "react";
import { FiBell, FiSearch, FiMenu, FiX, FiLogOut, FiUser } from "react-icons/fi";
import { ThemeToggle } from "./ThemeToggle";
import Swal from "sweetalert2";
import Cookies from "js-cookie";
import { useNavigate } from "react-router-dom";
import { clearUser } from "../features/userSlice";
import { useDispatch } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";

const Topbar = ({ setSidebarOpen, user }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleLogout = async () => {
    setIsModalOpen(false); // Close modal first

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
        popup: 'rounded-[32px] shadow-2xl border border-white/50 backdrop-blur-xl',
        title: 'text-slate-800 font-bold',
        confirmButton: 'rounded-xl px-6 py-3 font-bold shadow-lg shadow-indigo-200',
        cancelButton: 'rounded-xl px-6 py-3 font-bold'
      }
    });

    if (result.isConfirmed) {
      Cookies.remove("access_token");
      Cookies.remove("refresh_token");
      dispatch(clearUser());
      navigate("/login", { replace: true });

      const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        background: "#fff",
        color: "#6366f1"
      });

      Toast.fire({
        icon: 'success',
        title: 'Signed out successfully'
      });
    }
  };

  return (
    <>
      {/* --- Floating Liquid Glass Bar --- */}
      <div className="sticky top-4 z-40 mx-4 mb-6 px-6 py-3 rounded-[24px] bg-white/60 backdrop-blur-2xl border border-white/40 shadow-[0_8px_32px_0_rgba(99,102,241,0.1)] flex items-center justify-between transition-all duration-300">

        {/* Glass Reflection effect */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/60 to-transparent opacity-50"></div>

        {/* Left: Toggle & Search */}
        <div className="flex items-center gap-4">
          <button
            className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-white/50 rounded-xl md:hidden transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <FiMenu className="w-6 h-6" />
          </button>

          <div className="relative hidden md:block group">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <FiSearch className="w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Search..."
              className="w-64 pl-11 pr-4 py-2.5 text-sm font-medium text-slate-700 bg-white/40 border border-white/60 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 focus:bg-white/80 transition-all shadow-inner"
            />
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          <ThemeToggle />

          <button className="relative p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-white/60 rounded-xl transition-all group">
            <FiBell className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white shadow-sm"></span>
          </button>

          <div className="h-8 w-[1px] bg-indigo-100 mx-1"></div>

          <button
            className="flex items-center gap-3 pl-2 pr-1 py-1 rounded-2xl hover:bg-white/50 transition-all border border-transparent hover:border-white/60 group"
            onClick={() => setIsModalOpen(true)}
          >
            <div className="hidden md:block text-right">
              <p className="text-sm font-bold text-slate-700 leading-tight group-hover:text-indigo-600 transition-colors">
                {user.full_name?.split(" ")[0]}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-indigo-400 transition-colors">
                {user.roles?.[0] || "User"}
              </p>
            </div>
            <div className="relative w-10 h-10 rounded-full p-[2px] bg-gradient-to-br from-indigo-300 to-violet-300 shadow-sm group-hover:shadow-md transition-all">
              <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-indigo-600 font-black text-sm">
                {user.full_name?.charAt(0) || "U"}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* --- User Profile Modal (Liquid Glass) --- */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">

            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-indigo-900/20 backdrop-blur-sm"
            />

            {/* Modal Card */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-white/80 backdrop-blur-2xl rounded-[32px] shadow-[0_20px_50px_-12px_rgba(99,102,241,0.25)] border border-white/50 overflow-hidden"
            >
              {/* Decorative Header Background */}
              <div className="h-32 bg-gradient-to-br from-indigo-600 to-violet-700 relative overflow-hidden">
                <div className="absolute top-[-20%] right-[-20%] w-40 h-40 bg-white/20 rounded-full blur-2xl"></div>
                <div className="absolute bottom-[-20%] left-[-20%] w-40 h-40 bg-indigo-400/40 rounded-full blur-2xl"></div>

                <button
                  onClick={() => setIsModalOpen(false)}
                  className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-colors border border-white/10"
                >
                  <FiX size={18} />
                </button>
              </div>

              {/* Profile Content */}
              <div className="px-8 pb-8 -mt-12 relative">
                <div className="flex justify-center mb-4">
                  <div className="w-24 h-24 rounded-[28px] bg-white/40 backdrop-blur-md p-1.5 shadow-xl border border-white/50">
                    <div className="w-full h-full rounded-[22px] bg-gradient-to-br from-[#818CF8] to-[#6366F1] flex items-center justify-center text-4xl font-black text-white shadow-inner">
                      {user.full_name?.charAt(0) || "U"}
                    </div>
                  </div>
                </div>

                <div className="text-center space-y-1 mb-8">
                  <h2 className="text-xl font-black text-slate-800">
                    {user.full_name || "Guest User"}
                  </h2>
                  <p className="text-sm font-medium text-slate-500">
                    {user.email || "No email provided"}
                  </p>
                  <div className="pt-3">
                    <span className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-[10px] font-bold uppercase tracking-widest text-indigo-500">
                      {user.roles?.[0] || "Access: Guest"}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-3">
                  <button
                    onClick={() => { setIsModalOpen(false); navigate('/profile'); }}
                    className="w-full flex items-center gap-3 p-4 rounded-2xl bg-white/50 border border-white/60 hover:bg-indigo-50/50 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 transition-all group"
                  >
                    <div className="p-2 bg-white rounded-xl shadow-sm text-slate-400 group-hover:text-indigo-500 transition-colors">
                      <FiUser size={18} />
                    </div>
                    <span className="font-bold text-slate-700 text-sm group-hover:text-indigo-700">My Profile</span>
                  </button>

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 p-4 rounded-2xl bg-white/50 border border-white/60 hover:bg-rose-50/50 hover:border-rose-200 hover:shadow-lg hover:shadow-rose-500/10 transition-all group"
                  >
                    <div className="p-2 bg-white rounded-xl shadow-sm text-slate-400 group-hover:text-rose-500 transition-colors">
                      <FiLogOut size={18} />
                    </div>
                    <span className="font-bold text-slate-700 group-hover:text-rose-600 text-sm">Sign Out</span>
                  </button>
                </div>

                <div className="mt-6 text-center">
                  <p className="text-[10px] text-slate-400 font-medium">HRMS v1.0.4 • NexviTech</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Topbar;