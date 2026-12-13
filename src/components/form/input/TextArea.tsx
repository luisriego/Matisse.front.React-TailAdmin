import React from "react";
import styles from "./TextArea.module.scss";

interface TextareaProps {
  placeholder?: string; 
  rows?: number; 
  value?: string; 
  onChange?: (value: string) => void; 
  className?: string; 
  disabled?: boolean; 
  error?: boolean; 
  hint?: string; 
}

const TextArea: React.FC<TextareaProps> = ({
  placeholder = "Enter your message", 
  rows = 3, 
  value = "", 
  onChange, 
  className = "", 
  disabled = false, 
  error = false, 
  hint = "", 
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (onChange) {
      onChange(e.target.value);
    }
  };

  let stateClass = styles.textareaDefault;
  if (disabled) {
    stateClass = styles.textareaDisabled;
  } else if (error) {
    stateClass = styles.textareaError;
  }

  const textareaClasses = `${styles.textarea} ${stateClass} ${className}`;

  return (
    <div className={styles.wrapper}>
      <textarea
        placeholder={placeholder}
        rows={rows}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        className={textareaClasses}
      />
      {hint && (
        <p
          className={`${styles.hint} ${
            error ? styles.hintError : styles.hintDefault
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default TextArea;
