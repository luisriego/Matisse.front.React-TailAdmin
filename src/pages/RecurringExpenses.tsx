import { useState, type ReactElement } from "react";
import PageMeta from "../components/common/PageMeta";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import AddExpenseModal from "../components/modal/AddExpenseModal";
import Badge from "../components/ui/badge/Badge";
import Button from "../components/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  useRecurringExpenses,
  type RecurringExpense,
} from "../hooks/useRecurringExpenses";
import { formatBrl } from "../utils/format";
import styles from "./RecurringExpenses.module.scss";

export default function RecurringExpenses() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const {
    definitions,
    residentUnits,
    expenseTypes,
    accounts,
    isLoading,
    error,
    refreshRecurringExpenses,
  } = useRecurringExpenses(year);

  const renderDefinitionRow = (definition: RecurringExpense): ReactElement => (
    <TableRow key={definition.id}>
      <TableCell
        className={`${styles.cell} ${styles.colDesc} ${styles.cellMuted}`}
      >
        <span
          className={styles.cellDescText}
          title={definition.description || undefined}
        >
          {definition.description || "—"}
        </span>
      </TableCell>
      <TableCell className={`${styles.cell} ${styles.colStatus}`}>
        <Badge size="sm" color={definition.isActive ? "success" : "error"}>
          {definition.isActive ? "Ativo" : "Inativo"}
        </Badge>
      </TableCell>
      <TableCell
        className={`${styles.cell} ${styles.colDueDay} ${styles.cellMuted}`}
      >
        {definition.dueDay}
      </TableCell>
      <TableCell
        className={`${styles.cell} ${styles.colMonths} ${styles.cellMuted}`}
      >
        {definition.monthsOfYear.join(", ")}
      </TableCell>
      <TableCell className={`${styles.cell} ${styles.colAmountType}`}>
        <Badge
          size="sm"
          color={definition.hasPredefinedAmount ? "info" : "warning"}
        >
          {definition.hasPredefinedAmount ? "Fixo" : "Variável"}
        </Badge>
      </TableCell>
      <TableCell
        className={`${styles.cell} ${styles.colAmount} ${styles.cellStrong}`}
      >
        {definition.hasPredefinedAmount
          ? formatBrl(definition.amount)
          : "N/A"}
      </TableCell>
    </TableRow>
  );

  return (
    <>
      <PageMeta
        title="Gastos Recurrentes | Matisse"
        description="Página de definições de gastos recorrentes"
      />
      <PageBreadcrumb pageTitle="Gastos Recurrentes" />
      <div className={styles.page}>
        <div className={styles.yearBar}>
          <div className={styles.yearNav}>
            <button
              type="button"
              className={styles.yearButton}
              aria-label="Ano anterior"
              onClick={() => setYear((current) => current - 1)}
            >
              &lt;
            </button>
            <span className={styles.yearLabel}>{year}</span>
            <button
              type="button"
              className={styles.yearButton}
              aria-label="Próximo ano"
              onClick={() => setYear((current) => current + 1)}
            >
              &gt;
            </button>
          </div>
        </div>

        <ComponentCard
          title="Definições de Gastos Recorrentes"
          headerContent={
            <Button
              size="sm"
              endIcon={<span>+</span>}
              onClick={() => setIsAddModalOpen(true)}
            >
              Nova Definição
            </Button>
          }
        >
          {isLoading ? (
            <p className={styles.status}>Carregando definições...</p>
          ) : error ? (
            <p className={`${styles.status} ${styles.statusError}`}>
              Falha ao carregar as definições de gastos recorrentes.
            </p>
          ) : definitions.length === 0 ? (
            <p className={`${styles.status} ${styles.statusMuted}`}>
              Nenhuma definição de gasto recorrente encontrada para este ano.
            </p>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableScroll}>
                <Table className={styles.table}>
                  <TableHeader>
                    <TableRow className={styles.headerRow}>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colDesc}`}
                      >
                        Descrição
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colStatus}`}
                      >
                        Status
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colDueDay}`}
                      >
                        Dia Venc.
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colMonths}`}
                      >
                        Meses
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colAmountType}`}
                      >
                        Tipo de Monto
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colAmount}`}
                      >
                        Monto Padrão
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className={styles.body}>
                    {definitions.map(renderDefinitionRow)}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </ComponentCard>

        <AddExpenseModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onExpenseAdded={() => {
            refreshRecurringExpenses();
            setIsAddModalOpen(false);
          }}
          expenseTypes={expenseTypes}
          residentUnits={residentUnits}
          accounts={accounts}
          startAsRecurring
        />
      </div>
    </>
  );
}