import { Fragment, useEffect, useMemo, useState, type ReactElement } from "react";
import PageMeta from "../components/common/PageMeta";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import AddIncomeModal from "../components/modal/AddIncomeModal";
import Button from "../components/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { useIncomes } from "../hooks/useIncomes";
import { formatDateDMY } from "../utils/dateFormat";
import { formatBrl } from "../utils/format";
import {
  buildPeriodOptions,
  computeYieldBundle,
  formatPeriodLabel,
  INCOMES_SELECTED_PERIOD_KEY,
  resolveIncomesSelectedPeriod,
  type Income,
} from "../utils/incomes";
import styles from "./Incomes.module.scss";

export default function Incomes() {
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() =>
    resolveIncomesSelectedPeriod(),
  );
  const [yieldIngressosExpanded, setYieldIngressosExpanded] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const {
    incomes,
    filteredIncomes,
    residentUnits,
    incomeTypes,
    accounts,
    isLoading,
    error,
    refreshIncomes,
  } = useIncomes(selectedPeriod);

  useEffect(() => {
    setYieldIngressosExpanded(false);
  }, [selectedPeriod]);

  const periodOptions = useMemo(() => buildPeriodOptions(24), []);

  const {
    yieldBundleRows,
    singlesRows,
    yieldBundleTotalCents,
    yieldDueLabel,
    yieldBundleDescText,
    yieldUnitLabel,
  } = useMemo(
    () => computeYieldBundle(filteredIncomes, residentUnits),
    [filteredIncomes, residentUnits],
  );

  const handlePeriodChange = (value: string) => {
    setSelectedPeriod(value);
    try {
      localStorage.setItem(INCOMES_SELECTED_PERIOD_KEY, value);
    } catch {
      // Storage unavailable — period stays in component state only.
    }
  };

  const renderIncomeDataRow = (
    inc: Income,
    opts?: { detail?: boolean },
  ): ReactElement => {
    const typeName = inc.type?.name || "—";
    const desc = (inc.description || "").trim();
    const descTitle =
      desc.length > 0
        ? desc
        : `Ingresso ${inc.id ? `#${inc.id}` : ""}`.trim();

    return (
      <TableRow
        key={inc.id || `${inc.dueDate}-${typeName}-${inc.amount}`}
        className={opts?.detail ? styles.detailRow : undefined}
      >
        <TableCell
          className={
            opts?.detail
              ? `${styles.cell} ${styles.colType} ${styles.detailTypeCell}`
              : `${styles.cell} ${styles.colType}`
          }
        >
          {typeName}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colAmount} ${styles.cellAmount}`}
        >
          {formatBrl(inc.amount)}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colUnit} ${styles.cellUnit}`}
        >
          {(() => {
            const u = residentUnits.find((r) => r.id === inc.residentUnitId);
            return u ? u.unit : "Geral";
          })()}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colDesc} ${styles.cellDesc}`}
        >
          <span
            className={
              opts?.detail
                ? `${styles.descText} ${styles.descClamp}`
                : styles.descText
            }
            title={descTitle}
          >
            {desc || "—"}
          </span>
          <span className={styles.dueDate}>
            {inc.dueDate ? `Venc. ${formatDateDMY(inc.dueDate)}` : ""}
          </span>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <>
      <PageMeta
        title="Ingressos | Matisse"
        description="Página para registro de novos ingressos"
      />
      <PageBreadcrumb pageTitle="Ingressos" />
      <div className={styles.page}>
        <div className={styles.periodBar}>
          <label className={styles.periodLabel}>
            <span>Mês/Ano</span>
            <select
              value={selectedPeriod}
              onChange={(e) => handlePeriodChange(e.target.value)}
              className={styles.periodSelect}
            >
              {periodOptions.map((period) => (
                <option key={period} value={period}>
                  {formatPeriodLabel(period)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ComponentCard
          title={`Ingressos de ${formatPeriodLabel(selectedPeriod)}`}
          headerContent={
            <Button
              size="sm"
              endIcon={<span>+</span>}
              onClick={() => setIsAddModalOpen(true)}
            >
              Novo Ingresso
            </Button>
          }
        >
          {isLoading ? (
            <p className={styles.status}>Carregando ingressos...</p>
          ) : error ? (
            <p className={`${styles.status} ${styles.statusError}`}>
              Falha ao carregar os ingressos.
            </p>
          ) : filteredIncomes.length === 0 ? (
            <p className={`${styles.status} ${styles.statusMuted}`}>
              {incomes.length > 0 ? (
                <>
                  Não há ingressos com vencimento em{" "}
                  <strong>{formatPeriodLabel(selectedPeriod)}</strong>. Na API
                  existem <strong>{incomes.length}</strong> ingresso(s) noutros
                  períodos — altere o filtro «Mês/Ano» (ex.: data de{" "}
                  <code className={styles.inlineCode}>due_date</code> na base).
                </>
              ) : (
                "Nenhum ingresso registrado no período selecionado."
              )}
            </p>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableScroll}>
                <Table className={styles.table}>
                  <TableHeader>
                    <TableRow className={styles.headerRow}>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colType}`}
                      >
                        Tipo
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colAmount}`}
                      >
                        Monto
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colUnit}`}
                      >
                        Unidade
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colDesc}`}
                      >
                        Descrição
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className={styles.body}>
                    {yieldBundleRows.length > 0 && (
                      <Fragment>
                        <TableRow className={styles.yieldRow}>
                          <TableCell
                            className={`${styles.cell} ${styles.colType}`}
                          >
                            <div className={styles.yieldTitleWrap}>
                              <button
                                type="button"
                                className={styles.yieldToggle}
                                onClick={() =>
                                  setYieldIngressosExpanded((value) => !value)
                                }
                                aria-expanded={yieldIngressosExpanded}
                                aria-label={
                                  yieldIngressosExpanded
                                    ? "Ocultar cada lançamento de rendimento"
                                    : "Ver cada lançamento de rendimento"
                                }
                              >
                                {yieldIngressosExpanded ? "−" : "+"}
                              </button>
                              <div className={styles.yieldTitleText}>
                                <span className={styles.yieldTitle}>
                                  {yieldBundleRows[0]!.type?.name ||
                                    "Rendimentos financeiros"}
                                </span>
                                <span className={styles.yieldCount}>
                                  (
                                  {yieldBundleRows.length}{" "}
                                  {yieldBundleRows.length === 1
                                    ? "lançamento"
                                    : "lançamentos"}
                                  )
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell
                            className={`${styles.cell} ${styles.colAmount} ${styles.cellAmount} ${styles.bundleAmount}`}
                          >
                            {formatBrl(yieldBundleTotalCents)}
                          </TableCell>
                          <TableCell
                            className={`${styles.cell} ${styles.colUnit} ${styles.cellUnit}`}
                          >
                            {yieldUnitLabel}
                          </TableCell>
                          <TableCell
                            className={`${styles.cell} ${styles.colDesc} ${styles.cellDesc}`}
                          >
                            <span className={styles.descText}>
                              {yieldBundleDescText}
                            </span>
                            <span className={styles.dueDate}>
                              Venc. {yieldDueLabel}
                            </span>
                          </TableCell>
                        </TableRow>
                        {yieldIngressosExpanded
                          ? yieldBundleRows.map((inc) =>
                              renderIncomeDataRow(inc, { detail: true }),
                            )
                          : null}
                      </Fragment>
                    )}
                    {singlesRows.map((inc) => renderIncomeDataRow(inc))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </ComponentCard>

        <AddIncomeModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onIncomeAdded={refreshIncomes}
          residentUnits={residentUnits}
          incomeTypes={incomeTypes}
          accounts={accounts}
        />
      </div>
    </>
  );
}