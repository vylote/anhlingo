import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AlertCircle } from "lucide-react";

import ValidationInput from "../components/ValidationInput";
import SocialButtons from "../components/SocialButtons";
import AuthLayout from "../layouts/AuthLayout";
import api from "../api/api";
import { usernameMinLength, usernameRequiredPattern, usernameRequirementText, passwordMinLength, passwordRequiredPattern, passwordRequirementText } from "../../../shared/auth-policy.json";

const passwordRegex = new RegExp(`${passwordRequiredPattern}[\\s\\S]{${passwordMinLength},}$`, "u");
const usernameRegex = new RegExp(`^(?=[\\s\\S]{${usernameMinLength},}$)${usernameRequiredPattern}(?![\\s\\S])`, "u");
const usernameHint = `Tối thiểu ${usernameMinLength} ký tự, ${usernameRequirementText}.`;
const passwordHint = `Tối thiểu ${passwordMinLength} ký tự, có ${passwordRequirementText}.`;

function validateRegistration(values) {
  if (!values.username) return { username: "Vui lòng nhập tên đăng nhập." };
  if (!usernameRegex.test(values.username)) return { username: usernameHint };
  if (!values.email.trim()) return { email: "Vui lòng nhập email." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    return { email: "Email không hợp lệ." };
  }
  if (!passwordRegex.test(values.password)) return { password: passwordHint };
  if (!values.confirmPassword) return { confirmPassword: "Vui lòng nhập lại mật khẩu." };
  if (values.password !== values.confirmPassword) {
    return { confirmPassword: "Mật khẩu nhập lại không khớp." };
  }
  return {};
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: "", email: "", password: "", confirmPassword: "" });
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);

  const handleChange = (event) => {
    const next = { ...form, [event.target.name]: event.target.value };
    setForm(next);
    setFieldErrors(validateRegistration(next));
    setErrorMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const errors = validateRegistration(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      formRef.current.elements[Object.keys(errors)[0]].focus();
      return;
    }
    const { username, email, password } = form;

    setErrorMsg("");
    setSubmitting(true);
    try {
      await api.post("/auth/register", { username, email, password });
      toast.success("Tạo tài khoản thành công! Vui lòng đăng nhập.");
      navigate("/login");
    } catch (err) {
      const message =
        err.response?.data?.message || "Đăng ký thất bại, vui lòng kiểm tra lại thông tin.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout onClose={() => navigate("/")} mode="register">
      <div className="flex flex-col gap-4">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
            Tạo tài khoản
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Bắt đầu hành trình học tiếng Anh của bạn.
          </p>
        </div>

        <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <ValidationInput
            error={fieldErrors.username}
            type="text"
            name="username"
            aria-label="Tên đăng nhập"
            placeholder="Tên đăng nhập"
            value={form.username}
            onChange={handleChange}
            autoComplete="username"
            required
            className="auth-input"
          />

          <ValidationInput
            error={fieldErrors.email}
            type="email"
            name="email"
            aria-label="Email"
            placeholder="Địa chỉ Email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
            className="auth-input"
          />

          <ValidationInput
            error={fieldErrors.password}
            type={showPassword ? "text" : "password"}
            name="password"
            aria-label="Mật khẩu"
            placeholder="Mật khẩu"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            required
            minLength={passwordMinLength}
            className="auth-input"
          />

          <ValidationInput
            error={fieldErrors.confirmPassword}
            type={showPassword ? "text" : "password"}
            name="confirmPassword"
            aria-label="Nhập lại mật khẩu"
            placeholder="Nhập lại mật khẩu"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            required
            className="auth-input"
          />

          <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
              className="h-4 w-4 accent-[#58cc02] cursor-pointer"
            />
            Hiện mật khẩu
          </label>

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
            disabled={submitting}
            className="auth-button auth-button-primary"
          >
            {submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
          </button>

        </form>

        <div>
          <SocialButtons stacked evenlySpaced />
        </div>

        {/* Switch to Login */}
        <div className="text-center text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-400 pt-4 border-t border-study-border/60 dark:border-gray-700/60">
          Đã có tài khoản?{" "}
          <Link
            to="/login"
            className="auth-text-link ml-1"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
