import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LogOut } from "lucide-react";
import api from "../api/api";
import { logout } from "../store/slice/authSlice";

export default function LogoutButton() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await api.post("/auth/logout");
      dispatch(logout());
      navigate("/login", {
        replace: true
      });
    } catch {
      toast.error("Không thể đăng xuất. Vui lòng thử lại.");
      setSigningOut(false);
    }
  }
  return <button type="button" onClick={handleLogout} disabled={signingOut} aria-label="Đăng xuất" title="Đăng xuất"
      className="grid size-10 shrink-0 place-items-center rounded-xl text-rose-700 hover:bg-rose-500/10 focus-visible:outline-2 focus-visible:outline-rose-500 disabled:opacity-60 dark:text-rose-400">
      <LogOut aria-hidden="true" size={18} />
    </button>;
}
