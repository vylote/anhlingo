import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/api";
import { getBackendTimezoneOffset } from "../../utils/timezone";
import { logout } from "./authSlice";
export const fetchStreakStatus = createAsyncThunk("streak/fetchStatus", async () => {
  const response = await api.get("/streaks/status", {
    params: {
      timezone_offset: getBackendTimezoneOffset()
    }
  });
  return response.data?.result;
});
export const fetchStreakWeek = createAsyncThunk("streak/fetchWeek", async () => {
  const response = await api.get("/streaks/week", {
    params: {
      timezone_offset: getBackendTimezoneOffset()
    }
  });
  return response.data?.result;
});
const streakSlice = createSlice({
  name: "streak",
  initialState: {
    currentStreak: 0,
    completedToday: false,
    week: [],
    loaded: false
  },
  reducers: {
    setStreak: (state, action) => {
      state.currentStreak = action.payload.currentStreak;
      state.completedToday = action.payload.completedToday;
      state.loaded = true;
    },
    resetStreak: state => {
      state.currentStreak = 0;
      state.completedToday = false;
      state.week = [];
      state.loaded = false;
    }
  },
  extraReducers: builder => {
    builder.addCase(fetchStreakStatus.fulfilled, (state, action) => {
      if (action.payload) {
        state.currentStreak = action.payload.currentStreak;
        state.completedToday = action.payload.completedToday;
      }
      state.loaded = true;
    }).addCase(fetchStreakWeek.fulfilled, (state, action) => {
      state.week = action.payload || [];
    }).addCase(logout, state => {
      state.currentStreak = 0;
      state.completedToday = false;
      state.week = [];
      state.loaded = false;
    });
  }
});
export const {
  setStreak,
  resetStreak
} = streakSlice.actions;
export default streakSlice.reducer;
