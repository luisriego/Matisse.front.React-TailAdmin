import type React from "react";
import type { FC } from "react";
import styles from "./InputField.module.scss";

interface InputProps {
  type?: "text" | "number" | "email" | "password" | "date" | "time" | string;
  id?: string;
  name?: string;
  placeholder?: string;
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  min?: string;
  max?: string;
  step?: number;
  disabled?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string;
  required?: boolean;
}

const Input: FC<InputProps> = ({
  type = "text",
  id,
  name,
  placeholder,
  value,
  onChange,
  className = "",
  min,
  max,
  step,
  disabled = false,
  success = false,
  error = false,
  hint,
  required = false,
}) => {
  let stateClass = styles.inputDefault;
  if (disabled) {
    stateClass = styles.inputDisabled;
  } else if (error) {
    stateClass = styles.inputError;
  } else if (success) {
    stateClass = styles.inputSuccess;
  }

  const inputClasses = `${styles.input} ${stateClass} ${className}`;

  return (
    <div className={styles.wrapper}>
      <input
        type={type}
        id={id}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        required={required}
        className={inputClasses}
      />

      {hint && (
        <p
          className={`${styles.hint} ${
            error
              ? styles.hintError
              : success
              ? styles.hintSuccess
              : styles.hintDefault
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default Input;
