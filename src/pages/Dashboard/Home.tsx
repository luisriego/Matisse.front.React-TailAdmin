import PageMeta from "../../components/common/PageMeta";
import KpiCards from "../../components/dashboard/KpiCards";
import RevenueExpenseChart from "../../components/dashboard/RevenueExpenseChart";
import GasConsumptionChart from "../../components/dashboard/GasConsumptionChart";
import PendingSlipsTable from "../../components/dashboard/PendingSlipsTable";
import PendingRecurringTable from "../../components/dashboard/PendingRecurringTable";
import AccountBalancesList from "../../components/dashboard/AccountBalancesList";
import { useDashboardData } from "../../hooks/useDashboardData";
import styles from "./Home.module.scss";

export default function Home() {
  const { accounts, expenses, slips, recurring, monthlyHistory, loading, error } =
    useDashboardData();

  return (
    <>
      <PageMeta
        title="Painel do Condomínio | Matisse"
        description="Visão geral operacional do condomínio"
      />

      <div className={styles.stack}>
        {error && <div className={styles.error}>{error}</div>}

        <KpiCards
          accounts={accounts}
          expenses={expenses}
          slips={slips}
          loading={loading}
        />

        <div className={styles.grid}>
          <RevenueExpenseChart data={monthlyHistory} loading={loading} />
          <GasConsumptionChart />
        </div>

        <div className={styles.grid}>
          <PendingSlipsTable slips={slips} loading={loading} />
          <PendingRecurringTable recurring={recurring} loading={loading} />
          <div className={styles.full}>
            <AccountBalancesList accounts={accounts} loading={loading} />
          </div>
        </div>
      </div>
    </>
  );
}
