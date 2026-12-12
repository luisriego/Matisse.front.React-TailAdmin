import React from "react";
import GridShape from "../../components/common/GridShape";
import { Link } from "react-router";
import ThemeTogglerTwo from "../../components/common/ThemeTogglerTwo";
import styles from "./AuthPageLayout.module.scss";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.pageWrap}>
      <div className={styles.splitWrap}>
        {children}
        <div className={styles.brandPanel}>
          <div className={styles.brandInner}>
            {}
            <GridShape />
            <div className={styles.brandContent}>
              <Link to="/" className={styles.logoLink}>
                <img
                  width={231}
                  height={48}
                  src="/images/logo/auth-logo.svg"
                  alt="Logo"
                />
              </Link>
              <p className={styles.tagline}>
                Free and Open-Source Tailwind CSS Admin Dashboard Template
              </p>
            </div>
          </div>
        </div>
        <div className={styles.togglerWrap}>
          <ThemeTogglerTwo />
        </div>
      </div>
    </div>
  );
}
