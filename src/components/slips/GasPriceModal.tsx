import React from "react";
import { Modal } from "../ui/modal";
import styles from "./GasPriceModal.module.scss";

interface GasPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Current gas unit price input value (pt-BR decimal format). */
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  isSaving: boolean;
  /** Persists the gas unit price. */
  onSave: () => void;
}

/** Modal that prompts for the gas unit price when it is not yet defined. */
const GasPriceModal: React.FC<GasPriceModalProps> = ({
  isOpen,
  onClose,
  value,
  onChange,
  error,
  isSaving,
  onSave,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Definir preço do gás"
      width="md"
      showCloseButton={false}
      closeOnBackdropClick={false}
      closeOnEscape={false}
    >
      <div className={styles.stackMd}>
        <p className={styles.mutedText}>
          O preço do gás ainda não está definido. Informe o valor por m³ para habilitar a geração de boletos.
        </p>
        <div>
          <label className={styles.label}>
            Preço do m³ (R$)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ex.: 26,40"
            className={styles.inputLarge}
            disabled={isSaving}
          />
        </div>
        {error && (
          <p className={styles.errorText}>{error}</p>
        )}
        <div className={styles.modalActionsEnd}>
          <button
            type="button"
            onClick={onClose}
            className={styles.btnSecondary}
            disabled={isSaving}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onSave}
            className={styles.btnPrimary}
            disabled={isSaving}
          >
            {isSaving ? "Guardando..." : "Guardar preço"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default GasPriceModal;