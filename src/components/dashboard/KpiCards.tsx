import type { ReactNode } from "react";
import {
  DashboardAccount,
  DashboardExpense,
  DashboardSlip,
} from "../../hooks/useDashboardData";
import { DollarLineIcon, DocsIcon, TableIcon, AlertHexaIcon } from "../../icons";
import { formatBrl } from "../../utils/format";
import styles from "./KpiCards.module.scss";

interface KpiCardsProps {
  accounts: DashboardAccount[];
  expenses: DashboardExpense[];
  slips: DashboardSlip[];
  loading: boolean;
}

type Tone = "success" | "error" | "brand" | "warning";

interface CardProps {
  title: string;
  value: string;
  subtitle?: string;
  tone: Tone;
  icon: ReactNode;
}

function Card({ title, value, subtitle, tone, icon }: CardProps) {
  return (
    <article className={styles.card}>
      <span className={`${styles.cardIcon} ${styles[`cardIcon--${tone}`]}`}>
        {icon}
      </span>
      <div className={styles.cardBody}>
        <p className={styles.cardTitle}>{title}</p>
        <p className={styles.cardValue}>{value}</p>
        {subtitle && <p className={styles.cardSubtitle}>{subtitle}</p>}
      </div>
    </article>
  );
}

function Skeleton() {
  return <div className={styles.skeleton} />;
}

export default function KpiCards({ accounts, expenses, slips, loading }: KpiCardsProps) {
  if (loading) {
    return (
      <div className={styles.grid}>
        <Skeleton />
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  const totalBalance = accounts.reduce((sum, a) => sum + (a.balance ?? 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount ?? 0), 0);

  const slipsTotal = slips.length;
  const slipsPaid = slips.filter((s) => !!s.paidAt).length;

  const today = new Date().toISOString().slice(0, 10);
  const overdue = slips.filter((s) => !s.paidAt && s.dueDate && s.dueDate < today);
  const overdueAmount = overdue.reduce((sum, s) => sum + (s.amount ?? 0), 0);

  return (
    <div className={styles.grid}>
      <Card
        title="Saldo total"
        value={formatBrl(totalBalance)}
        subtitle={`${accounts.length} conta${accounts.length !== 1 ? "s" : ""} ativa${accounts.length !== 1 ? "s" : ""}`}
        tone={totalBalance >= 0 ? "success" : "error"}
        icon={<DollarLineIcon className={styles.cardIconSvg} />}
      />
      <Card
        title="Boletos do mês"
        value={`${slipsPaid} / ${slipsTotal}`}
        subtitle={slipsTotal > 0 ? `${Math.round((slipsPaid / slipsTotal) * 100)}% cobrados` : "Nenhum gerado"}
        tone="brand"
        icon={<DocsIcon className={styles.cardIconSvg} />}
      />
      <Card
        title="Despesas do mês"
        value={formatBrl(totalExpenses)}
        subtitle={`${expenses.length} lançamento${expenses.length !== 1 ? "s" : ""}`}
        tone="warning"
        icon={<TableIcon className={styles.cardIconSvg} />}
      />
      <Card
        title="Inadimplência"
        value={overdue.length > 0 ? formatBrl(overdueAmount) : "Nenhuma"}
        subtitle={overdue.length > 0 ? `${overdue.length} boleto${overdue.length !== 1 ? "s" : ""} vencido${overdue.length !== 1 ? "s" : ""}` : "Tudo em dia"}
        tone={overdue.length > 0 ? "error" : "success"}
        icon={<AlertHexaIcon className={styles.cardIconSvg} />}
      />
    </div>
  );
}