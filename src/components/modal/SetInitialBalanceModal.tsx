import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { Account } from '../../types/accountApi';
import DatePicker from '../form/date-picker'; 
import { formatDateYYYYMMDDLocal } from '../../utils/moneyParsing'; 
import styles from './SetInitialBalanceModal.module.scss';

interface SetInitialBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: Account | null;
  onInitialBalanceSet: () => void;
}

interface PreviewBreakdownItem {
  accountName: string;
  absorbedInCents: number;
}

interface PreviewFinalBalanceItem {
  accountName: string;
  finalBalanceInCents: number;
}

interface InitialSetupPreview {
  previewId: string;
  bankBalanceInCents: number;
  accountsInputTotalInCents: number;
  discrepancyInCents: number;
  absorptionOrder: string[];
  absorbedBreakdown: PreviewBreakdownItem[];
  finalBalances: PreviewFinalBalanceItem[];
}

interface InitialSetupConfirmResult {
  adjustedAmountInCents: number;
  adjustedAccountName: string;
}

function toCents(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100);
}

function toCurrency(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function readNumber(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() && Number.isFinite(Number(raw))) return Number(raw);
  return 0;
}

function parsePreview(raw: Record<string, unknown>): InitialSetupPreview {
  const absorbedRaw =
    (Array.isArray(raw.absorbedBreakdown) ? raw.absorbedBreakdown : null) ??
    (Array.isArray(raw.absorbed_breakdown) ? raw.absorbed_breakdown : null) ??
    [];
  const finalRaw =
    (Array.isArray(raw.finalBalances) ? raw.finalBalances : null) ??
    (Array.isArray(raw.final_balances) ? raw.final_balances : null) ??
    [];
  const orderRaw =
    (Array.isArray(raw.absorptionOrder) ? raw.absorptionOrder : null) ??
    (Array.isArray(raw.absorption_order) ? raw.absorption_order : null) ??
    [];

  return {
    previewId: String(raw.previewId ?? raw.preview_id ?? '').trim(),
    bankBalanceInCents: readNumber(raw.bankBalanceInCents ?? raw.bank_balance_in_cents),
    accountsInputTotalInCents: readNumber(
      raw.accountsInputTotalInCents ?? raw.accounts_input_total_in_cents
    ),
    discrepancyInCents: readNumber(raw.discrepancyInCents ?? raw.discrepancy_in_cents),
    absorptionOrder: orderRaw.map((x) => String(x)),
    absorbedBreakdown: absorbedRaw
      .filter((x) => x && typeof x === 'object')
      .map((x) => {
        const row = x as Record<string, unknown>;
        return {
          accountName: String(row.accountName ?? row.account_name ?? '—'),
          absorbedInCents: readNumber(row.absorbedInCents ?? row.absorbed_in_cents),
        };
      }),
    finalBalances: finalRaw
      .filter((x) => x && typeof x === 'object')
      .map((x) => {
        const row = x as Record<string, unknown>;
        return {
          accountName: String(row.accountName ?? row.account_name ?? '—'),
          finalBalanceInCents: readNumber(row.finalBalanceInCents ?? row.final_balance_in_cents),
        };
      }),
  };
}

function parseConfirmResult(raw: Record<string, unknown>): InitialSetupConfirmResult {
  return {
    adjustedAmountInCents: readNumber(raw.adjustedAmountInCents ?? raw.adjusted_amount_in_cents),
    adjustedAccountName: String(raw.adjustedAccountName ?? raw.adjusted_account_name ?? '—'),
  };
}

const SetInitialBalanceModal: React.FC<SetInitialBalanceModalProps> = ({ isOpen, onClose, account, onInitialBalanceSet }) => {
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<InitialSetupPreview | null>(null);
  const [confirmUnderstood, setConfirmUnderstood] = useState(false);
  const [confirmTrace, setConfirmTrace] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAmount(0);
      setDate(formatDateYYYYMMDDLocal(new Date()));
      setError(null);
      setPreview(null);
      setConfirmUnderstood(false);
      setConfirmTrace(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setPreview(null);
    setConfirmUnderstood(false);
    setConfirmTrace(null);
  }, [amount, date, account?.id, isOpen]);

  const loadPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;

    setIsPreviewLoading(true);
    setError(null);
    setConfirmTrace(null);

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Token de autenticação não encontrado.');
      setIsPreviewLoading(false);
      return;
    }

    try {
      const payload = {
        accountId: account.id,
        amountInCents: toCents(amount),
        date,
      };
      let response = await fetch('/api/v1/setup/initial-balances/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (response.status === 404) {
        response = await fetch('/api/v1/initial-setup/preview', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      if (response.ok) {
        const body = (await response.json()) as Record<string, unknown>;
        const parsed = parsePreview(body);
        if (!parsed.previewId) {
          setError('Preview inválido: resposta sem previewId.');
          setPreview(null);
          return;
        }
        setPreview(parsed);
        setConfirmUnderstood(false);
      } else {
        const errorData = await response.json();
        setPreview(null);
        setError(errorData.message || 'Ocorreu um erro ao calcular o preview do ajuste.');
        console.error('Error previewing initial setup:', errorData);
      }
    } catch (error) {
      setError('Falha na comunicação com o servidor. Tente novamente.');
      console.error('Error previewing initial setup:', error);
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview || !account) return;
    setIsConfirmLoading(true);
    setError(null);
    setConfirmTrace(null);

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Token de autenticação não encontrado.');
      setIsConfirmLoading(false);
      return;
    }

    try {
      let response = await fetch('/api/v1/setup/initial-balances/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ accountId: account.id, previewId: preview.previewId })
      });
      if (response.status === 404) {
        response = await fetch('/api/v1/initial-setup/confirm', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ accountId: account.id, previewId: preview.previewId })
        });
      }
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || 'Ocorreu um erro ao confirmar o ajuste.');
        return;
      }
      const body = (await response.json()) as Record<string, unknown>;
      const result = parseConfirmResult(body);
      const trace =
        result.adjustedAmountInCents !== 0
          ? `Se ajustó ${toCurrency(result.adjustedAmountInCents)} en cuenta ${result.adjustedAccountName}.`
          : 'Ajuste confirmado sem divergência final.';
      setConfirmTrace(trace);
      onInitialBalanceSet();
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setError('Falha na comunicação com o servidor. Tente novamente.');
      console.error('Error confirming initial setup:', err);
    } finally {
      setIsConfirmLoading(false);
    }
  };

  if (!isOpen || !account) {
    return null;
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-3/4 max-w-[500px]">
      <div className={`no-scrollbar ${styles.modalBody}`}>
        <div className={styles.modalHeader}>
          <h4 className={styles.modalTitle}>Definir Saldo Inicial</h4>
          <p className={styles.modalSubtitle}>Defina o saldo inicial para a conta: {account.name}</p>
        </div>
        <form className={styles.modalForm} onSubmit={loadPreview}>
          <div className={`custom-scrollbar ${styles.scrollArea}`}>
            <div className={styles.sectionGap}>
              <div className={styles.fieldGrid}>
                <div className={styles.colSpan1}>
                  <label htmlFor="initial-balance-amount" className={styles.label}>Valor</label>
                  <input
                    className={styles.field}
                    type="number"
                    id="initial-balance-amount"
                    name="amount"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value))}
                    step="0.01"
                    required
                  />
                </div>
                <div className={styles.colSpan1}>
                  <DatePicker
                    id="initial-balance-date"
                    label="Data"
                    defaultDate={date}
                    onChange={([selectedDate]) => {
                      if (selectedDate) {
                        setDate(formatDateYYYYMMDDLocal(selectedDate));
                      }
                    }}
                    placeholder="Seleccionar fecha"
                  />
                </div>
              </div>
            </div>
            {preview && (
              <div className={styles.previewPanel}>
                <h5 className={styles.previewTitle}>Preview do ajuste</h5>
                <p>Saldo banco: <strong>{toCurrency(preview.bankBalanceInCents)}</strong></p>
                <p>Soma por contas: <strong>{toCurrency(preview.accountsInputTotalInCents)}</strong></p>
                <p>Discrepância: <strong>{toCurrency(preview.discrepancyInCents)}</strong></p>
                <p>
                  Absorção: <strong>{preview.absorptionOrder.length > 0 ? preview.absorptionOrder.join(' -> ') : 'principal -> taxa extra -> fundo reserva'}</strong>
                </p>
                {preview.absorbedBreakdown.length > 0 && (
                  <div className={styles.previewSection}>
                    <p className={styles.previewEmphasis}>Como foi absorvido</p>
                    <ul className={styles.previewList}>
                      {preview.absorbedBreakdown.map((item, idx) => (
                        <li key={`${item.accountName}-${idx}`}>
                          {item.accountName}: {toCurrency(item.absorbedInCents)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {preview.finalBalances.length > 0 && (
                  <div className={styles.previewSection}>
                    <p className={styles.previewEmphasis}>Saldos finais a persistir</p>
                    <ul className={styles.previewList}>
                      {preview.finalBalances.map((item, idx) => (
                        <li key={`${item.accountName}-final-${idx}`}>
                          {item.accountName}: {toCurrency(item.finalBalanceInCents)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <label className={styles.confirmLabel}>
                  <input
                    type="checkbox"
                    checked={confirmUnderstood}
                    onChange={(e) => setConfirmUnderstood(e.target.checked)}
                  />
                  Entiendo y confirmo el ajuste.
                </label>
              </div>
            )}
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
          {confirmTrace && <p className={styles.successText}>{confirmTrace}</p>}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.btnSecondary}>Cancelar</button>
            <button type="submit" disabled={isPreviewLoading || isConfirmLoading} className={styles.btnPrimary}>
              {isPreviewLoading ? 'Calculando...' : 'Gerar Preview'}
            </button>
            <button
              type="button"
              onClick={() => void handleConfirm()}
              disabled={!preview || !confirmUnderstood || isConfirmLoading || isPreviewLoading}
              className={styles.btnSuccess}
            >
              {isConfirmLoading ? 'Confirmando...' : 'Confirmar ajuste'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default SetInitialBalanceModal;