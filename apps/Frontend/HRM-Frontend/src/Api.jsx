// Api.js
import axios from "axios";
import Cookies from "js-cookie";

// const Api = axios.create({ baseURL: "https://swstk.in" });
// const Api = axios.create({ baseURL: "https://13.203.160.50" });
// const Api = axios.create({ baseURL: "http://127.0.0.1:5000" });
const Api = axios.create({ baseURL: "" }); // Use Vite proxy

Api.interceptors.request.use((config) => {
  const token = Cookies.get("access_token");
  console.log("[DEBUG Api.jsx] URL:", config.url, "Token present:", !!token);
  // Don't attach token for auth endpoints to avoid unnecessary preflight/CORS issues
  if (token && !config.url.includes("/auth/login") && !config.url.includes("/auth/signup")) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log("[DEBUG Api.jsx] Authorization header attached");
  } else if (!token) {
    console.log("[DEBUG Api.jsx] NO TOKEN FOUND - Authorization header NOT attached");
  }
  return config;
});

export default Api;

// Api.js;
// import axios from "axios";
// import Cookies from "js-cookie";

// const Api = axios.create({
//   baseURL:
//     window.location.hostname === "localhost"
//       ? "http://localhost:4000" // 👈 go through your proxy
//       : "https://swstk.in", // production (once backend uses HTTPS)
// });

// Api.interceptors.request.use((config) => {
//   const token = Cookies.get("access_token");
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

// export default Api;
