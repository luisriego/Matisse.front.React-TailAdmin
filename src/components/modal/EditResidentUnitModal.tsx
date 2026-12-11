import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { ResidentUnit, Recipient } from '../../types/residentUnit';
import { TrashBinIcon } from '../../icons';
import { parseJsonResponseBody } from '../../utils/safeJsonResponse';
import { getBaselineReferenceYmFromStorage, parseYm } from '../../utils/gasBaselineReference';
import styles from './EditResidentUnitModal.module.scss';

/** Interpreta m³ em formato livre (ex.: "1234,567" ou "1.234,567"). */
function parsePtBrM3(raw: string): number | null | 'invalid' {
  const t = raw.trim();
  if (t === '') return null;
  const normalized = t.replace(/\./g, '').replace(',', '.');
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return 'invalid';
  return n;
}

interface EditResidentUnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  unit: ResidentUnit | null;
  onUnitUpdate: () => void;
}

const EditResidentUnitModal: React.FC<EditResidentUnitModalProps> = ({ isOpen, onClose, unit, onUnitUpdate }) => {
  const [idealFraction, setIdealFraction] = useState<number | string>('');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientEmail, setNewRecipientEmail] = useState('');
  /** Leitura de referência "inicial" no mês de referência escolhido em Boletos (ou mês atual até haver escolha). */
  const [initialGasM3, setInitialGasM3] = useState('');
  const [loadingGasReading, setLoadingGasReading] = useState(false);
  const [gasLoadError, setGasLoadError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (unit) {
      setIdealFraction(unit.idealFraction);
      setRecipients(unit.notificationRecipients || []);
    }
  }, [unit]);

  useEffect(() => {
    if (!isOpen || !unit) {
      setInitialGasM3('');
      setGasLoadError(null);
      setLoadingGasReading(false);
      return;
    }
    let cancelled = false;
    setLoadingGasReading(true);
    setGasLoadError(null);
    const ym = getBaselineReferenceYmFromStorage();
    const period = parseYm(ym);
    void (async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          if (!cancelled) setGasLoadError('Token de autenticação não encontrado.');
          return;
        }
        if (!period) {
          if (!cancelled) setGasLoadError('Período de referência do gás inválido.');
          return;
        }
        const { year: y, month: m } = period;
        const res = await fetch(
          `/api/v1/gas/resident-units/${unit.id}/reading/${y}/${m}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (cancelled) return;
        if (res.ok) {
          const data = (await res.json()) as { reading?: number };
          const r = Number(data.reading);
          setInitialGasM3(
            Number.isFinite(r)
              ? r.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
              : '',
          );
        } else if (res.status === 404) {
          setInitialGasM3('');
        } else {
          setGasLoadError('Não foi possível carregar a leitura de gás deste mês.');
          setInitialGasM3('');
        }
      } catch {
        if (!cancelled) setGasLoadError('Falha ao carregar a leitura de gás.');
      } finally {
        if (!cancelled) setLoadingGasReading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, unit?.id]);

  const handleAddRecipient = () => {
    if (newRecipientName && newRecipientEmail) {
      setRecipients([...recipients, { name: newRecipientName, email: newRecipientEmail }]);
      setNewRecipientName('');
      setNewRecipientEmail('');
    }
  };

  const handleRemoveRecipient = (index: number) => {
    setRecipients(recipients.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unit) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Token de autenticação não encontrado.");
      }

      const gasParsed = parsePtBrM3(initialGasM3);
      if (gasParsed === 'invalid') {
        throw new Error('Indique um contador inicial de gás válido (m³, ≥ 0) ou deixe em branco para não alterar.');
      }
      const gasToSave = gasParsed;

      const fractionNumber = Number(idealFraction);
      if (Number.isFinite(fractionNumber) && fractionNumber >= 0) {
        const fractionRes = await fetch(`/api/v1/resident-unit/${unit.id}/ideal-fraction`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ idealFraction: fractionNumber }),
        });

        if (!fractionRes.ok) {
          if (fractionRes.status === 404) {
            // Fallback for environments with legacy consolidated route
            const fallbackRes = await fetch(`/api/v1/resident-unit/update/${unit.id}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                idealFraction: fractionNumber,
                notificationRecipients: recipients,
              }),
            });
            if (!fallbackRes.ok) {
              const errorData = await fallbackRes.json().catch(() => ({ message: 'Falha ao atualizar a fração ideal.' }));
              throw new Error(errorData.message || 'Ocorreu um erro desconhecido.');
            }
          } else {
            const errorData = await fractionRes.json().catch(() => ({ message: 'Falha ao atualizar a fração ideal.' }));
            throw new Error(errorData.message || 'Ocorreu um erro ao atualizar a fração ideal.');
          }
        }
      }

      // Append new recipients if any
      const existingEmails = new Set((unit.notificationRecipients || []).map((r) => r.email.toLowerCase().trim()));
      for (const rec of recipients) {
        if (!existingEmails.has(rec.email.toLowerCase().trim())) {
          await fetch(`/api/v1/resident-unit/${unit.id}/recipients`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ name: rec.name, email: rec.email }),
          });
        }
      }

      if (gasToSave !== null) {
        const period = parseYm(getBaselineReferenceYmFromStorage());
        if (!period) {
          throw new Error(
            'Defina o mês de referência do contador em Boletos (modal de contadores iniciais) antes de gravar o gás aqui.',
          );
        }
        const { year: readingYear, month: readingMonth } = period;
        const gasRes = await fetch('/api/v1/gas/reading', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id: crypto.randomUUID(),
            residentUnitId: unit.id,
            year: readingYear,
            month: readingMonth,
            reading: gasToSave,
          }),
        });
        if (!gasRes.ok) {
          const errData = await parseJsonResponseBody<{ message?: string }>(gasRes);
          throw new Error(
            errData?.message ||
              'A unidade foi atualizada, mas falhou ao gravar o contador de gás. Tente de novo ou use Boletos para a leitura do período.',
          );
        }
      }

      onUnitUpdate();
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ocorreu um erro.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Editar Unidade: ${unit?.unit}`}>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div>
          <label htmlFor="idealFraction" className={styles.label}>
            Fração Ideal
          </label>
          <input
            type="number"
            id="idealFraction"
            value={idealFraction}
            onChange={(e) => setIdealFraction(e.target.value)}
            className={styles.inputBordered}
            required
            step="0.00000001"
          />
        </div>

        <div className={styles.recipientPanel}>
          <label htmlFor="initialGasM3" className={styles.label}>
            Contador inicial de gás (m³)
          </label>
          <p className={styles.hintMt}>
            Leitura do contador no mês de referência definido em Boletos. Até definir, usa-se o mês atual. Consumo mensal:
            página Boletos, «Consumo de gás por unidade».
          </p>
          {loadingGasReading && (
            <p className={styles.hintMt}>A carregar leitura…</p>
          )}
          <input
            type="text"
            id="initialGasM3"
            inputMode="decimal"
            value={initialGasM3}
            onChange={(e) => setInitialGasM3(e.target.value)}
            placeholder="Ex.: 1234,567"
            className={styles.inputBorderedDisabled}
            disabled={loadingGasReading || isSubmitting}
            aria-busy={loadingGasReading}
          />
          {gasLoadError && (
            <p className={styles.warnHint}>{gasLoadError}</p>
          )}
        </div>

        <div className={styles.recipientPanel}>
            <h4 className={styles.sectionHeading}>Destinatários</h4>
            
            <div className={styles.recipientList}>
              {recipients.map((recipient, index) => (
                <div key={index} className={styles.recipientRow}>
                  <div>
                    <p className={styles.recipientName}>{recipient.name}</p>
                    <p className={styles.hint}>{recipient.email}</p>
                  </div>
                  <button type="button" onClick={() => handleRemoveRecipient(index)} className={styles.removeBtn}>
                    <TrashBinIcon className={styles.iconSm} />
                  </button>
                </div>
              ))}
            </div>

            <div className={styles.fieldGridEnd}>
              <div className={styles.colSpan1}>
                <label htmlFor="newRecipientName" className={styles.labelXs}>Nome</label>
                <input type="text" id="newRecipientName" value={newRecipientName} onChange={(e) => setNewRecipientName(e.target.value)} className={styles.input} />
              </div>
              <div className={styles.colSpan1}>
                <label htmlFor="newRecipientEmail" className={styles.labelXs}>Email</label>
                <input type="email" id="newRecipientEmail" value={newRecipientEmail} onChange={(e) => setNewRecipientEmail(e.target.value)} className={styles.input} />
              </div>
              <div className={styles.colSpan1}>
                <button type="button" onClick={handleAddRecipient} className={styles.btnBrand}>Añadir</button>
              </div>
            </div>
        </div>

        {error && <p className={styles.errorTextBlock}>{error}</p>}

        <div className={styles.actions}>
          <button type="button" onClick={onClose} className={styles.btnCancel} disabled={isSubmitting}>
            Cancelar
          </button>
          <button type="submit" className={styles.btnBrandSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditResidentUnitModal;