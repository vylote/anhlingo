import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import api from "../api/api";
import { loginSuccess, logout } from "../store/slice/authSlice";
import { AUTH_MESSAGES } from "../constants/auth-messages";

export function useLoginForm({ admin = false } = {}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [form, setForm] = useState({ username: "", password: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const handleChange = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));
  const handleSubmit = async event => {
    event.preventDefault();
    if (submitting) return;
    if (!form.username || !form.password) {
      setErrorMsg("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/login", form);
      const user = data?.result?.user;
      if (!user) throw new Error("Không có thông tin tài khoản.");
      if (admin && user.role !== "ADMIN") {
        await api.post("/auth/logout");
        dispatch(logout());
        setErrorMsg("Tài khoản của bạn không có quyền quản trị.");
        return;
      }
      dispatch(loginSuccess({ user }));
      toast.success("Đăng nhập thành công!");
      navigate(admin ? "/admin/dashboard" : "/");
    } catch (error) {
      const fallback = error.response ? AUTH_MESSAGES.LOGIN_FAILED : AUTH_MESSAGES.CONNECTION_FAILED;
      setErrorMsg(error.response?.data?.message || fallback);
    } finally {
      setSubmitting(false);
    }
  };
  return { form, errorMsg, submitting, showPassword, setShowPassword, handleChange, handleSubmit };
}
