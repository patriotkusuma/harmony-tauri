/*eslint-disable*/
import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PropTypes } from "prop-types";
import axios from "../../services/axios-instance";
import Cookies from "js-cookie";
import SidebarNavSection from "components/molecules/sidebar/SidebarNavSection";
import HarmonySmallLogo from "assets/img/icons/common/logoku.svg";
import "../../assets/css/sidebar-new.css";
import routes from "../../routes";

const THEME_KEY = "theme";

/* ── Main Component ───────────────────────────────────────────── */

const SidebarNew = ({ logo, user, token, isCollapsed, toggleSidebar, mobileOpen, setMobileOpen }) => {
  const [isDark, setIsDark] = useState(localStorage.getItem(THEME_KEY) === "dark");

  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen   = mobileOpen   !== undefined ? mobileOpen   : internalMobileOpen;
  const setIsMobileOpen = setMobileOpen !== undefined ? setMobileOpen : setInternalMobileOpen;

  useEffect(() => {
    document.body.classList.toggle("dark-mode", isDark);
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  }, [isDark]);

  const { pathname } = useLocation();
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isMobileOpen]);

  const closeMobile = () => setIsMobileOpen(false);

  const logout = async () => {
    if (token) {
      try { await axios.post("/user-logout"); } catch (_) {}
      localStorage.clear();
      Cookies.remove();
      window.location.reload();
    }
  };

  const userRole = user?.role || "";

  // Konversi route → item sidebar (strip color class dari icon)
  const routeToItem = (r) => ({
    to: r.layout + r.path,
    icon: r.icon.split(" ").filter(c => !c.startsWith("text-")).join(" "),
    label: r.name,
    role: r.role,
  });

  // Derive sections dari routes.jsx secara dinamis berdasarkan sidebarGroup
  const sectionOperasional = [
    { to: "/pembayaran", icon: "fas fa-cash-register", label: "Pembayaran Selesai" },
    ...routes.filter(r => r.sidebarGroup === "operasional").map(routeToItem),
  ];

  const sectionManajemen = routes
    .filter(r => r.sidebarGroup === "manajemen")
    .map(routeToItem);

  const sectionSettings = routes
    .filter(r => r.sidebarGroup === "settings")
    .map(routeToItem);

  return (
    <>
      <div
        className={`sb-overlay${isMobileOpen ? " show" : ""}`}
        onClick={closeMobile}
        aria-hidden="true"
      />

      <nav className={`sb-wrap${isCollapsed ? " sb-collapsed" : ""}${isMobileOpen ? " sb-open" : ""}`}
           role="navigation"
           aria-label="Sidebar navigasi utama"
      >
        <button
          className="sb-mobile-close d-md-none"
          onClick={closeMobile}
          aria-label="Tutup menu"
        >
          <i className="fas fa-times" />
        </button>

        <Link to="/admin/dashboard" className="sb-brand" onClick={closeMobile} title={isCollapsed ? "Harmony Laundry" : undefined}>
          {logo && (
            <img
              src={isCollapsed ? (logo.imgCollapsedSrc || HarmonySmallLogo) : logo.imgSrc}
              alt={logo.imgAlt}
              className={isCollapsed ? "sb-brand-img-sm" : "sb-brand-img"}
            />
          )}
        </Link>

        <div className="sb-scroll">
          <Link to="/pesanan" className="sb-pos-btn" onClick={closeMobile} title={isCollapsed ? "Buka Kasir POS" : undefined}>
            <i className="fas fa-shopping-basket" />
            <span className="sb-pos-label">Buka Kasir POS</span>
          </Link>

          <SidebarNavSection 
            heading="Kasir & Operasional" 
            items={sectionOperasional} 
            userRole={userRole} 
            onClick={closeMobile} 
          />

          <SidebarNavSection 
            heading="Manajemen & Laporan" 
            items={sectionManajemen} 
            userRole={userRole} 
            onClick={closeMobile} 
          />

          <SidebarNavSection 
            heading="Pengaturan Sistem" 
            items={sectionSettings} 
            userRole={userRole} 
            onClick={closeMobile} 
          />
        </div>

        <div className="sb-footer">
          <button
            type="button"
            onClick={toggleSidebar}
            title={isCollapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
            className="sb-footer-btn sb-footer-btn--expand d-none d-md-flex"
          >
            <i className={`fas fa-${isCollapsed ? "angles-right" : "angles-left"}`} />
            {!isCollapsed && <span>Ciutkan</span>}
          </button>

          <button
            type="button"
            onClick={() => setIsDark(!isDark)}
            title={isDark ? "Mode Terang" : "Mode Gelap"}
            className={`sb-footer-btn sb-footer-btn--dark${isDark ? " is-dark" : ""}`}
          >
            <i className={`fas ${isDark ? "fa-sun" : "fa-moon"}`} />
          </button>

          <button
            type="button"
            onClick={logout}
            title="Logout"
            className="sb-footer-btn sb-footer-btn--logout"
          >
            <i className="fas fa-power-off" />
          </button>
        </div>

      </nav>

      <nav className="sb-bottom-nav d-md-none" aria-label="Navigasi bawah mobile">
        <Link to="/pesanan" className={`sb-bottom-item${pathname === '/pesanan' ? ' active' : ''}`}>
          <i className="fas fa-shopping-basket" />
          <span>Kasir</span>
        </Link>
        <Link to="/admin/dashboard" className={`sb-bottom-item${pathname === '/admin/dashboard' ? ' active' : ''}`}>
          <i className="fas fa-tachometer-alt" />
          <span>Dashboard</span>
        </Link>
        <Link to="/admin/riwayat" className={`sb-bottom-item${pathname.startsWith('/admin/riwayat') ? ' active' : ''}`}>
          <i className="fas fa-history" />
          <span>Riwayat</span>
        </Link>
        <button
          className={`sb-bottom-item sb-bottom-menu-btn${isMobileOpen ? " sb-menu-open" : ""}`}
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          aria-label="Buka menu lengkap"
          aria-expanded={isMobileOpen}
        >
          <i className={`fas ${isMobileOpen ? "fa-times" : "fa-bars"}`} />
          <span>{isMobileOpen ? "Tutup" : "Menu"}</span>
        </button>
      </nav>
    </>
  );
};

SidebarNew.defaultProps = { routes: [{}] };
SidebarNew.propTypes = {
  logo: PropTypes.shape({
    innerLink: PropTypes.string,
    imgSrc: PropTypes.string.isRequired,
    imgCollapsedSrc: PropTypes.string,
    imgAlt: PropTypes.string.isRequired,
  }),
  user: PropTypes.object,
  token: PropTypes.string,
  isCollapsed: PropTypes.bool,
  toggleSidebar: PropTypes.func,
  mobileOpen: PropTypes.bool,
  setMobileOpen: PropTypes.func,
};

export default SidebarNew;
