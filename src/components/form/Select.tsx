import { useState } from "react";
import styles from "./Select.module.scss";

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  options: Option[];
  placeholder?: string;
  onChange: (value: string) => void;
  className?: string;
  /** Modo não controlado inicial */
  defaultValue?: string;
  /** Modo controlado — preferido quando o pai guarda o UUID (evita estado interno dessincado). */
  value?: string;
}

const Select: React.FC<SelectProps> = ({
  options,
  placeholder = "Select an option",
  onChange,
  className = "",
  defaultValue = "",
  value,
}) => {
  const [uncontrolled, setUncontrolled] = useState<string>(defaultValue);
  const isControlled = value !== undefined;
  const selectedValue = isControlled ? (value ?? "") : uncontrolled;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value;
    if (!isControlled) setUncontrolled(next);
    onChange(next);
  };

  return (
    <select
      className={`${styles.select} ${
        selectedValue ? styles.selectFilled : styles.selectEmpty
      } ${className}`}
      value={selectedValue}
      onChange={handleChange}
    >
      {}
      <option
        value=""
        disabled
        className={styles.option}
      >
        {placeholder}
      </option>
      {}
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          className={styles.option}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
};

export default Select;
