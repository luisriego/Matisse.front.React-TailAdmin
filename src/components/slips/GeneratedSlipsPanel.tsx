import React from "react";
import { formatIsoDate, formatSlipAmount } from "../../utils/slipPresentation";
import type { SlipRecord } from "./types";
import styles from "./GeneratedSlipsPanel.module.scss";

interface GeneratedSlipsPanelProps {
  /** Slip records already generated for the selected month (frontend-persisted). */
  slips: SlipRecord[];
  /** True while the slip details are being (re)loaded. */
  isLoading: boolean;
  /** Non-blocking error message shown below the table. */
  error: string | null;
}

/** Table panel listing the slips generated for the selected month. */
const GeneratedSlipsPanel: React.FC<GeneratedSlipsPanelProps> = ({
  slips,
  isLoading,
  error,
}) => {
  return (
    <div className={styles.slipsPanel}>
      <h3 className={styles.panelTitle}>
        Boletos gerados (mês selecionado)
      </h3>
      {isLoading ? (
        <p className={styles.mutedText}>Carregando boletos...</p>
      ) : slips.length === 0 ? (
        <p className={styles.mutedText}>
          Nenhum boleto listado ainda para este mês no frontend.
        </p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.tableLeft}>
            <thead className={styles.tableHeadPlain}>
              <tr>
                <th className={styles.cell}>ID</th>
                <th className={styles.cell}>Unidade</th>
                <th className={styles.cell}>Valor</th>
                <th className={styles.cell}>Status</th>
                <th className={styles.cell}>Vencimento</th>
                <th className={styles.cell}>Pago em</th>
              </tr>
            </thead>
            <tbody>
              {slips.map((row) => (
                <tr key={row.id} className={styles.rowDivider}>
                  <td className={styles.cellMono}>{row.id}</td>
                  <td className={styles.cell}>{row.residentUnitId ?? "—"}</td>
                  <td className={styles.cell}>{formatSlipAmount(row.amount)}</td>
                  <td className={styles.cell}>{row.status ?? "—"}</td>
                  <td className={styles.cell}>{formatIsoDate(row.dueDate)}</td>
                  <td className={styles.cell}>{formatIsoDate(row.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {error && (
        <p className={styles.slipsError}>{error}</p>
      )}
    </div>
  );
};

export default GeneratedSlipsPanel;