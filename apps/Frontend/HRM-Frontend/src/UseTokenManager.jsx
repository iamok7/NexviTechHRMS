// import { useEffect, useState, useCallback } from "react";
// import Cookies from "js-cookie";
// import Api from "./Api";

// export default function useTokenManager() {
//   const [refreshingToken, setRefreshingToken] = useState(false);

//   // 🚪 Logout user if both tokens fail
//   const logout = useCallback(() => {
//     Cookies.remove("access_token");
//     Cookies.remove("refresh_token");
//     window.location.href = "/login";
//   }, []);

//   // 🔁 Refresh access token
//   const getRefreshToken = useCallback(async () => {
//     if (refreshingToken) return;

//     try {
//       setRefreshingToken(true);
//       const refreshToken = Cookies.get("refresh_token");
//       if (!refreshToken) throw new Error("No refresh token");

//       const res = await Api.post(
//         "/api/v1/auth/refresh",
//         {},
//         {
//           headers: { Authorization: `Bearer ${refreshToken}` },
//         }
//       );

//       const newAccessToken = res?.data?.access;
//       if (!newAccessToken) throw new Error("No access token returned");

//       Cookies.set("access_token", newAccessToken, { expires: 2 });
//       console.log("✅ Access token refreshed successfully");
//       return newAccessToken;
//     } catch (err) {
//       console.error("❌ Error refreshing token:", err);
//       throw err;
//     } finally {
//       setRefreshingToken(false);
//     }
//   }, [refreshingToken]);

//   // 🧩 Check token health
//   const checkTokenHealth = useCallback(async () => {
//     const accessToken = Cookies.get("access_token");
//     if (!accessToken) {
//       console.warn("⚠️ No access token found");
//       return logout();
//     }

//     try {
//       const res = await Api.get("/api/v1/rbac/token/health", {
//         headers: { Authorization: `Bearer ${accessToken}` },
//       });

//       const data = res?.data?.data;
//       const status = data?.status ?? "unknown";
//       const secondsLeft = data?.seconds_until_expiry ?? 0;

//       // 🕓 Refresh if token is expiring or expired
//       if (status !== "ok" || secondsLeft < 20) {
//         console.log("🔄 Token expiring or expired, refreshing...");
//         await getRefreshToken();
//       }
//     } catch (err) {
//       // Handle the API returning a plain { msg: "Token has expired" }
//       const message =
//         err?.response?.data?.msg || err?.message || "Unknown error";

//       if (message.includes("Token has expired")) {
//         console.warn("⚠️ Token expired, trying refresh...");
//         try {
//           await getRefreshToken();
//         } catch {
//           logout();
//         }
//       } else {
//         console.error("❌ Error checking token health:", message);
//         logout();
//       }
//     }
//   }, [getRefreshToken, logout]);

//   // ⏰ Check every 60 seconds
//   useEffect(() => {
//     checkTokenHealth(); // initial check
//     const interval = setInterval(() => checkTokenHealth(), 60000);
//     return () => clearInterval(interval);
//   }, [checkTokenHealth]);

//   return { checkTokenHealth, getRefreshToken, logout };
// }

import { useCallback, useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import Api from "./Api";

export default function useTokenManager() {
  const [refreshingToken, setRefreshingToken] = useState(false);
  // store the ongoing refresh promise in a ref so multiple callers can await it
  const refreshPromiseRef = useRef(null);

  const logout = useCallback(() => {
    Cookies.remove("access_token");
    Cookies.remove("refresh_token");
    // optionally clear other app state here
    window.location.href = "/login";
  }, []);

  const doRefresh = useCallback(async () => {
    // If a refresh is already ongoing, return that promise
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const p = (async () => {
      try {
        setRefreshingToken(true);
        const refreshToken = Cookies.get("refresh_token");
        if (!refreshToken) {
          throw new Error("No refresh token available");
        }

        // NOTE: axios.post(url, body, config) -> headers must be in 3rd arg
        const res = await Api.post(
          "/api/v1/auth/refresh",
          {}, // empty body
          { headers: { Authorization: `Bearer ${refreshToken}` } }
        );

        const newAccess = res?.data?.access;
        if (!newAccess)
          throw new Error("No access token returned from refresh");

        // Save new access token (lifetime/expiry should match server guidance)
        Cookies.set("access_token", newAccess, { expires: 2 }); // adjust expiry strategy as needed

        console.log("✅ Access token refreshed successfully");
        return newAccess;
      } catch (err) {
        console.error(
          "❌ Refresh failed:",
          err?.response?.data || err.message || err
        );
        // if refresh fails, clear tokens and bubble up error
        Cookies.remove("access_token");
        Cookies.remove("refresh_token");
        throw err;
      } finally {
        setRefreshingToken(false);
        // reset the shared promise so future refreshes can start
        refreshPromiseRef.current = null;
      }
    })();

    // store the ongoing refresh promise
    refreshPromiseRef.current = p;
    return p;
  }, []);

  // check token health; try refresh if needed
  const checkTokenHealth = useCallback(async () => {
    const accessToken = Cookies.get("access_token");
    const refreshToken = Cookies.get("refresh_token");

    // If no access token but we have refresh token -> try to refresh once
    if (!accessToken && refreshToken) {
      try {
        await doRefresh();
        return true;
      } catch {
        logout();
        return false;
      }
    }

    // If neither token exists, log out silently
    if (!accessToken && !refreshToken) {
      console.warn("No tokens present -> logout");
      logout();
      return false;
    }

    // We have access token: hit health endpoint and react accordingly
    try {
      const res = await Api.get("/api/v1/rbac/token/health", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const data = res?.data?.data;
      const status = data?.status ?? "unknown";
      const secondsLeft = data?.seconds_until_expiry ?? 0;

      // if token not OK or about to expire, attempt refresh (if refresh exists)
      if (status !== "ok" || secondsLeft < 20) {
        if (refreshToken) {
          try {
            await doRefresh();
            return true;
          } catch {
            logout();
            return false;
          }
        } else {
          // no refresh token to fix it
          logout();
          return false;
        }
      }

      // token healthy
      return true;
    } catch (err) {
      // if backend replies 401 or token-expired message, try a refresh (if we have refresh)
      const status = err?.response?.status;
      const message = err?.response?.data?.msg || err?.message || "";

      if (
        (status === 401 || message?.toLowerCase().includes("expired")) &&
        refreshToken
      ) {
        try {
          await doRefresh();
          return true;
        } catch {
          logout();
          return false;
        }
      } else {
        // some other error: decide to logout or keep the user
        console.error(
          "Token health check failed:",
          err?.response?.data || err.message
        );
        // If server is flaky (5xx) you may want to not logout instantly.
        // For now, let's attempt a safe logout to avoid broken auth flows.
        logout();
        return false;
      }
    }
  }, [doRefresh, logout]);

  useEffect(() => {
    // initial check
    checkTokenHealth();

    // poll every 60s
    const id = setInterval(() => checkTokenHealth(), 60 * 1000);
    return () => clearInterval(id);
  }, [checkTokenHealth]);

  return {
    checkTokenHealth,
    refreshAccessToken: doRefresh,
    logout,
    refreshingToken,
  };
}
