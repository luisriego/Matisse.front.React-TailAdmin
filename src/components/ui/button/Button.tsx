import { ReactNode } from "react";
import styles from "./Button.module.scss";

interface ButtonProps {
  children: ReactNode;
  size?: "sm" | "md";
  variant?: "primary" | "outline";
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  /** Legacy escape hatch: raw class string appended to the module styles. */
  className?: string;
}

const sizeClass = { sm: styles.sm, md: styles.md };
const variantClass = { primary: styles.primary, outline: styles.outline };

const Button: React.FC<ButtonProps> = ({
  children,
  size = "md",
  variant = "primary",
  startIcon,
  endIcon,
  onClick,
  className = "",
  disabled = false,
}) => {
  return (
    <button
      className={`${styles.button} ${sizeClass[size]} ${variantClass[variant]} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
    >
      {startIcon && <span className={styles.icon}>{startIcon}</span>}
      {children}
      {endIcon && <span className={styles.icon}>{endIcon}</span>}
    </button>
  );
};

export default Button;