import { useEffect, useRef, useState } from "react";

import { Link } from "react-router";
import { useSidebar } from "../context/SidebarContext";
import { ThemeToggleButton } from "../components/common/ThemeToggleButton";
import NotificationDropdown from "../components/header/NotificationDropdown";
import UserDropdown from "../components/header/UserDropdown";
import { CloseIcon, HorizontaLDots, MenuIcon, SearchIcon } from "../icons";
import styles from "./AppHeader.module.scss";

const AppHeader: React.FC = () => {
  const [isApplicationMenuOpen, setApplicationMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const { isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();

  const handleToggle = () => {
    if (window.innerWidth >= 1024) {
      toggleSidebar();
    } else {
      toggleMobileSidebar();
    }
  };

  const toggleApplicationMenu = () => {
    setApplicationMenuOpen(!isApplicationMenuOpen);
  };

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={handleToggle}
            aria-label="Alternar barra lateral"
          >
            {isMobileOpen ? (
              <CloseIcon className={styles.icon} />
            ) : (
              <MenuIcon className={styles.icon} />
            )}
          </button>

          <Link to="/" className={styles.mobileBrand}>
            <img
              className={styles.mobileBrandLogoLight}
              src="./images/logo/logo.svg"
              alt="Logo"
            />
            <img
              className={styles.mobileBrandLogoDark}
              src="./images/logo/logo-dark.svg"
              alt="Logo"
            />
          </Link>

          <button
            type="button"
            className={`${styles.iconButton} ${styles.mobileMenuButton}`}
            onClick={toggleApplicationMenu}
            aria-label="Abrir menu de aplicações"
            aria-expanded={isApplicationMenuOpen}
          >
            <HorizontaLDots className={styles.icon} />
          </button>

          <form
            className={styles.search}
            role="search"
            onSubmit={(event) => event.preventDefault()}
          >
            <SearchIcon className={styles.searchIcon} />
            <input
              ref={inputRef}
              type="text"
              placeholder="Pesquisar ou digitar comando..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className={styles.searchInput}
            />
            <kbd className={styles.searchKbd}>
              <span>⌘</span>
              <span>K</span>
            </kbd>
          </form>
        </div>

        <div
          className={`${styles.actions} ${
            isApplicationMenuOpen ? styles.actionsOpen : ""
          }`}
        >
          <div className={styles.actionGroup}>
            <ThemeToggleButton />
            <NotificationDropdown />
          </div>
          <UserDropdown />
        </div>
      </div>
    </header>
  );
};

export default AppHeader;