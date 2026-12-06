import React from "react";
import styles from "./Switch.module.scss";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

const Switch: React.FC<SwitchProps> = ({ checked, onChange, disabled, label }) => {
  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  const trackState = disabled
    ? styles.disabledTrack
    : checked
      ? styles.checked
      : styles.uncheckedTrack;

  return (
    <label className={`${styles.wrapper} ${disabled ? styles.disabled : ""}`.trim()}>
      <div
        role="switch"
        aria-checked={checked}
        onClick={handleToggle}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter" ? handleToggle() : null)}
        tabIndex={disabled ? -1 : 0}
        className={`${styles.switch} ${trackState}`.trim()}
      >
        <div className={styles.track}></div>
        <div className={styles.thumb}></div>
      </div>
      {label && <span className={styles.label}>{label}</span>}
    </label>
  );
};

export default Switch;