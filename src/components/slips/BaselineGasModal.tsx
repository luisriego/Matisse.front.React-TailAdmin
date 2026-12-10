import React from "react";
import { Modal } from "../ui/modal";
import type { ResidentUnit } from "../../types";
import styles from "./BaselineGasModal.module.scss";

interface BaselineGasModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Resident units missing a baseline reading in the selected period. */
  units: ResidentUnit[];
  /** Raw per-unit input values keyed by resident unit id. */
  gasInputs: Record<string, string>;
  /** Notifies a change of one unit's raw input value. */
  onUnitChange: (unitId: string, value: string) => void;
  error: string | null;
  isSaving: boolean;
  /** Reference period key (YYYY-MM) bound to the month picker. */
  periodYm: string;
  /** Notifies a change of the reference period (YYYY-MM). */
  onPeriodYmChange: (value: string) => void;
  /** Human-readable period label (e.g. "Fevereiro de 2025"). */
  periodLabel: string;
  /** True while the "units missing baseline" list is being refreshed. */
  isMissingLoading: boolean;
  /** Saves the edited baseline readings. */
  onSave: () => void;
  /** Opens the resident units page (the page closes this modal first). */
  onOpenUnits: () => void;
}

/** Assistant modal for registering initial gas meter readings per unit. */
const BaselineGasModal: React.FC<BaselineGasModalProps> = ({
  isOpen,
  onClose,
  units,
  gasInputs,
  onUnitChange,
  error,
  isSaving,
  periodYm,
  onPeriodYmChange,
  periodLabel,
  isMissingLoading,
  onSave,
  onOpenUnits,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Contadores iniciais de gás"
      width="lg"
      showCloseButton={false}
      closeOnBackdropClick={false}
      closeOnEscape={false}
    >
      <div className={styles.stackMd}>
        <p className={styles.mutedText}>
          Escolha o <strong className={styles.strongText}>mês de referência</strong>. Cada valor é a
          leitura do contador nesse mês. Só aparecem unidades sem registo nesse período. Pode gravar aqui, fechar sem
          gravar ou ir a <strong className={styles.strongText}>Unidades residenciais</strong>.
        </p>
        <div>
          <label
            htmlFor="baseline-gas-period-ym"
            className={styles.label}
          >
            Mês de referência do contador
          </label>
          <input
            id="baseline-gas-period-ym"
            type="month"
            value={periodYm}
            onChange={(e) => {
              const v = e.target.value;
              if (v) onPeriodYmChange(v);
            }}
            className={`${styles.input} ${styles.inputMonth}`}
            disabled={isSaving}
          />
          <p className={styles.hintXs}>
            Período selecionado:{" "}
            <strong className={styles.strongMuted}>{periodLabel}</strong>
            {isMissingLoading ? " — a atualizar a lista…" : null}
          </p>
        </div>
        {units.length === 0 && !isMissingLoading ? (
          <p className={styles.mutedText}>
            Nenhuma unidade carece de leitura neste mês. Escolha outro mês se pretender registar ou corrigir doutro
            período.
          </p>
        ) : null}
        <div className={styles.scrollList}>
          {units.map((u) => (
            <div key={u.id} className={styles.unitRow}>
              <span className={styles.unitName}>{u.unit}</span>
              <input
                type="text"
                inputMode="decimal"
                value={gasInputs[u.id] ?? ""}
                onChange={(e) => onUnitChange(u.id, e.target.value)}
                placeholder="m³"
                className={`${styles.input} ${styles.inputRight}`}
                disabled={isSaving}
              />
            </div>
          ))}
        </div>
        {error && (
          <p className={styles.errorText}>{error}</p>
        )}
        <p className={styles.mutedXs}>
          <strong className={styles.hintStrong}>Fechar sem guardar:</strong> sai deste
          assistente sem gravar; as unidades continuam sem leitura neste mês.{" "}
          <strong className={styles.hintStrong}>Não definir aqui:</strong> fecha e abre
          &quot;Unidades residenciais&quot; para registar o contador no formulário de cada unidade.
        </p>
        <div className={styles.modalActions}>
          <button
            type="button"
            onClick={onClose}
            className={styles.btnSecondary}
            disabled={isSaving}
          >
            Fechar sem guardar
          </button>
          <button
            type="button"
            onClick={onOpenUnits}
            className={styles.btnBrandOutline}
            disabled={isSaving}
          >
            Não definir aqui — abrir Unidades residenciais
          </button>
          <button
            type="button"
            onClick={() => void onSave()}
            className={styles.btnPrimary}
            disabled={
              isSaving ||
              isMissingLoading ||
              units.length === 0
            }
          >
            {isSaving ? "Guardando..." : "Guardar contadores"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default BaselineGasModal;