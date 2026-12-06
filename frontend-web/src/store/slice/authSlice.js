import { createSlice } from "@reduxjs/toolkit";
const savedUser = localStorage.getItem("user");
let initialUser = null;
try {
  if (savedUser && savedUser !== "undefined") {
    initialUser = JSON.parse(savedUser);
  }
} catch (error) {
  console.warn("Dữ liệu user trong localStorage bị lỗi, đang reset...", error);
  localStorage.removeItem("user");
}
const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: initialUser,
    isInitialized: false
  },
  reducers: {
    loginSuccess: (state, action) => {
      state.user = action.payload.user;
      state.isInitialized = true;
      localStorage.setItem("user", JSON.stringify(action.payload.user));
    },
    logout: state => {
      state.user = null;
      state.isInitialized = true;
      localStorage.removeItem("user");
    },
    setInitialized: state => {
      state.isInitialized = true;
    },
    updateUser: (state, action) => {
      state.user = {
        ...state.user,
        ...action.payload
      };
      localStorage.setItem("user", JSON.stringify(state.user));
    }
  }
});
export const {
  loginSuccess,
  logout,
  setInitialized,
  updateUser
} = authSlice.actions;
export default authSlice.reducer;
