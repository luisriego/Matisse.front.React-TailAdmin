import { useNavigate } from "react-router-dom";
import { DashboardSlip } from "../../hooks/useDashboardData";
import { daysOverdue, formatDateBr } from "../../utils/dateFormat";
import { formatBrl } from "../../utils/format";
import styles from "./PendingSlipsTable.module.scss";

interface Props {
  slips: DashboardSlip[];
  loading: boolean;
}

export default function PendingSlipsTable({ slips, loading }: Props) {
  const navigate = useNavigate();

  if (loading) {
    return <div className={styles.skeleton} />;
  }

  const today = new Date().toISOString().slice(0, 10);
  const overdue = slips
    .filter((s) => !s.paidAt && s.dueDate && s.dueDate < today)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Boletos vencidos</h3>
        <button
          type="button"
          onClick={() => navigate("/boletos")}
          className={styles.link}
        >
          Ver todos
        </button>
      </div>

      {overdue.length === 0 ? (
        <p className={styles.empty}>Nenhum boleto vencido — tudo em dia!</p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Unidade</th>
                <th className={styles.right}>Valor</th>
                <th className={styles.right}>Vencimento</th>
                <th className={styles.right}>Atraso</th>
              </tr>
            </thead>
            <tbody>
              {overdue.slice(0, 10).map((slip) => (
                <tr key={slip.id}>
                  <td>
                    {slip.unitLabel ?? slip.residentUnitId?.slice(0, 8) ?? "—"}
                  </td>
                  <td className={`${styles.right} ${styles.strong}`}>
                    {slip.amount ? formatBrl(slip.amount) : "—"}
                  </td>
                  <td className={styles.right}>
                    {slip.dueDate ? formatDateBr(slip.dueDate) : "—"}
                  </td>
                  <td className={styles.right}>
                    {slip.dueDate ? (
                      <span className={styles.badge}>{daysOverdue(slip.dueDate)}d</span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}