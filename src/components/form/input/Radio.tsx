import styles from "./Radio.module.scss";

interface RadioProps {
  id: string; 
  name: string; 
  value: string; 
  checked: boolean; 
  label: string; 
  onChange: (value: string) => void; 
  className?: string; 
  disabled?: boolean; 
}

const Radio: React.FC<RadioProps> = ({
  id,
  name,
  value,
  checked,
  label,
  onChange,
  className = "",
  disabled = false,
}) => {
  return (
    <label
      htmlFor={id}
      className={`${styles.radio} ${
        disabled ? styles.radioDisabled : styles.radioEnabled
      } ${className}`}
    >
      <input
        id={id}
        name={name}
        type="radio"
        value={value}
        checked={checked}
        onChange={() => !disabled && onChange(value)} 
        className="sr-only"
        disabled={disabled} 
      />
      <span
        className={`${styles.radioCircle} ${
          checked ? styles.radioCircleChecked : ""
        } ${disabled ? styles.radioCircleDisabled : ""}`}
      >
        <span
          className={`${styles.radioDot} ${checked ? styles.radioDotVisible : ""}`}
        ></span>
      </span>
      {label}
    </label>
  );
};

export default Radio;
