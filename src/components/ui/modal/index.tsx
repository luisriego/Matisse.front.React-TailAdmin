import { useRef, useEffect } from "react";
import styles from "./Modal.module.scss";

export type ModalWidth = "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Legacy escape hatch: raw class string appended to the module styles. */
  className?: string;
  title?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  isFullscreen?: boolean;
  width?: ModalWidth;
  /** Se false, clique fora do painel não chama onClose (fluxos que exigem ação explícita). */
  closeOnBackdropClick?: boolean;
  /** Se false, tecla Escape não chama onClose. */
  closeOnEscape?: boolean;
}

const widthClass: Record<ModalWidth, string> = {
  md: styles.widthMd,
  lg: styles.widthLg,
  xl: styles.widthXl,
  "2xl": styles.width2xl,
  "3xl": styles.width3xl,
  "4xl": styles.width4xl,
  "5xl": styles.width5xl,
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  title,
  className,
  showCloseButton = true,
  isFullscreen = false,
  width = "lg",
  closeOnBackdropClick = true,
  closeOnEscape = true,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, closeOnEscape]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = previousOverflow;
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const panelClasses = isFullscreen
    ? `${styles.panel} ${styles.fullscreen}`
    : `${styles.panel} ${widthClass[width]}`;

  return (
    <div className={styles.overlay}>
      {!isFullscreen && (
        <div
          className={styles.backdrop}
          onClick={closeOnBackdropClick ? onClose : undefined}
          aria-hidden="true"
        ></div>
      )}
      <div
        ref={modalRef}
        className={`${panelClasses} ${className ?? ""}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <button onClick={onClose} className={styles.closeButton}>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M6.04289 16.5413C5.65237 16.9318 5.65237 17.565 6.04289 17.9555C6.43342 18.346 7.06658 18.346 7.45711 17.9555L11.9987 13.4139L16.5408 17.956C16.9313 18.3466 17.5645 18.3466 17.955 17.956C18.3455 17.5655 18.3455 16.9323 17.955 16.5418L13.4129 11.9997L17.955 7.4576C18.3455 7.06707 18.3455 6.43391 17.955 6.04338C17.5645 5.65286 16.9313 5.65286 16.5408 6.04338L11.9987 10.5855L7.45711 6.0439C7.06658 5.65338 6.43342 5.65338 6.04289 6.0439C5.65237 6.43442 5.65237 7.06759 6.04289 7.45811L10.5845 11.9997L6.04289 16.5413Z"
                fill="currentColor"
              />
            </svg>
          </button>
        )}
        {title && (
          <div className={styles.header}>
            <h4 className={styles.title}>{title}</h4>
          </div>
        )}
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
};