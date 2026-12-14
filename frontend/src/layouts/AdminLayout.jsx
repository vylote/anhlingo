import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Users, ScrollText, LayoutDashboard, LogOut, ExternalLink, Sun, Moon, Sparkles, BookOpen, KeyRound, SlidersHorizontal, PanelLeftClose, Menu, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/api";
import { logout } from "../store/slice/authSlice";
import { useTheme } from "../context/ThemeContext";
import { ADMIN_EXPANDED_SIDEBAR_WIDTH } from "../constants/admin-ui";
import "../styles/admin.css";
const navigation = [
  { name: "Tổng quan", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Nhật ký API", path: "/admin/api-logs", icon: ScrollText },
  { name: "Người dùng", path: "/admin/users", icon: Users },
  { name: "Phân quyền", path: "/admin/permissions", icon: KeyRound },
  { name: "Danh sách đề", path: "/admin/exams", icon: BookOpen },
  { name: "Sinh đề mới", path: "/admin/exams/generate", icon: Sparkles },
  { name: "Cấu hình", path: "/admin/settings", icon: SlidersHorizontal },
];
const expandedQuery = `(min-width: ${ADMIN_EXPANDED_SIDEBAR_WIDTH}px)`;
const readExpandedViewport = () => window.matchMedia(expandedQuery).matches;
const subscribeViewport = callback => {
  const media = window.matchMedia(expandedQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
export default function AdminLayout({ children, fullWidth = false, contained = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { isDark, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [tabletOpen, setTabletOpen] = useState(false);
  const menuButton = useRef(null);
  const sidebar = useRef(null);
  const wide = useSyncExternalStore(subscribeViewport, readExpandedViewport, () => true);
  useEffect(() => {
    if (!tabletOpen || wide) return;
    sidebar.current?.querySelector("button, a[href]")?.focus();
    const close = event => {
      if (event.key === "Escape") {
        setTabletOpen(false);
        menuButton.current?.focus();
      }
      if (event.key === "Tab") {
        const links = sidebar.current?.querySelectorAll("button, a[href]");
        if (!links?.length) return;
        const first = links[0];
        const last = links[links.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [tabletOpen, wide]);
  const toggleNavigation = () => {
    if (wide) setCollapsed(value => !value);
    else setTabletOpen(value => !value);
  };
  const current = navigation.find(item => item.path === location.pathname);
  const handleLogout = async () => {
    try { await api.post("/auth/logout"); }
    catch { console.warn("Không xác nhận được đăng xuất trên máy chủ."); }
    finally {
      dispatch(logout());
      toast.success("Đã đăng xuất khỏi Cổng Quản trị.");
      navigate("/admin/login");
    }
  };
  return <div className={`admin-theme admin-shell ${collapsed ? "admin-sidebar-collapsed" : ""} ${tabletOpen ? "admin-navigation-open" : ""}`}>
    <a href="#admin-main" className="skip-link">Đến nội dung quản trị</a>
    <button type="button" className="admin-navigation-backdrop" onClick={() => { setTabletOpen(false); menuButton.current?.focus(); }} aria-label="Đóng điều hướng quản trị" tabIndex={tabletOpen ? 0 : -1} />
    <aside ref={sidebar} id="admin-navigation" className="admin-sidebar" role={tabletOpen && !wide ? "dialog" : undefined} aria-modal={tabletOpen && !wide ? true : undefined} aria-label="Điều hướng quản trị">
      <button type="button" className="admin-sidebar-close admin-icon-button" aria-label="Đóng điều hướng" onClick={() => { setTabletOpen(false); menuButton.current?.focus(); }}><X size={20} /></button>
      <Link to="/admin/dashboard" className="admin-brand" aria-label="Tổng quan quản trị"><img src="/assets/icons/mascot.svg" alt="" width={40} height={40} /></Link>
      <nav aria-label="Điều hướng quản trị" className="admin-navigation">{navigation.map(({name,path,icon: Icon}) => <Link key={path} to={path} title={name} aria-label={name} onClick={() => setTabletOpen(false)} aria-current={location.pathname === path ? "page" : undefined} className="admin-nav-link"><Icon size={19} strokeWidth={1.8} aria-hidden="true" /><span>{name}</span></Link>)}</nav>
      <div className="admin-sidebar-bottom"><Link to="/learn" title="Giao diện học viên" aria-label="Giao diện học viên" className="admin-nav-link"><ExternalLink size={18} aria-hidden="true" /><span>Giao diện học viên</span></Link><button type="button" onClick={handleLogout} title="Đăng xuất" aria-label="Đăng xuất" className="admin-nav-link"><LogOut size={18} aria-hidden="true" /><span>Đăng xuất</span></button></div>
    </aside>
    <div className={`admin-workspace${contained ? " admin-workspace-contained" : ""}`}>
      <header className="admin-topbar"><div className="admin-header-start"><button ref={menuButton} type="button" onClick={toggleNavigation} className="admin-icon-button admin-menu-toggle" aria-label={tabletOpen && !wide ? "Đóng điều hướng" : "Thu gọn hoặc mở điều hướng"} aria-controls="admin-navigation" aria-expanded={wide ? !collapsed : tabletOpen}>{tabletOpen && !wide ? <X size={20} /> : collapsed || !wide ? <Menu size={20} /> : <PanelLeftClose size={20} />}</button><div><p>Quản trị hệ thống</p><h1 className="admin-route-title">{current?.name || "Anhlingo"}</h1></div></div><div className="admin-account"><button type="button" onClick={toggleTheme} className="admin-icon-button" aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}>{isDark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="admin-account-avatar" aria-hidden="true">{user?.username?.[0]?.toUpperCase() || "A"}</div><div><strong>{user?.username || "Quản trị viên"}</strong><p>Quản trị viên</p></div></div></header>
      <main id="admin-main" tabIndex={-1} className={fullWidth ? "admin-content admin-content-wide" : "admin-content"}>{children}</main>
      <footer className="admin-footer">© {new Date().getFullYear()} Anhlingo</footer>
    </div>
  </div>;
}
