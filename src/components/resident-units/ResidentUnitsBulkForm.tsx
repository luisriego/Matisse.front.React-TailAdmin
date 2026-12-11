import { useMemo, useRef, useState } from "react";
import { PlusIcon, TrashBinIcon } from "../../icons";
import type { ParsedResidentUnitDraft } from "../../utils/parseBulkResidentUnitLines";
import styles from "./ResidentUnitsBulkForm.module.scss";
import {
  applyEqualFractionsToRows,
  createDefaultDraftRows,
  draftsFromTextLines,
  newDraftRow,
  rowsToParsedDrafts,
  sumFractionInputs,
  validateDraftRows,
  type ResidentUnitDraftRow,
  type RowFieldErrors,
} from "../../utils/residentUnitDraftForm";

const inputClass = styles.input;

interface ResidentUnitsBulkFormProps {
  onSubmit: (drafts: ParsedResidentUnitDraft[]) => Promise<void>;
  isSubmitting?: boolean;
  submitLabel?: string;
  externalError?: string | null;
}

export default function ResidentUnitsBulkForm({
  onSubmit,
  isSubmitting = false,
  submitLabel = "Registar unidades",
  externalError = null,
}: ResidentUnitsBulkFormProps) {
  const [rows, setRows] = useState<ResidentUnitDraftRow[]>(() =>
    createDefaultDraftRows(3),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, RowFieldErrors>>(
    {},
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fractionSum = useMemo(() => sumFractionInputs(rows), [rows]);
  const sumOk = Math.abs(fractionSum - 1) <= 0.001;
  const filledCount = rows.filter((r) => r.unit.trim()).length;

  const updateRow = (
    key: string,
    patch: Partial<
      Pick<ResidentUnitDraftRow, "unit" | "idealFraction" | "email" | "name">
    >,
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );
    setRowErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const addRow = () => {
    setRows((prev) => [...prev, newDraftRow()]);
  };

  const removeRow = (key: string) => {
    setRows((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((r) => r.key !== key);
    });
  };

  const handleEqualSplit = () => {
    setRows((prev) => applyEqualFractionsToRows(prev));
    setFormError(null);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result?.toString() ?? "";
        const imported = draftsFromTextLines(text);
        if (imported.length === 0) {
          setFormError("O ficheiro não contém unidades válidas.");
          return;
        }
        setRows(imported);
        setFormError(null);
        setRowErrors({});
      } catch (err: unknown) {
        setFormError(
          err instanceof Error ? err.message : "Erro ao importar ficheiro.",
        );
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateDraftRows(rows);
    setRowErrors(validation.rowErrors);
    if (validation.formError) {
      setFormError(validation.formError);
      return;
    }
    if (Object.keys(validation.rowErrors).length > 0) return;

    try {
      const drafts = rowsToParsedDrafts(rows);
      await onSubmit(drafts);
      setFormError(null);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Erro ao validar unidades.",
      );
    }
  };

  const displayError = externalError ?? formError;

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      {displayError && (
        <div className={styles.formError}>
          {displayError}
        </div>
      )}

      <div className={styles.actionsRow}>
        <button
          type="button"
          onClick={addRow}
          disabled={isSubmitting}
          className={styles.btnSecondary}
        >
          <PlusIcon className={styles.iconSm} />
          Adicionar unidade
        </button>
        <button
          type="button"
          onClick={handleEqualSplit}
          disabled={isSubmitting || filledCount === 0}
          className={styles.btnBrandSoft}
        >
          Repartir frações igualmente
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSubmitting}
          className={styles.btnSecondaryText}
        >
          Importar .txt
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.csv"
          className={styles.hiddenInput}
          onChange={handleFileImport}
        />
      </div>

      <div className={styles.tableShell}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.tableHeadRow}>
              <th className={styles.th}>
                Unidade
              </th>
              <th className={styles.th}>
                Fração ideal
              </th>
              <th className={styles.th}>
                E-mail do morador
              </th>
              <th className={styles.th}>
                Nome <span className={styles.thOptional}>(opc.)</span>
              </th>
              <th className={`${styles.th} ${styles.thNarrow}`} aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const errs = rowErrors[row.key];
              return (
                <tr
                  key={row.key}
                  className={styles.tableRow}
                >
                  <td className={styles.td}>
                    <input
                      type="text"
                      value={row.unit}
                      onChange={(e) =>
                        updateRow(row.key, { unit: e.target.value })
                      }
                      placeholder={`Ex.: Apto ${101 + index}`}
                      maxLength={10}
                      disabled={isSubmitting}
                      aria-invalid={!!errs?.unit}
                      className={`${inputClass} ${errs?.unit ? styles.inputError : ""}`}
                    />
                    {errs?.unit ? (
                      <p className={styles.errorText}>
                        {errs.unit}
                      </p>
                    ) : (
                      <p className={styles.hintText}>
                        Máx. 10 caracteres
                      </p>
                    )}
                  </td>
                  <td className={styles.td}>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.idealFraction}
                      onChange={(e) =>
                        updateRow(row.key, { idealFraction: e.target.value })
                      }
                      placeholder="0,2576"
                      disabled={isSubmitting}
                      aria-invalid={!!errs?.idealFraction}
                      className={`${inputClass} ${errs?.idealFraction ? styles.inputError : ""}`}
                    />
                    {errs?.idealFraction ? (
                      <p className={styles.errorText}>
                        {errs.idealFraction}
                      </p>
                    ) : null}
                  </td>
                  <td className={styles.td}>
                    <input
                      type="email"
                      value={row.email}
                      onChange={(e) =>
                        updateRow(row.key, { email: e.target.value })
                      }
                      placeholder="morador@exemplo.com"
                      disabled={isSubmitting}
                      aria-invalid={!!errs?.email}
                      className={`${inputClass} ${errs?.email ? styles.inputError : ""}`}
                    />
                    {errs?.email ? (
                      <p className={styles.errorText}>
                        {errs.email}
                      </p>
                    ) : null}
                  </td>
                  <td className={styles.td}>
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        updateRow(row.key, { name: e.target.value })
                      }
                      placeholder="João Silva"
                      disabled={isSubmitting}
                      className={inputClass}
                    />
                  </td>
                  <td className={styles.tdTight}>
                    <button
                      type="button"
                      onClick={() => removeRow(row.key)}
                      disabled={isSubmitting || rows.length <= 1}
                      className={styles.removeBtn}
                      title="Remover linha"
                    >
                      <TrashBinIcon className={styles.iconSm} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        className={`${styles.sumBanner} ${sumOk ? styles.sumOk : styles.sumWarn}`}
      >
        <span>
          Soma das frações:{" "}
          <strong>{fractionSum.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 6 })}</strong>
          {" / "}
          <strong>1,0000</strong>
        </span>
        <span>{sumOk ? "✓ OK" : "Deve totalizar 1,0000"}</span>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || filledCount === 0}
        className={styles.submitBtn}
      >
        {isSubmitting ? "A registar…" : submitLabel}
      </button>
    </form>
  );
}
