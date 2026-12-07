import { useMemo, useState, type ReactElement } from "react";
import PageMeta from "../components/common/PageMeta";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import AddExpenseModal from "../components/modal/AddExpenseModal";
import Button from "../components/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { useExpenses } from "../hooks/useExpenses";
import { getDefaultAccountingMonthPeriod } from "../utils/defaultAccountingMonth";
import { formatDateDMY } from "../utils/dateFormat";
import { formatBrl } from "../utils/format";
import { buildPeriodOptions, formatPeriodLabel } from "../utils/period";
import {
  distributionMethodLabel,
  residentUnitLabel,
} from "../utils/expenses";
import type { Expense } from "../types";
import styles from "./Expenses.module.scss";

export default function Expenses() {
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() =>
    getDefaultAccountingMonthPeriod(),
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const {
    expenses,
    residentUnits,
    expenseTypes,
    accounts,
    isLoading,
    error,
    refreshExpenses,
  } = useExpenses(selectedPeriod);

  const periodOptions = useMemo(() => buildPeriodOptions(24), []);

  const renderExpenseRow = (expense: Expense): ReactElement => {
    const description = (expense.description || "").trim();
    return (
      <TableRow key={expense.id}>
        <TableCell
          className={`${styles.cell} ${styles.colType} ${styles.cellStrong}`}
        >
          {expense.expenseType?.name || "Não especificado"}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colMethod} ${styles.cellMuted}`}
        >
          {distributionMethodLabel(expense)}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colAmount} ${styles.cellStrong}`}
        >
          {formatBrl(expense.amount)}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colDueDate} ${styles.cellMuted}`}
        >
          {formatDateDMY(expense.dueDate)}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colUnit} ${styles.cellMuted}`}
        >
          {residentUnitLabel(expense, residentUnits)}
        </TableCell>
        <TableCell
          className={`${styles.cell} ${styles.colDesc} ${styles.cellMuted}`}
        >
          <span className={styles.cellDescText} title={description || undefined}>
            {description || "—"}
          </span>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <>
      <PageMeta
        title="Despesas | Matisse"
        description="Página para registro de novas despesas"
      />
      <PageBreadcrumb pageTitle="Despesas" />
      <div className={styles.page}>
        <div className={styles.periodBar}>
          <label className={styles.periodLabel}>
            <span>Mês/Ano</span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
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
          title={`Despesas de ${formatPeriodLabel(selectedPeriod)}`}
          headerContent={
            <Button
              size="sm"
              endIcon={<span>+</span>}
              onClick={() => setIsAddModalOpen(true)}
            >
              Novo Gasto
            </Button>
          }
        >
          {isLoading ? (
            <p className={styles.status}>Carregando gastos...</p>
          ) : error ? (
            <p className={`${styles.status} ${styles.statusError}`}>
              Falha ao carregar as despesas.
            </p>
          ) : expenses.length === 0 ? (
            <p className={`${styles.status} ${styles.statusMuted}`}>
              Nenhum gasto para este mês.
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
                        className={`${styles.headerCell} ${styles.colMethod}`}
                      >
                        Método de Distribuição
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colAmount}`}
                      >
                        Monto
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colDueDate}`}
                      >
                        Vencimento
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
                    {expenses.map((expense) => renderExpenseRow(expense))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </ComponentCard>

        <AddExpenseModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onExpenseAdded={refreshExpenses}
          expenseTypes={expenseTypes}
          residentUnits={residentUnits}
          accounts={accounts}
        />
      </div>
    </>
  );
}