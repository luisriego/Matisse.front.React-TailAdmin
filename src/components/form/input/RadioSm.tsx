import styles from "./RadioSm.module.scss";

interface RadioProps {
  id: string; 
  name: string; 
  value: string; 
  checked: boolean; 
  label: string; 
  onChange: (value: string) => void; 
  className?: string; 
}

const RadioSm: React.FC<RadioProps> = ({
  id,
  name,
  value,
  checked,
  label,
  onChange,
  className = "",
}) => {
  return (
    <label
      htmlFor={id}
      className={`${styles.radio} ${className}`}
    >
      <span className={styles.wrapper}>
        {}
        <input
          type="radio"
          id={id}
          name={name}
          value={value}
          checked={checked}
          onChange={() => onChange(value)}
          className="sr-only"
        />
        {}
        <span
          className={`${styles.radioCircle} ${
            checked ? styles.radioCircleChecked : ""
          }`}
        >
          {}
          <span
            className={`${styles.radioDot} ${
              checked ? "" : styles.radioDotUnchecked
            }`}
          ></span>
        </span>
      </span>
      {label}
    </label>
  );
};

export default RadioSm;
