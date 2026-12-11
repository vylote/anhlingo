import { useLoginForm } from "../hooks/useLoginForm";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import SocialButtons from "../components/SocialButtons";
import AuthLayout from "../layouts/AuthLayout";
export default function LoginPage() {
  const navigate = useNavigate();
  const { form, errorMsg, submitting, showPassword, setShowPassword, handleChange, handleSubmit } = useLoginForm({ admin: false });
  return <AuthLayout onClose={() => navigate("/")} mode="login">
      <h1 className="text-2xl sm:text-3xl font-black text-center mb-4 text-gray-900 dark:text-white tracking-tight">
        Đăng nhập
      </h1>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2.5">

        <div>
          <label htmlFor="learner-login-username" className="auth-field-label">
            Tài khoản
          </label>
          <input id="learner-login-username" type="text" name="username" placeholder="Tên đăng nhập hoặc email" value={form.username} onChange={handleChange} autoComplete="username" required className="auth-input px-3.5 py-2.5 border" />
        </div>

        <div>
          <label htmlFor="learner-login-password" className="auth-field-label">
            Mật khẩu
          </label>
          <div className="relative">
            <input id="learner-login-password" type={showPassword ? "text" : "password"} name="password" placeholder="Mật khẩu" value={form.password} onChange={handleChange} autoComplete="current-password" required className="auth-input pr-12 px-3.5 py-2.5 border" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors cursor-pointer">
              {showPassword ? <EyeOff className="w-5 h-5 stroke-[2]" /> : <Eye className="w-5 h-5 stroke-[2]" />}
            </button>
          </div>
        </div>

        {errorMsg && <div role="alert" className="flex items-center gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-bold animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>}


        <button type="submit" disabled={submitting || !form.username || !form.password} className="auth-button auth-button-primary mt-1 py-2.5">
          {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>

      </form>

      <div className="mt-3 space-y-2">
        <SocialButtons />
      </div>


      <div className="text-center text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-400 mt-3 pt-3 border-t border-study-border/60 dark:border-gray-700/60">
        Chưa có tài khoản?{" "}
        <Link to="/register" className="auth-text-link ml-1">
          Đăng ký ngay
        </Link>
      </div>
    </AuthLayout>;
}
