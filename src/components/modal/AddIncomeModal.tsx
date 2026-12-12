import React, { useState, useEffect, useCallback } from 'react';
import { Modal } from '../ui/modal';
import { v4 as uuidv4 } from 'uuid';
import SuccessAlert from '../common/alerts/SuccessAlert';
import ErrorAlert from '../common/alerts/ErrorAlert';
import DatePicker from '../form/date-picker';
import { Hook } from 'flatpickr/dist/types/options';
import { extractApiErrorMessage } from '../../utils/extractApiErrorMessage';
import styles from './AddIncomeModal.module.scss';

interface ResidentUnit {
  id: string;
  unit: string;
}

interface IncomeTypeOption {
  id: string;
  name: string;
  code?: string;
  description?: string;
}

interface Account {
  id: string;
  name: string;
}

interface AddIncomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIncomeAdded: () => void;
  residentUnits: ResidentUnit[];
  incomeTypes: IncomeTypeOption[];
  accounts: Account[];
}

const AddIncomeModal: React.FC<AddIncomeModalProps> = ({
  isOpen,
  onClose,
  onIncomeAdded,
  residentUnits,
  incomeTypes,
  accounts,
}) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(new Date());
  const [type, setType] = useState('');
  const [accountId, setAccountId] = useState('');
  const [residentUnitId, setResidentUnitId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setDescription('');
      setAmount('');
      setDueDate(new Date());
      setType('');
      setAccountId('');
      setResidentUnitId('');
      setLoading(false);
      setError(null);
      setSuccess(null);
    }
  }, [isOpen]);

  const handleDateChange: Hook = useCallback((selectedDates) => {
    if (selectedDates.length > 0) {
      setDueDate(selectedDates[0]);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Token de autenticação não encontrado.");
      }

      if (!residentUnitId || !amount || !type || !dueDate || !description || !accountId) {
        throw new Error("Por favor, preencha todos os campos obrigatórios (incluindo a conta bancária).");
      }

      const endpoint = '/api/v1/incomes/enter';
      const method = 'PUT';

      const pad = (n: number) => String(n).padStart(2, '0');
      const formattedDueDate = `${dueDate.getFullYear()}-${pad(dueDate.getMonth() + 1)}-${pad(dueDate.getDate())}`;

      const payload = {
        id: uuidv4(),
        residentUnitId,
        amount: Math.round(parseFloat(amount) * 100),
        type,
        accountId,
        dueDate: formattedDueDate,
        description,
      };

      const response = await fetch(endpoint, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorMsg = await extractApiErrorMessage(response, 'Falha ao criar o ingresso.');
        throw new Error(errorMsg);
      }

      setSuccess('Ingresso criado com sucesso!');
      onIncomeAdded();
      setTimeout(() => {
        onClose();
      }, 1000);

    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-3/4 max-w-[800px]">
      <div className={`no-scrollbar ${styles.modalBody}`}>
        <div className={styles.modalHeader}>
          <h4 className={styles.modalTitle}>Registrar Novo Ingresso</h4>
          <p className={styles.modalSubtitle}>Preencha os dados para adicionar um novo ingresso.</p>
        </div>
        
        <form className={styles.modalForm} onSubmit={handleSubmit}>
          <div className={`custom-scrollbar ${styles.scrollArea}`}>
            <div className={styles.sectionGap}>
              <h5 className={styles.sectionTitle}>Detalhes do Ingresso</h5>
              <div className={styles.fieldGrid}>

                <div className={styles.colSpan2}>
                  <label htmlFor="amount" className={styles.label}>Monto (R$)</label>
                  <input
                    type="number"
                    id="amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    step="0.01"
                    className={styles.field}
                    placeholder="500.00"
                  />
                </div>

                <div className={styles.colSpan2}>
                  <DatePicker
                    id="income-due-date"
                    label="Data de Vencimento"
                    onChange={handleDateChange}
                    defaultDate={dueDate || new Date()}
                    placeholder="Selecione a data"
                  />
                </div>

                <div className={styles.colSpan2}>
                  <label htmlFor="residentUnit" className={styles.label}>Unidade Residencial</label>
                  <select id="residentUnit" value={residentUnitId} onChange={(e) => setResidentUnitId(e.target.value)} required className={styles.field}>
                    <option value="">Selecione uma unidade</option>
                    {residentUnits.map(unit => <option key={unit.id} value={unit.id}>{unit.unit}</option>)}
                  </select>
                </div>

                <div className={styles.colSpan2}>
                  <label htmlFor="income-account" className={styles.label}>Conta Bancária</label>
                  <select
                    id="income-account"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    required
                    className={styles.field}
                  >
                    <option value="">Selecione uma conta</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.colSpan2}>
                  <label htmlFor="type" className={styles.label}>Tipo de Ingresso</label>
                  {incomeTypes.length > 0 ? (
                    <select
                      id="type"
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      required
                      className={styles.field}
                    >
                      <option value="">Selecione o tipo</option>
                      {incomeTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {t.code ? ` (${t.code})` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      id="type"
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      required
                      className={styles.field}
                      placeholder="UUID ou nome do tipo (API sem catálogo)"
                    />
                  )}
                </div>

                <div className={styles.colSpan4}>
                  <label htmlFor="description" className={styles.label}>Descrição</label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    rows={2}
                    className={styles.fieldTextarea}
                  />
                </div>
              </div>
            </div>
          </div>
          {error && <ErrorAlert message={error} />}
          {success && <SuccessAlert message={success} />}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.btnSecondary}>Cancelar</button>
            <button type="submit" disabled={loading} className={styles.btnPrimary}>
              {loading ? 'Salvando...' : 'Salvar Ingresso'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default AddIncomeModal;