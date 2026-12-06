import type React from "react";
import styles from "./Badge.module.scss";

type BadgeVariant = "light" | "solid";
type BadgeSize = "sm" | "md";
type BadgeColor =
  | "primary"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "light"
  | "dark";

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  color?: BadgeColor;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  children: React.ReactNode;
}

const sizeClass = { sm: styles.sm, md: styles.md };

const colorClass = {
  light: {
    primary: styles.lightPrimary,
    success: styles.lightSuccess,
    error: styles.lightError,
    warning: styles.lightWarning,
    info: styles.lightInfo,
    light: styles.lightLight,
    dark: styles.lightDark,
  },
  solid: {
    primary: styles.solidPrimary,
    success: styles.solidSuccess,
    error: styles.solidError,
    warning: styles.solidWarning,
    info: styles.solidInfo,
    light: styles.solidLight,
    dark: styles.solidDark,
  },
};

const Badge: React.FC<BadgeProps> = ({
  variant = "light",
  color = "primary",
  size = "md",
  startIcon,
  endIcon,
  children,
}) => {
  return (
    <span className={`${styles.badge} ${sizeClass[size]} ${colorClass[variant][color]}`}>
      {startIcon && <span className={styles.iconStart}>{startIcon}</span>}
      {children}
      {endIcon && <span className={styles.iconEnd}>{endIcon}</span>}
    </span>
  );
};

export default Badge;