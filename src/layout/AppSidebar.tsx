import { useCallback } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  BoxCubeIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  UserCircleIcon,
} from "../icons";
import { useSidebar } from "../context/SidebarContext";
import { isUserSyndic } from "../utils/jwtResidentialUnit";
import styles from "./AppSidebar.module.scss";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
  syndicOnly?: boolean;
};

const navItems: NavItem[] = [
  { icon: <GridIcon />, name: "Dashboard", path: "/" },
  { icon: <PageIcon />, name: "Boletos", path: "/boletos" },
  { icon: <ListIcon />, name: "Previsão", path: "/previsao" },
  { icon: <BoxCubeIcon />, name: "Contas", path: "/contas" },
  { icon: <ArrowUpIcon />, name: "Ingressos", path: "/ingressos" },
  { icon: <ArrowDownIcon />, name: "Despesas", path: "/despesas" },
  { icon: <ListIcon />, name: "Gastos Recorrentes", path: "/recurring-expenses" },
  { icon: <GridIcon />, name: "Unidades Residenciais", path: "/unidades-residenciais" },
  { icon: <UserCircleIcon />, name: "Usuários", path: "/usuarios", syndicOnly: true },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const location = useLocation();

  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const isSyndic = isUserSyndic(token);
  const currentNavItems = navItems.filter((item) => !item.syndicOnly || isSyndic);

  const isActive = useCallback(
    (path: string) => location.pathname === path,
    [location.pathname],
  );

  const expanded = isExpanded || isHovered || isMobileOpen;

  const sidebarClassName = [
    styles.sidebar,
    expanded ? styles.sidebarExpanded : styles.sidebarCollapsed,
    isMobileOpen ? styles.sidebarOpen : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <aside
      className={sidebarClassName}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.brand}>
        <Link to="/" className={styles.brandLink} aria-label="Matisse — início">
          {expanded ? (
            <>
              <img
                className={styles.brandLogoLight}
                src="/images/logo/logo.svg"
                alt="Logo"
                width={150}
                height={40}
              />
              <img
                className={styles.brandLogoDark}
                src="/images/logo/matisse_line_logo.png"
                alt="Logo"
                width={150}
                height={40}
              />
            </>
          ) : (
            <img
              src="/images/logo/logo-icon.svg"
              alt="Logo"
              width={32}
              height={32}
            />
          )}
        </Link>
      </div>

      <nav className={styles.nav} aria-label="Navegação principal">
        <p className={styles.navLabel}>
          {expanded ? (
            "Menu"
          ) : (
            <HorizontaLDots className={styles.navLabelIcon} />
          )}
        </p>

        <ul className={styles.navList}>
          {currentNavItems.map((item) => {
            const active = isActive(item.path);
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                  title={!expanded ? item.name : undefined}
                  aria-current={active ? "page" : undefined}
                >
                  <span className={styles.navIcon}>{item.icon}</span>
                  <span className={styles.navItemLabel}>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default AppSidebar;