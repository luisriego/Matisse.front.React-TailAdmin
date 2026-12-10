import { useCallback, useEffect, useMemo, useState } from "react";
import PageMeta from "../components/common/PageMeta";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import {
  fetchExpectedExpenses,
  fetchForecast,
  formatCentsPtBr,
  monthLabelYm,
} from "../utils/forecastApi";
import { frequencyOptionLabel } from "../utils/expectedExpenseDraft";
import type { ExpectedExpenseRecord } from "../types/expectedExpenseApi";
import type { ForecastPayload } from "../types/forecastApi";
import { LAST_IMPORTED_STATEMENT_PERIOD_KEY } from "../utils/defaultAccountingMonth";
import styles from "./Previsao.module.scss";

type Tab = "memoria" | "previsao";

function nextMonthYm(ym: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!m) return ym;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function defaultReconciliationMonth(): string {
  const stored = localStorage.getItem(LAST_IMPORTED_STATEMENT_PERIOD_KEY);
  if (stored && /^\d{4}-\d{2}$/.test(stored)) return stored;
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function Previsao() {
  const [tab, setTab] = useState<Tab>("previsao");
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [memoria, setMemoria] = useState<ExpectedExpenseRecord[]>([]);
  const [memoriaLoading, setMemoriaLoading] = useState(false);
  const [memoriaError, setMemoriaError] = useState<string | null>(null);

  const [targetMonth, setTargetMonth] = useState(() => nextMonthYm(defaultReconciliationMonth()));
  const [reconciliationMonth, setReconciliationMonth] = useState(defaultReconciliationMonth);
  const [forecast, setForecast] = useState<ForecastPayload | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);

  const loadMemoria = useCallback(async () => {
    setMemoriaLoading(true);
    setMemoriaError(null);
    try {
      const rows = await fetchExpectedExpenses(year, true);
      setMemoria(rows);
    } catch (err) {
      setMemoriaError(err instanceof Error ? err.message : "Falha ao carregar memória.");
    } finally {
      setMemoriaLoading(false);
    }
  }, [year]);

  const loadForecast = useCallback(async () => {
    if (!/^\d{4}-\d{2}$/.test(targetMonth) || !/^\d{4}-\d{2}$/.test(reconciliationMonth)) {
      setForecastError("Meses inválidos (use YYYY-MM).");
      return;
    }
    setForecastLoading(true);
    setForecastError(null);
    try {
      const data = await fetchForecast(targetMonth, reconciliationMonth);
      setForecast(data);
    } catch (err) {
      setForecast(null);
      setForecastError(err instanceof Error ? err.message : "Falha ao carregar previsão.");
    } finally {
      setForecastLoading(false);
    }
  }, [targetMonth, reconciliationMonth]);

  useEffect(() => {
    if (tab === "memoria") void loadMemoria();
  }, [tab, loadMemoria]);

  useEffect(() => {
    if (tab === "previsao") void loadForecast();
  }, [tab, loadForecast]);

  const forecastTotal = useMemo(() => {
    if (!forecast?.totals?.boletoGrandTotalCents) return null;
    return forecast.totals.boletoGrandTotalCents;
  }, [forecast]);


  return (
    <>
      <PageMeta title="Previsão | Matisse" description="Memória de gastos e previsão mensal" />
      <PageBreadcrumb pageTitle="Previsão" />

      <div className={styles.tabBar}>
        <button
          type="button"
          onClick={() => setTab("previsao")}
          className={`${styles.tab} ${
            tab === "previsao" ? styles.tabActive : styles.tabInactive
          }`}
        >
          Previsão do mês
        </button>
        <button
          type="button"
          onClick={() => setTab("memoria")}
          className={`${styles.tab} ${
            tab === "memoria" ? styles.tabActive : styles.tabInactive
          }`}
        >
          Memória de gastos esperados
        </button>
      </div>

      {tab === "memoria" && (
        <ComponentCard title="Memória de gastos esperados">
          <p className={styles.intro}>
            Actualizada pela conciliação OFX (gastos marcados como esperados). Só leitura — a edição
            continua nos gastos recurrentes ou na próxima conciliação.
          </p>
          <div className={styles.yearNav}>
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              className={styles.yearBtn}
            >
              ‹
            </button>
            <span className={styles.yearValue}>{year}</span>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              className={styles.yearBtn}
            >
              ›
            </button>
          </div>
          {memoriaLoading && <p className={styles.muted}>A carregar…</p>}
          {memoriaError && (
            <p className={styles.errorText}>{memoriaError}</p>
          )}
          {!memoriaLoading && !memoriaError && memoria.length === 0 && (
            <p className={styles.muted}>Nenhuma memória activa para {year}.</p>
          )}
          {memoria.length > 0 && (
            <div className={styles.scroll}>
              <table className={styles.table}>
                <thead>
                  <tr className={styles.tableHeadRow}>
                    <th className={styles.cell}>Nome</th>
                    <th className={styles.cell}>Tipo</th>
                    <th className={styles.cell}>Freq.</th>
                    <th className={styles.cell}>Fixo/Var.</th>
                    <th className={styles.cellRight}>Último valor</th>
                    <th className={styles.cell}>Último mês conc.</th>
                  </tr>
                </thead>
                <tbody>
                  {memoria.map((row) => (
                    <tr key={row.id} className={styles.rowDivider}>
                      <td className={styles.cell}>{row.displayName}</td>
                      <td className={styles.cellMono}>{row.expenseTypeCode}</td>
                      <td className={styles.cell}>{frequencyOptionLabel(row.frequency)}</td>
                      <td className={styles.cell}>{row.amountKind}</td>
                      <td className={styles.cellRight}>{formatCentsPtBr(row.lastAmountCents)}</td>
                      <td className={styles.cell}>{row.lastReconciledMonth ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ComponentCard>
      )}

      {tab === "previsao" && (
        <ComponentCard title="Previsão do mês seguinte">
          <p className={styles.intro}>
            Projeção do que se espera cobrar — não contabiliza como gasto ou ingresso real.
          </p>

          <div className={styles.formGrid}>
            <div>
              <label className={styles.label}>Mês objetivo (previsão)</label>
              <input
                type="month"
                value={targetMonth}
                onChange={(e) => setTargetMonth(e.target.value)}
                className={styles.input}
              />
            </div>
            <div>
              <label className={styles.label}>Mês de conciliação de referência</label>
              <input
                type="month"
                value={reconciliationMonth}
                onChange={(e) => setReconciliationMonth(e.target.value)}
                className={styles.input}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadForecast()}
            disabled={forecastLoading}
            className={`${styles.mbBlock} ${styles.btnPrimary}`}
          >
            {forecastLoading ? "A carregar…" : "Actualizar previsão"}
          </button>

          {forecastError && (
            <p className={`${styles.mbBlock} ${styles.errorText}`}>{forecastError}</p>
          )}

          {forecast && (
            <div className={styles.stack}>
              <div className={styles.badgeRow}>
                <span className={styles.projectionBadge}>
                  Projeção — não contabiliza
                </span>
                {forecast.isProjectionOnly && (
                  <span className={styles.mutedXs}>isProjectionOnly: true</span>
                )}
              </div>

              <p className={styles.mutedText}>
                Previsão para <strong>{monthLabelYm(forecast.targetMonth)}</strong>, com base na
                conciliação de <strong>{monthLabelYm(forecast.reconciliationMonth)}</strong>.
                {forecast.dueDate ? ` Vencimento: ${forecast.dueDate}.` : null}
              </p>

              {forecastTotal !== null && (
                <p className={styles.totalValue}>
                  Total boletos (projectado): {formatCentsPtBr(forecastTotal)}
                </p>
              )}

              {forecast.units.length > 0 && (
                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead className={styles.tableHeadBg}>
                      <tr>
                        <th className={styles.cellLeft}>Unidade</th>
                        <th className={styles.cellRightLg}>Gás</th>
                        <th className={styles.cellRightLg}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {forecast.units.map((u) => (
                        <tr key={u.unit} className={styles.rowDividerTop}>
                          <td className={styles.cellLg}>{u.unit}</td>
                          <td className={styles.cellRightLg}>{formatCentsPtBr(u.gasCents)}</td>
                          <td className={styles.cellRightStrong}>
                            {formatCentsPtBr(u.totalCents)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {forecast.expectedExpenseLines && forecast.expectedExpenseLines.length > 0 && (
                <div>
                  <h4 className={styles.subheading}>Despesas esperadas (condomínio)</h4>
                  <ul className={styles.linesList}>
                    {forecast.expectedExpenseLines.map((line, idx) => (
                      <li key={idx} className={styles.lineRow}>
                        <span>{line.displayName ?? "—"}</span>
                        <span>{formatCentsPtBr(line.amountCents as number | undefined)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {forecast.gas && (
                <p className={styles.mutedXs}>
                  Gás: consumo {forecast.gas.consumptionCalendarMonth} · total{" "}
                  {formatCentsPtBr(forecast.gas.totalCents)}
                </p>
              )}
            </div>
          )}
        </ComponentCard>
      )}
    </>
  );
}
