import React from "react";

function AuthContext() {
  return <div></div>;
}

export default AuthContext;

// /* ----------------------------------------------------------------
//    AuthContext – complete, refined version
// ----------------------------------------------------------------- */

// import { createContext, useState, useEffect, useCallback } from "react";
// import { jwtDecode } from "jwt-decode";
// import { useNavigate } from "react-router-dom";
// import Swal from "sweetalert2";
// import axios from "axios";

// const AuthContext = createContext();

// // ----------------------------------------------------------------
// // Axios helper – base URL comes from Vite env               ______
// // ----------------------------------------------------------------
// const api = axios.create({
//   baseURL: import.meta.env.VITE_API_URL, // e.g. http://127.0.0.1:8001/api
//   headers: { "Content-Type": "application/json" },
// });

// /* Attach bearer token to every request */
// api.interceptors.request.use((config) => {
//   const tokens = JSON.parse(localStorage.getItem("authTokens") || "null");
//   if (tokens?.access) {
//     config.headers.Authorization = `Bearer ${tokens.access}`;
//   }
//   return config;
// });

// /* Try automatic refresh on 401 responses */
// api.interceptors.response.use(
//   (response) => response,
//   async (error) => {
//     const original = error.config;
//     if (
//       error.response?.status === 401 &&
//       !original._retry &&
//       JSON.parse(localStorage.getItem("authTokens") || "null")?.refresh
//     ) {
//       original._retry = true;
//       try {
//         const { data } = await axios.post(
//           `${import.meta.env.VITE_API_URL}/auth/token/refresh/`,
//           {
//             refresh: JSON.parse(localStorage.getItem("authTokens")).refresh,
//           }
//         );
//         localStorage.setItem(
//           "authTokens",
//           JSON.stringify({
//             access: data.access,
//             refresh: JSON.parse(localStorage.getItem("authTokens")).refresh,
//           })
//         );
//         api.defaults.headers.Authorization = `Bearer ${data.access}`;
//         original.headers.Authorization = `Bearer ${data.access}`;
//         return api(original); // replay
//       } catch (refreshErr) {
//         localStorage.removeItem("authTokens");
//         window.location.href = "/login";
//       }
//     }
//     return Promise.reject(error);
//   }
// );

// // ----------------------------------------------------------------
// // Provider                                                   ______
// // ----------------------------------------------------------------
// export const AuthProvider = ({ children }) => {
//   const [authTokens, setAuthTokens] = useState(() => {
//     const stored = localStorage.getItem("authTokens");
//     return stored ? JSON.parse(stored) : null;
//   });

//   const [user, setUser] = useState(() => {
//     try {
//       return authTokens ? jwtDecode(authTokens.access) : null;
//     } catch {
//       return null;
//     }
//   });

//   const [loading, setLoading] = useState(true);
//   const navigate = useNavigate();

//   /* -------------------  Helpers ------------------- */

//   const toast = (title, icon = "success") =>
//     Swal.fire({
//       title,
//       icon,
//       toast: true,
//       timer: 5000,
//       position: "top-right",
//       timerProgressBar: true,
//       showConfirmButton: false,
//     });

//   /* -------------------  Auth Actions --------------- */

//   const loginUser = async (email, password) => {
//     try {
//       const { data, status } = await api.post("/auth/token/", {
//         email,
//         password,
//       });
//       if (status === 200) {
//         setAuthTokens(data);
//         setUser(jwtDecode(data.access));
//         localStorage.setItem("authTokens", JSON.stringify(data));
//         navigate("/dashboard");
//         toast("Login successful");
//       }
//     } catch (err) {
//       toast("Invalid e-mail or password", "error");
//     }
//   };

//   const registerUser = async ({
//     full_name,
//     email,
//     username,
//     password,
//     password2,
//   }) => {
//     try {
//       const { status } = await api.post("/auth/register/", {
//         full_name,
//         email,
//         username,
//         password,
//         password2,
//       });
//       if (status === 201) {
//         navigate("/login");
//         toast("Registration successful ✨");
//       }
//     } catch (err) {
//       const msg =
//         err.response?.data?.detail ||
//         Object.values(err.response?.data || {})
//           .flat()
//           .join(" ");
//       toast(msg || "Registration failed", "error");
//     }
//   };

//   const logoutUser = useCallback(() => {
//     setAuthTokens(null);
//     setUser(null);
//     localStorage.removeItem("authTokens");
//     navigate("/login");
//     toast("Logged out");
//   }, [navigate]);

//   /* -------------------  Effects -------------------- */

//   useEffect(() => {
//     if (authTokens) {
//       try {
//         setUser(jwtDecode(authTokens.access));
//       } catch {
//         logoutUser(); // token corrupted
//       }
//     }
//     setLoading(false);
//   }, [authTokens, logoutUser]);

//   /* ---------------- Context value ------------------ */

//   const contextData = {
//     user,
//     authTokens,
//     loginUser,
//     registerUser,
//     logoutUser,
//     api, // export the axios instance for other components
//   };

//   return (
//     <AuthContext.Provider value={contextData}>
//       {loading ? null : children}
//     </AuthContext.Provider>
//   );
// };

// export default AuthContext;
