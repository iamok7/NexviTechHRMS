// src/pages/Auth/LoginPage.jsx
import React, { useState } from "react";
import { motion } from "framer-motion";
import { useDispatch } from "react-redux";
import { setUser } from "../features/userSlice";
import Api from "../Api";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import Swal from "sweetalert2";
import { FiLock, FiMail } from "react-icons/fi";

const LoginPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!email) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = "Email is invalid";
    if (!password) newErrors.password = "Password is required";
    else if (password.length < 3) newErrors.password = "Password must be at least 3 characters";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    try {
      await loginUser(email, password);
    } catch (error) {
      setErrors({ general: "Invalid email or password" });
    } finally {
      setIsLoading(false);
    }
  };

  const loginUser = async (email, password) => {
    try {
      const response = await Api.post("/api/v1/auth/login", { email, password });
      const { access, refresh, user } = response.data;

      Cookies.set("access_token", access, { expires: 2 });
      Cookies.set("refresh_token", refresh, { expires: 10 });
      dispatch(setUser(user));

      navigate("/dashboard");

      const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
      Toast.fire({ icon: 'success', title: `Welcome back, ${user.full_name}!` });

    } catch (error) {
      console.error("Login failed:", error);
      Swal.fire({
        title: "Login Failed",
        text: error.response?.data?.message || "Invalid credentials, please try again.",
        icon: "error",
        confirmButtonColor: "#818CF8",
        customClass: { popup: 'rounded-3xl' }
      });
      throw error;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-slate-50 font-sans">

      {/* Liquid Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-indigo-300/30 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-300/30 rounded-full blur-[120px] animate-pulse animation-delay-2000"></div>
        <div className="absolute top-[40%] left-[30%] w-[400px] h-[400px] bg-blue-200/20 rounded-full blur-[100px] animate-pulse animation-delay-4000"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        className="w-full max-w-md mx-4 relative z-10"
      >
        <div className="bg-white/40 backdrop-blur-3xl border border-white/60 shadow-2xl shadow-indigo-200/40 rounded-[40px] p-8 md:p-10 overflow-hidden relative">

          {/* Decorative Glow inside card */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-200/40 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

          <div className="relative z-10 flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring" }}
              className="w-28 h-28 rounded-[32px] bg-gradient-to-br from-white/80 to-indigo-50/50 p-2 shadow-xl mb-6 border border-white/50 backdrop-blur-sm"
            >
              <div className="w-full h-full rounded-[24px] bg-white/90 flex items-center justify-center overflow-hidden shadow-inner">
                <img src="/HRMS.png" alt="NexviTech HRMS" className="h-20 w-20 object-contain" />
              </div>
            </motion.div>

            <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2">Welcome Back</h2>
            <p className="text-slate-600 font-medium text-sm mb-8">Sign in to access your HR workspace</p>

            {errors.general && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="w-full bg-rose-50/80 border border-rose-100 text-rose-600 px-4 py-3 rounded-2xl text-sm font-bold mb-6 flex items-center justify-center gap-2 backdrop-blur-sm">
                <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
                {errors.general}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="w-full space-y-5">
              <div className="space-y-1 text-left">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Email Address</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <FiMail className={`text-slate-400 group-focus-within:text-indigo-600 transition-colors ${errors.email ? 'text-rose-400' : ''}`} size={18} />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full pl-11 pr-4 py-4 bg-white/60 border border-white/50 hover:bg-white/80 focus:bg-white rounded-2xl text-slate-800 font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm ${errors.email ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10' : ''}`}
                    placeholder="name@company.com"
                  />
                </div>
                {errors.email && <p className="text-xs font-bold text-rose-500 ml-1">{errors.email}</p>}
              </div>

              <div className="space-y-1 text-left">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Password</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <FiLock className={`text-slate-400 group-focus-within:text-indigo-600 transition-colors ${errors.password ? 'text-rose-400' : ''}`} size={18} />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full pl-11 pr-4 py-4 bg-white/60 border border-white/50 hover:bg-white/80 focus:bg-white rounded-2xl text-slate-800 font-semibold placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm ${errors.password ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10' : ''}`}
                    placeholder="••••••••"
                  />
                </div>
                {errors.password && <p className="text-xs font-bold text-rose-500 ml-1">{errors.password}</p>}
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer transition-all" />
                  <span className="text-sm font-medium text-slate-500 group-hover:text-indigo-600 transition-colors">Remember me</span>
                </label>
                <a href="#" className="text-sm font-bold text-indigo-600 hover:text-indigo-700 hover:underline">Forgot Password?</a>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200/50 hover:shadow-indigo-300/60 transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-4"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Signing In...</span>
                  </div>
                ) : "Sign In"}
              </motion.button>
            </form>
          </div>
        </div>

        <p className="text-center text-slate-400 text-xs font-medium mt-8">
          © {new Date().getFullYear()} NexviTech. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
};

export default LoginPage;