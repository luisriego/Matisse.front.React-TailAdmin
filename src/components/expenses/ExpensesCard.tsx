import React from 'react';
import ComponentCard from '../common/ComponentCard';
import DataTable, { ColumnDef } from '../tables/DataTable';
import { Expense } from '../../types';
import styles from './ExpensesCard.module.scss';

interface ExpensesCardProps {
  title: string;
  expenses: Expense[];
  columns: ColumnDef<Expense>[];
  loading: boolean;
  error: string | null;
  onAddExpense: () => void;
  
  onImportBankStatement?: () => void;
  className?: string;
}

const ExpensesCard: React.FC<ExpensesCardProps> = ({
  title,
  expenses,
  columns,
  loading,
  error,
  onAddExpense,
  onImportBankStatement,
  className = '',
}) => {
  return (
    <ComponentCard
      title={title}
      className={className}
      headerContent={
        <div className={styles.headerActions}>
          {onImportBankStatement && (
            <button
              type="button"
              onClick={onImportBankStatement}
              className={styles.importBtn}
            >
              Importar extrato
            </button>
          )}
          <button
            type="button"
            onClick={onAddExpense}
            className={styles.addBtn}
          >
            Novo Gasto
            <span className={styles.plusIcon}>+</span>
          </button>
        </div>
      }
    >
      {loading ? (
        <p className={styles.loadingState}>Carregando gastos...</p>
      ) : error ? (
        <p className={styles.errorState}>{error}</p>
      ) : expenses.length === 0 ? (
        <p className={styles.emptyState}>Nenhum gasto para este mês.</p>
      ) : (
        <DataTable columns={columns} data={expenses} />
      )}
    </ComponentCard>
  );
};

export default ExpensesCard;
