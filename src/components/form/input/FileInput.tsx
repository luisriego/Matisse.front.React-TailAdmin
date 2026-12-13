import { FC } from "react";
import styles from "./FileInput.module.scss";

interface FileInputProps {
  className?: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const FileInput: FC<FileInputProps> = ({ className, onChange }) => {
  return (
    <input
      type="file"
      className={`${styles.input} ${className ?? ""}`}
      onChange={onChange}
    />
  );
};

export default FileInput;
