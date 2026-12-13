import { useState } from "react";
import styles from "./Switch.module.scss";

interface SwitchProps {
  label: string;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  color?: "blue" | "gray"; 
}

const Switch: React.FC<SwitchProps> = ({
  label,
  defaultChecked = false,
  disabled = false,
  onChange,
  color = "blue", 
}) => {
  const [isChecked, setIsChecked] = useState(defaultChecked);

  const handleToggle = () => {
    if (disabled) return;
    const newCheckedState = !isChecked;
    setIsChecked(newCheckedState);
    if (onChange) {
      onChange(newCheckedState);
    }
  };

  const trackClass = disabled
    ? styles.trackDisabled
    : color === "blue"
    ? isChecked
      ? styles.trackBlueOn
      : styles.trackOff
    : isChecked
    ? styles.trackGrayOn
    : styles.trackOff;

  const knobClass = isChecked ? styles.knobOn : styles.knobOff;

  return (
    <label
      className={`${styles.switchLabel} ${
        disabled ? styles.labelDisabled : styles.labelEnabled
      }`}
      onClick={handleToggle} 
    >
      <div className={styles.trackWrapper}>
        <div
          className={`${styles.track} ${trackClass}`}
        ></div>
        <div
          className={`${styles.knob} ${knobClass}`}
        ></div>
      </div>
      {label}
    </label>
  );
};

export default Switch;
