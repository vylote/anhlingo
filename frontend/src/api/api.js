import axios from "axios";
import { DEFAULT_API_BASE_URL } from "../constants/api";
import { store } from "../store/index";
import { logout } from "../store/slice/authSlice";
const api = axios.create({
  baseURL: import.meta.env.DEV ? DEFAULT_API_BASE_URL : (import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL),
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
