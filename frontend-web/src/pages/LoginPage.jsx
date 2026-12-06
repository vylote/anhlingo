import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { Eye, EyeOff, AlertCircle } from "lucide-react";

import SocialButtons from "../components/SocialButtons";
import AuthLayout from "../layouts/AuthLayout";
import api from "../api/api";
import { loginSuccess } from "../store/slice/authSlice";

export default function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [form, setForm] = useState({ username: "", password: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) return;

    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await api.post("/auth/login", form);
      dispatch(loginSuccess({ user: res.data.result.user }));
      toast.success("Đăng nhập thành công!");
      navigate("/");
    } catch (err) {
      const message =
        err.response?.data?.message || "Đăng nhập thất bại, vui lòng kiểm tra lại tài khoản.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout onClose={() => navigate("/")} mode="login">
      <h1 className="text-2xl sm:text-3xl font-black text-center mb-4 text-gray-900 dark:text-white tracking-tight">
        Đăng nhập
      </h1>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2.5">
        {/* Username Input */}
        <div>
          <input
            type="text"
            name="username"
            aria-label="Tên đăng nhập hoặc email"
            placeholder="Tên đăng nhập hoặc Email"
            value={form.username}
            onChange={handleChange}
            autoComplete="username"
            required
            className="auth-input px-3.5 py-2.5 border"
          />
        </div>

        {/* Password Input */}
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            aria-label="Mật khẩu"
            placeholder="Mật khẩu"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
            className="auth-input pr-12 px-3.5 py-2.5 border"
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="w-5 h-5 stroke-[2]" />
            ) : (
              <Eye className="w-5 h-5 stroke-[2]" />
            )}
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div role="alert" className="flex items-center gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 3D Submit Button */}
        <button
          type="submit"
          disabled={submitting || !form.username || !form.password}
          className="auth-button auth-button-primary mt-1 py-2.5"
        >
          {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>

      </form>

      <div className="mt-3 space-y-2">
        <SocialButtons />
      </div>

      {/* Switch to Register */}
      <div className="text-center text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-400 mt-3 pt-3 border-t border-study-border/60 dark:border-gray-700/60">
        Chưa có tài khoản?{" "}
        <Link
          to="/register"
          className="auth-text-link ml-1"
        >
          Đăng ký ngay
        </Link>
      </div>
    </AuthLayout>
  );
}
