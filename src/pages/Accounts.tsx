import { Fragment, useMemo, useState } from "react";
import ComponentCard from "../components/common/ComponentCard";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import PageMeta from "../components/common/PageMeta";
import AccountLedgerPanel from "../components/accounts/AccountLedgerPanel";
import { Account } from "../types/accountApi";
import Switch from "../components/ui/Switch";
import Button from "../components/ui/button/Button";
import EditAccountModal from "../components/modal/EditAccountModal";
import SetInitialBalanceModal from "../components/modal/SetInitialBalanceModal";
import AddAccountModal from "../components/modal/AddAccountModal";
import BankStatementImportModal from "../components/modal/BankStatementImportModal";
import { ChevronDownIcon, PencilIcon, TrashBinIcon, DollarLineIcon } from "../icons";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "../components/ui/table";
import { useAccounts } from "../hooks/useAccounts";
import { formatBrl } from "../utils/format";
import styles from "./Accounts.module.scss";

export default function Accounts() {
  const { accounts, isLoading, error, toggleAccount, refreshAccounts } = useAccounts();
  const [expandedAccountId, setExpandedAccountId] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isSetInitialBalanceModalOpen, setIsSetInitialBalanceModalOpen] = useState(false);
  const [accountToSetInitialBalance, setAccountToSetInitialBalance] = useState<Account | null>(null);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
  const [isImportStatementOpen, setIsImportStatementOpen] = useState(false);

  const handleToggleAccount = (accountId: string, isActive: boolean) => {
    toggleAccount.mutate({ accountId, isActive });
  };

  const handleOpenEditModal = (account: Account) => {
    setSelectedAccount(account);
    setIsEditModalOpen(true);
  };

  const handleOpenSetInitialBalanceModal = (account: Account) => {
    setAccountToSetInitialBalance(account);
    setIsSetInitialBalanceModalOpen(true);
  };

  const toggleLedger = (accountId: string) => {
    setExpandedAccountId((prev) => (prev === accountId ? null : accountId));
  };

  const { totalBalanceCents, activeAccountsCount } = useMemo(() => {
    let total = 0;
    let active = 0;
    for (const account of accounts) {
      if (typeof account.balance === "number" && Number.isFinite(account.balance)) {
        total += account.balance;
      }
      if (account.isActive) active += 1;
    }
    return { totalBalanceCents: total, activeAccountsCount: active };
  }, [accounts]);

  const renderContent = () => {
    if (isLoading) {
      return <p className={styles.status}>Carregando...</p>;
    }

    if (error) {
      return <p className={styles.status}>Erro ao carregar dados: {error}</p>;
    }

    return (
      <div className={styles.content}>
        {accounts.length > 0 && (
          <div className={styles.summary}>
            <div>
              <p className={styles.summaryLabel}>Total das contas</p>
              <p className={styles.summaryHint}>
                Soma de {accounts.length} conta(s) contabilística(s) — deve coincidir com o
                saldo do extrato da conta bancária única do condomínio.
              </p>
            </div>
            <p
              className={`${styles.summaryValue} ${
                totalBalanceCents < 0 ? styles.negative : ""
              }`.trim()}
            >
              {formatBrl(totalBalanceCents)}
            </p>
          </div>
        )}

        <div className={styles.tableCard}>
          <div className={styles.tableScroll}>
            <Table className={styles.table}>
              <TableHeader className={styles.headerRow}>
                <TableRow>
                  <TableCell isHeader className={`${styles.headerCell} ${styles.expandHeaderCell}`}>
                    <span className={styles.srOnly}>Expandir movimentos</span>
                  </TableCell>
                  <TableCell
                    isHeader
                    className={`${styles.headerCell} ${styles.colName}`}
                  >
                    Nome
                  </TableCell>
                  <TableCell
                    isHeader
                    className={`${styles.headerCell} ${styles.colDescription}`}
                  >
                    Descrição
                  </TableCell>
                  <TableCell
                    isHeader
                    className={`${styles.headerCell} ${styles.headerCellRight} ${styles.colBalance}`}
                  >
                    Saldo
                  </TableCell>
                  <TableCell
                    isHeader
                    className={`${styles.headerCell} ${styles.colStatus}`}
                  >
                    Estado
                  </TableCell>
                  <TableCell
                    isHeader
                    className={`${styles.headerCell} ${styles.headerCellCenter} ${styles.colActions}`}
                  >
                    Ações
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className={styles.body}>
                {accounts.map((account) => {
                  const isOpen = expandedAccountId === account.id;
                  const isToggling =
                    toggleAccount.isPending &&
                    toggleAccount.variables?.accountId === account.id;
                  return (
                    <Fragment key={account.id}>
                      <TableRow>
                        <TableCell className={styles.expandCell}>
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`ledger-panel-${account.id}`}
                            aria-label={isOpen ? "Fechar movimentos da conta" : "Ver movimentos da conta"}
                            onClick={() => toggleLedger(account.id)}
                            className={styles.expandButton}
                          >
                            <ChevronDownIcon
                              className={`${styles.expandIcon} ${
                                isOpen ? styles.expandIconOpen : ""
                              }`.trim()}
                            />
                          </button>
                        </TableCell>
                        <TableCell className={styles.cell}>
                          <span className={styles.accountName}>{account.name}</span>
                        </TableCell>
                        <TableCell className={styles.cell}>
                          <p
                            className={styles.accountDescription}
                            title={account.description || ""}
                          >
                            {account.description}
                          </p>
                        </TableCell>
                        <TableCell className={`${styles.cell} ${styles.cellRight}`}>
                          <span
                            className={`${styles.balance} ${
                              account.balance < 0 ? styles.balanceNegative : ""
                            }`.trim()}
                          >
                            {formatBrl(account.balance)}
                          </span>
                        </TableCell>
                        <TableCell className={styles.cell}>
                          <Switch
                            checked={account.isActive}
                            onChange={(newIsActive) => handleToggleAccount(account.id, newIsActive)}
                            disabled={isToggling}
                            label={account.isActive ? "Ativa" : "Inativa"}
                          />
                        </TableCell>
                        <TableCell className={`${styles.cell} ${styles.cellCenter}`}>
                          <div className={styles.actionButtons}>
                            <button
                              type="button"
                              className={`${styles.actionButton} ${styles.actionDelete}`}
                            >
                              <TrashBinIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(account)}
                              className={`${styles.actionButton} ${styles.actionEdit}`}
                            >
                              <PencilIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenSetInitialBalanceModal(account)}
                              className={`${styles.actionButton} ${styles.actionBalance}`}
                              title="Definir ou corrigir saldo inicial"
                            >
                              <DollarLineIcon />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {isOpen && (
                        <TableRow className={styles.ledgerRow}>
                          <TableCell
                            colSpan={6}
                            className={styles.ledgerCell}
                            id={`ledger-panel-${account.id}`}
                          >
                            <div className={styles.ledgerScroll}>
                              <AccountLedgerPanel
                                accountId={account.id}
                                accountName={account.name}
                                balanceHintCents={account.balance}
                                onClose={() => setExpandedAccountId(null)}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
                {accounts.length > 0 && (
                  <TableRow className={styles.totalRow}>
                    <TableCell className={styles.expandCell} />
                    <TableCell
                      colSpan={2}
                      className={styles.totalLabel}
                    >
                      Total ({accounts.length} contas
                      {activeAccountsCount < accounts.length
                        ? `, ${activeAccountsCount} ativas`
                        : ""}
                      )
                    </TableCell>
                    <TableCell className={`${styles.totalValue} ${styles.cellRight}`}>
                      <span
                        className={
                          totalBalanceCents < 0 ? styles.negative : undefined
                        }
                      >
                        {formatBrl(totalBalanceCents)}
                      </span>
                    </TableCell>
                    <TableCell colSpan={2} className={styles.totalSpacer} />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageMeta
        title="Contas | Matisse"
        description="Página de listagem de contas"
      />
      <PageBreadcrumb pageTitle="Contas" />
      <div className={styles.page}>
        <ComponentCard
          title="Todas as Contas"
          headerContent={
            <div className={styles.headerActions}>
              <Button
                variant="outline"
                onClick={() => setIsImportStatementOpen(true)}
              >
                Importar extrato
              </Button>
              <Button onClick={() => setIsAddAccountModalOpen(true)}>
                Nova Conta +
              </Button>
            </div>
          }
        >
          {renderContent()}
        </ComponentCard>
        <EditAccountModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          account={selectedAccount}
          onAccountUpdate={refreshAccounts}
        />
        <SetInitialBalanceModal
          isOpen={isSetInitialBalanceModalOpen}
          onClose={() => setIsSetInitialBalanceModalOpen(false)}
          account={accountToSetInitialBalance}
          onInitialBalanceSet={() => {
            refreshAccounts();
            setIsSetInitialBalanceModalOpen(false);
          }}
        />
        <AddAccountModal
          isOpen={isAddAccountModalOpen}
          onClose={() => setIsAddAccountModalOpen(false)}
          onAccountAdded={() => {
            refreshAccounts();
            setIsAddAccountModalOpen(false);
          }}
        />
        <BankStatementImportModal
          isOpen={isImportStatementOpen}
          onClose={() => setIsImportStatementOpen(false)}
          onSuccess={refreshAccounts}
        />
      </div>
    </>
  );
}