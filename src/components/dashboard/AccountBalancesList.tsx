import { useNavigate } from "react-router-dom";
import { DashboardAccount } from "../../hooks/useDashboardData";
import { formatBrl } from "../../utils/format";
import styles from "./AccountBalancesList.module.scss";

interface Props {
  accounts: DashboardAccount[];
  loading: boolean;
}

export default function AccountBalancesList({ accounts, loading }: Props) {
  const navigate = useNavigate();

  if (loading) {
    return <div className={styles.skeleton} />;
  }

  const sorted = [...accounts].sort((a, b) => b.balance - a.balance);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Saldos por conta</h3>
        <button
          type="button"
          onClick={() => navigate("/contas")}
          className={styles.link}
        >
          Ver contas
        </button>
      </div>

      {sorted.length === 0 ? (
        <p className={styles.empty}>Nenhuma conta ativa</p>
      ) : (
        <ul className={styles.list}>
          {sorted.map((account) => (
            <li key={account.id} className={styles.item}>
              <span className={styles.name}>{account.name}</span>
              <span
                className={`${styles.amount} ${
                  account.balance >= 0
                    ? styles["amount--positive"]
                    : styles["amount--negative"]
                }`}
              >
                {formatBrl(account.balance)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}