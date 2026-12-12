import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DataTable, { ColumnDef } from "../tables/DataTable";
import {
  AccountLedgerRow,
  buildAccountLedger,
  mergeLedgerExpenseSources,
  parseLedgerSourceList,
} from "../../utils/buildAccountLedger";
import { formatDateDMY } from "../../utils/dateFormat";
import styles from "./AccountLedgerPanel.module.scss";

interface LedgerMovementRaw {
  kind?: string;
  id?: string;
  occurredOn?: string;
  payload?: Record<string, unknown>;
}

async function parseJsonFlexible<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function formatBrlFromCents(cents: number): string {
  if (!Number.isFinite(cents)) return "—";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export interface AccountLedgerPanelProps {
  accountId: string;
  accountName: string;
  /** Saldo já vindo da lista de contas (mostrado enquanto o /balance carrega). */
  balanceHintCents: number;
  onClose: () => void;
}

export default function AccountLedgerPanel({
  accountId,
  accountName,
  balanceHintCents,
  onClose,
}: AccountLedgerPanelProps) {
  const [rows, setRows] = useState<AccountLedgerRow[]>([]);
  const [balanceCents, setBalanceCents] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expensesGlobalOk, setExpensesGlobalOk] = useState<boolean | null>(null);
  const [incomesOk, setIncomesOk] = useState<boolean | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const now = new Date();
  const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(currentYm);

  const monthOptions = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("pt-BR", { month: "short", year: "numeric" });
      return { value: val, label };
    });
  }, []);

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const { signal } = ac;

    setLoading(true);
    setError(null);
    setExpensesGlobalOk(null);
    setIncomesOk(null);
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Não tenho token de sessão — não consigo pedir dados ao servidor.");
      setLoading(false);
      return;
    }
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // 1. Fetch balance
      const balRes = await fetch(`/api/v1/accounts/${accountId}/balance`, { headers, signal });
      if (signal.aborted) return;
      if (balRes.ok) {
        const balJson = await parseJsonFlexible<{ balance?: number }>(balRes);
        setBalanceCents(typeof balJson?.balance === "number" ? balJson.balance : null);
      } else {
        setBalanceCents(null);
      }

      // 2. Try native /api/v1/ledger/movements/{year}/{month}?accountId={id}
      const [yearStr, monthStr] = selectedMonth.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr);

      let nativeSucceeded = false;
      if (year && month) {
        try {
          const nativeRes = await fetch(
            `/api/v1/ledger/movements/${year}/${month}?accountId=${encodeURIComponent(accountId)}`,
            { headers, signal }
          );
          if (nativeRes.ok) {
            const data = await nativeRes.json();
            if (data && Array.isArray(data.movements)) {
              const mapped: AccountLedgerRow[] = data.movements.map((m: LedgerMovementRaw, idx: number) => {
                const isExpense = m.kind === "expense";
                const payload = m.payload ?? {};
                const amount = payload.amount;
                const cents = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
                const dueDate = payload.dueDate;
                const paidAt = payload.paidAt;
                const dateStr =
                  m.occurredOn ||
                  (dueDate as { date?: string } | undefined)?.date ||
                  (dueDate as string | undefined) ||
                  (paidAt as { date?: string } | undefined)?.date ||
                  (paidAt as string | undefined) ||
                  "";
                const sortTime = dateStr ? new Date(dateStr).getTime() : idx;
                return {
                  id: `${m.kind}-${m.id || idx}`,
                  sortTime: Number.isNaN(sortTime) ? idx : sortTime,
                  postedDateRaw: dateStr || new Date().toISOString(),
                  direction: isExpense ? "saida" : "entrada",
                  kindLabel: isExpense
                    ? (payload.type as { name?: string } | undefined)?.name || "Despesa"
                    : (payload.type as { name?: string } | undefined)?.name || "Ingresso",
                  description: (payload.description as string | undefined) || "—",
                  amountCents: cents,
                  signedCents: isExpense ? -Math.abs(cents) : Math.abs(cents),
                };
              });
              setRows(mapped);
              nativeSucceeded = true;
            }
          }
        } catch (nativeErr) {
          if ((nativeErr as Error)?.name === "AbortError") return;
        }
      }

      if (nativeSucceeded) return;

      // 3. Fallback for older environments without native ledger movements
      const [incRes, globalRes] = await Promise.all([
        fetch("/api/v1/incomes", { headers, signal }),
        fetch("/api/v1/expenses", { headers, signal }),
      ]);

      if (signal.aborted) return;

      const globalOk = globalRes.ok;
      setExpensesGlobalOk(globalOk);

      const incOk = incRes.ok;
      setIncomesOk(incOk);

      const expenseJsonParts: unknown[] = [];
      if (globalRes.ok) {
        expenseJsonParts.push(await globalRes.json().catch(() => null));
      }

      if (year && month) {
        const rangeRes = await fetch(`/api/v1/expenses/date-range/${year}/${month}`, {
          headers,
          signal,
        });
        if (rangeRes.ok) expenseJsonParts.push(await rangeRes.json().catch(() => null));
      }

      if (signal.aborted) return;

      const mergedExpenses = mergeLedgerExpenseSources(...expenseJsonParts);
      const incomesData = incOk ? await incRes.json().catch(() => null) : null;
      const incomesParsed = parseLedgerSourceList(incomesData);

      setRows(buildAccountLedger(accountId, mergedExpenses, incomesParsed));
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      console.error(e);
      setError("Falha de rede ou resposta inválida ao carregar movimentos.");
    } finally {
      if (abortRef.current === ac) setLoading(false);
    }
  }, [accountId, selectedMonth]);

  useEffect(() => {
    void load();
    return () => {
      abortRef.current?.abort();
    };
  }, [load]);

  const saldo = balanceCents ?? balanceHintCents;
  const saldoNonZero = saldo !== 0;
  const onlyOutflows =
    rows.length > 0 && rows.every((r) => r.direction === "saida");

  const columns: ColumnDef<AccountLedgerRow>[] = useMemo(
    () => [
      {
        key: "posted",
        header: "Data",
        className: styles.colDate,
        cell: (r) => (
          <span className={styles.cellDate}>
            {formatDateDMY(r.postedDateRaw)}
          </span>
        ),
      },
      {
        key: "flow",
        header: "Fluxo",
        className: styles.colFlow,
        cell: (r) => (
          <span
            className={r.direction === "entrada" ? styles.textPositive : styles.textNegative}
          >
            {r.direction === "entrada" ? "Entrada" : "Saída"}
          </span>
        ),
      },
      {
        key: "kind",
        header: "Categoria",
        className: styles.colKind,
        cell: (r) => (
          <span className={styles.cellKind}>{r.kindLabel}</span>
        ),
      },
      {
        key: "description",
        header: "Descrição",
        className: styles.colDescription,
        cell: (r) => (
          <span
            className={styles.cellDescription}
            title={r.description}
          >
            {r.description}
          </span>
        ),
      },
      {
        key: "amount",
        header: "Valor",
        className: styles.colAmount,
        cell: (r) => (
          <span
            className={r.signedCents >= 0 ? styles.textPositive : styles.textNegative}
          >
            {(r.signedCents / 100).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>
        ),
      },
    ],
    []
  );

  const emptyExplanation = (() => {
    if (error) return null;
    if (rows.length > 0) return null;
    if (loading) return null;

    const parts: string[] = [];

    if (expensesGlobalOk === false) {
      parts.push(
        "Não consegui obter a lista global de despesas (GET /api/v1/expenses). Mesmo assim juntei os últimos 24 meses via GET /api/v1/expenses/date-range/{ano}/{mês} (em lotes)."
      );
    }
    if (incomesOk === false) {
      parts.push("Não consegui obter a lista de ingressos (GET /api/v1/incomes).");
    }

    if (saldoNonZero) {
      parts.push(
        "O saldo desta conta vem do servidor (há movimento contabilístico), mas esta vista só lista o que as APIs de despesas e ingressos devolvem ligado explicitamente a esta conta no JSON (accountId, account.id, etc.). Se continua vazio, não significa que «não existam movimentos»: significa que não consigo mostrá-los com os dados expostos (extrato OFX, saldo inicial, lançamentos internos, etc.). A solução correta é o back-end expor um endpoint de movimentos por conta."
      );
    } else {
      parts.push(
        "Não há linhas para mostrar: ou não há despesas/ingressos associados a esta conta nas respostas recebidas, ou o saldo vem só de ajustes iniciais."
      );
    }

    return parts.join("\n\n");
  })();

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <h4
            className={styles.title}
            title={accountName}
          >
            {accountName}
          </h4>
          <button
            type="button"
            onClick={onClose}
            className={styles.closeBtn}
          >
            Fechar
          </button>
        </div>
        <div className={styles.controlsRow}>
          <p className={styles.balanceRow}>
            <span className={styles.balanceLabel}>Saldo (servidor):</span>
            <span
              className={`${styles.balanceValue} ${
                saldo < 0 ? styles.balanceNegative : styles.balanceNeutral
              }`}
            >
              {formatBrlFromCents(saldo)}
            </span>
            {loading && (
              <span className={styles.syncHint}>(a sincronizar)</span>
            )}
          </p>
          <div className={styles.monthFilter}>
            <label htmlFor="ledger-month-select" className={styles.monthLabel}>
              Mês:
            </label>
            <select
              id="ledger-month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className={styles.monthSelect}
            >
              {monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className={styles.content}>
        {loading && rows.length === 0 ? (
          <div className={styles.loadingList}>
            <p className={styles.loadingText}>A carregar movimentos…</p>
            <div
              className={styles.skeleton}
              aria-hidden
            />
          </div>
        ) : error ? (
          <p className={styles.errorText}>{error}</p>
        ) : rows.length === 0 ? (
          <div className={styles.emptyPanel}>
            <p className={styles.emptyTitle}>Sem linhas para este extrato</p>
            <div className={styles.emptyBody}>
              {emptyExplanation}
            </div>
          </div>
        ) : (
          <>
            <DataTable fullWidth columns={columns} data={rows} />
            {onlyOutflows && (
              <p className={styles.outflowNote}>
                Só aparecem «Saída» porque este extrato lista sobretudo{" "}
                <span className={styles.inlineStrong}>despesas</span> com
                conta no JSON. Os{" "}
                <span className={styles.inlineStrong}>ingressos</span>{" "}
                que recebemos da API muitas vezes não trazem ligação a esta conta; as entradas podem
                existir (outra conta, liquidação, extrato) mas não aparecem aqui até o servidor as
                expor ligadas à conta.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
