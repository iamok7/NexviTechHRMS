import Api from "../Api";

const attendanceService = {
  // --- Missed Punch Requests ---

  async getMissedPunchRequests(filters = {}) {
    try {
      // filters: { employee_id, status, from, to, self, page, size }
      const params = new URLSearchParams();
      Object.keys(filters).forEach((key) => {
        if (filters[key] !== undefined && filters[key] !== null && filters[key] !== "") {
          params.append(key, filters[key]);
        }
      });
      
      const response = await Api.get(`/api/v1/attendance/missed-punch?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Error fetching missed punch requests:", error);
      throw error;
    }
  },

  async createMissedPunchRequest(data) {
    try {
      // data: { req_date, in_time, out_time, note }
      const response = await Api.post("/api/v1/attendance/missed-punch", data);
      return response.data;
    } catch (error) {
      console.error("Error creating missed punch request:", error);
      throw error;
    }
  },

  async cancelMissedPunchRequest(requestId) {
    try {
      const response = await Api.post(`/api/v1/attendance/missed-punch/${requestId}/cancel`);
      return response.data;
    } catch (error) {
      console.error("Error cancelling request:", error);
      throw error;
    }
  },

  async approveMissedPunchRequest(requestId, note = "") {
    try {
      const response = await Api.post(`/api/v1/attendance/missed-punch/${requestId}/approve`, { note });
      return response.data;
    } catch (error) {
      console.error("Error approving request:", error);
      throw error;
    }
  },

  async rejectMissedPunchRequest(requestId, reason) {
    try {
      const response = await Api.post(`/api/v1/attendance/missed-punch/${requestId}/reject`, { reason });
      return response.data;
    } catch (error) {
      console.error("Error rejecting request:", error);
      throw error;
    }
  },

  // --- Calendar & Status ---

  async getDailyStatus(employeeId, date) {
    try {
      const response = await Api.get(`/api/v1/attendance/daily-status?employeeId=${employeeId}&date=${date}&include_punches=true&include_shift=true`);
      return response.data;
    } catch (error) {
      console.error("Error fetching daily status:", error);
      throw error;
    }
  },

  async getCalendar(employeeId, year, month) {
     try {
      const response = await Api.get(
        `/api/v1/attendance/calendar?employeeId=${employeeId}&year=${year}&month=${month}&includePunches=true&includeShift=true`
      );
      return response.data;
    } catch (error) {
      console.error("Error fetching calendar:", error);
      throw error;
    }
  },

  // --- Activity Feed (Proxy via Punches) ---

  async getLatestPunches(filters = {}) {
    try {
       // filters: { employee_id, limit, etc }
      const params = new URLSearchParams();
      if (filters.employee_id) params.append("employee_id", filters.employee_id);
      if (filters.limit) params.append("size", filters.limit);
      params.append("sort", "-ts"); // Ensure mostly recent first
      
      const response = await Api.get(`/api/v1/attendance/punches?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Error fetching latest punches:", error);
      throw error;
    }
  }
};

export default attendanceService;
