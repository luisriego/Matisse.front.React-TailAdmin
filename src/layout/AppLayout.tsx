import { SidebarProvider, useSidebar } from "../context/SidebarContext";
import { Outlet } from "react-router";
import AppHeader from "./AppHeader";
import Backdrop from "./Backdrop";
import AppSidebar from "./AppSidebar";
import styles from "./AppLayout.module.scss";

const LayoutContent: React.FC = () => {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  const sidebarShown = isExpanded || isHovered;
  const mainClassName = [
    styles.main,
    sidebarShown ? styles.mainExpanded : styles.mainCollapsed,
    isMobileOpen ? styles.mainMobileOpen : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.shell}>
      <AppSidebar />
      <Backdrop />
      <div className={mainClassName}>
        <AppHeader />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const AppLayout: React.FC = () => {
  return (
    <SidebarProvider>
      <LayoutContent />
    </SidebarProvider>
  );
};

export default AppLayout;