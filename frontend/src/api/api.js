import axios from "axios";
import { store } from "../store/index";
import { logout } from "../store/slice/authSlice";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
  withCredentials: true
});
api.interceptors.response.use(response => response, error => {
  const status = error.response?.status;
  const url = error.config?.url || "";
  const isAuthEndpoint = url.includes("/auth/login") || url.includes("/auth/register");
  if (status === 401 && !isAuthEndpoint) {
    store.dispatch(logout());
  }
  return Promise.reject(error);
});
export default api;
