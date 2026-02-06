import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  id: null,
  employeeId: null, // Linked Employee ID
  full_name: "",
  email: "",
  roles: ["admin"],
  // roles: ["employee"],
  attendanceMarked: false,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser(state, action) {
      state.id = action.payload.id;
      state.employeeId = action.payload.employeeId; // Get from API
      state.full_name = action.payload.full_name;
      state.email = action.payload.email;
      state.roles = action.payload.roles || [];
    },
    clearUser(state) {
      state.id = null;
      state.employeeId = null;
      state.full_name = "";
      state.email = "";
      state.roles = [];
    },
    markAttendance(state) {
      state.attendanceMarked = true; // Add this action
    },
    resetAttendance(state) {
      state.attendanceMarked = false; // Reset for new day
    },
  },
});

export const { setUser, clearUser, markAttendance, resetAttendance } =
  userSlice.actions;
export default userSlice.reducer;
