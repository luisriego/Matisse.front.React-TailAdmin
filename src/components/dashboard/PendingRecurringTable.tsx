import { useNavigate } from "react-router-dom";
import { DashboardRecurring } from "../../hooks/useDashboardData";
import { formatBrl } from "../../utils/format";
import styles from "./PendingRecurringTable.module.scss";

interface Props {
  recurring: DashboardRecurring[];
  loading: boolean;
}

export default function PendingRecurringTable({ recurring, loading }: Props) {
  const navigate = useNavigate();

  if (loading) {
    return <Skeleton />;
  }

  const pending = [...recurring]
    .sort((a, b) => a.dueDay - b.dueDay)
    .slice(0, 5);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Despesas recorrentes pendentes</h3>
        <button
          type="button"
          onClick={() => navigate("/despesas")}
          className={styles.link}
        >
          Ver despesas
        </button>
      </div>

      {pending.length === 0 ? (
        <p className={styles.empty}>
          Nenhuma despesa recorrente pendente neste mês
        </p>
      ) : (
        <RecurringRows pending={pending} />
      )}
    </div>
  );
}

function RecurringRows({ pending }: { pending: DashboardRecurring[] }) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Descrição</th>
            <th className={styles.right}>Valor</th>
            <th className={styles.right}>Dia</th>
          </tr>
        </thead>
        <tbody>
          {pending.map((row) => (
            <tr key={row.id}>
              <td className={styles.description}>
                {row.description || row.type || "—"}
              </td>
              <td className={`${styles.right} ${styles.strong}`}>
                {formatBrl(row.amount)}
              </td>
              <td className={styles.right}>
                {row.dueDay > 0 ? `Dia ${row.dueDay}` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Skeleton() {
  return <div className={styles.skeleton} />;
}