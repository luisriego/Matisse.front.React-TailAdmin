import React, { useState, useEffect, useCallback } from 'react';
import { Modal } from '../ui/modal';
import { v4 as uuidv4 } from 'uuid';
import SuccessAlert from '../common/alerts/SuccessAlert';
import ErrorAlert from '../common/alerts/ErrorAlert';
import DatePicker from '../form/date-picker';
import { Hook } from 'flatpickr/dist/types/options';
import { extractApiErrorMessage } from '../../utils/extractApiErrorMessage';
import styles from './AddExpenseModal.module.scss';

interface ExpenseType {
  id: string;
  name: string;
}

interface Account {
  id: string;
  name: string;
}

interface ResidentUnit {
  id: string;
  unit: string;
}

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExpenseAdded: () => void;
  expenseTypes: ExpenseType[];
  residentUnits: ResidentUnit[];
  accounts: Account[];
  startAsRecurring?: boolean; 
}

const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  onExpenseAdded,
  expenseTypes,
  residentUnits,
  accounts,
  startAsRecurring = false, 
}) => {
  const [isRecurring, setIsRecurring] = useState(startAsRecurring);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState<Date | null>(new Date());
  const [expenseTypeId, setExpenseTypeId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [residentUnitId, setResidentUnitId] = useState('');
  const [dueDay, setDueDay] = useState<number | ''>( '');
  const [monthsOfYear, setMonthsOfYear] = useState<number[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasPredefinedAmount, setHasPredefinedAmount] = useState(false);

  const currentMonth = new Date().getMonth() + 1;

  const availableMonths = Array.from({ length: 12 }, (_, i) => i + 1).filter(month => month >= currentMonth);
  const allAvailableSelected = availableMonths.length > 0 && availableMonths.every(m => monthsOfYear.includes(m));

  const handleSelectAllMonths = () => {
    if (allAvailableSelected) {
      setMonthsOfYear(prev => prev.filter(m => !availableMonths.includes(m)));
    } else {
      setMonthsOfYear(prev => [...new Set([...prev, ...availableMonths])]);
    }
  };

  
  useEffect(() => {
    if (!isOpen) {
      setIsRecurring(startAsRecurring);
      setDescription('');
      setAmount('');
      setExpenseDate(new Date());
      setExpenseTypeId('');
      setAccountId('');
      setResidentUnitId('');
      setDueDay('');
      setMonthsOfYear([]);
      setIsActive(true);
      setLoading(false);
      setError(null);
      setSuccess(null);
      setHasPredefinedAmount(false);
    } else {
      
      setIsRecurring(startAsRecurring);
    }
  }, [isOpen, startAsRecurring]);

  const handleDateChange: Hook = useCallback((selectedDates) => {
    if (selectedDates.length > 0) {
      setExpenseDate(selectedDates[0]);
    } else {
      setExpenseDate(null);
    }
  }, []);

  const handleMonthChange = (month: number) => {
    setMonthsOfYear(prev =>
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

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

      let endpoint = '/api/v1/expenses/enter';
      let method = 'PUT';
      let payload: Record<string, unknown>;

      if (isRecurring) {
        endpoint = '/api/v1/recurring-expenses/create';
        method = 'PUT';
        const parsedAmount = parseFloat(amount);

        if (hasPredefinedAmount && (isNaN(parsedAmount) || parsedAmount <= 0)) {
            throw new Error("Debe ingresar un monto válido si 'Valor Predefinido?' está marcado.");
        }

        if (!dueDay || isNaN(Number(dueDay)) || Number(dueDay) < 1 || Number(dueDay) > 31) {
          throw new Error("Por favor, informe um dia de vencimento válido (entre 1 e 31).");
        }

        if (monthsOfYear.length === 0) {
          throw new Error("Por favor, selecione ao menos um mês de recorrência.");
        }

        payload = {
          id: uuidv4(),
          amount: hasPredefinedAmount && !isNaN(parsedAmount) ? Math.round(parsedAmount * 100) : 0,
          type: expenseTypeId,
          accountId,
          dueDay: Number(dueDay),
          monthsOfYear: monthsOfYear,
          description: description || null,
          hasPredefinedAmount: hasPredefinedAmount,
        };
      } else {
        if (!expenseDate) {
          throw new Error("Por favor, selecione a data da despesa.");
        }
        const pad = (n: number) => String(n).padStart(2, "0");
        const formattedDueDate = `${expenseDate.getFullYear()}-${pad(expenseDate.getMonth() + 1)}-${pad(expenseDate.getDate())}`;

        payload = {
          id: uuidv4(),
          description,
          amount: Math.round(parseFloat(amount) * 100),
          dueDate: formattedDueDate,
          type: expenseTypeId,
          accountId,
          isActive,
          residentUnitId: residentUnitId || null,
        };
      }

      const response = await fetch(endpoint, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorMsg = await extractApiErrorMessage(response, 'Falha ao criar a despesa.');
        throw new Error(errorMsg);
      }

      setSuccess('Despesa criada com sucesso!');
      onExpenseAdded();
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
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Nova Despesa" width="3xl">
        <div className={styles.toggleGroup}>
          <button
            type="button"
            onClick={() => setIsRecurring(false)}
            className={`${styles.toggleBtn} ${!isRecurring ? styles.toggleBtnActive : ""}`}
          >
            Gasto Único
          </button>
          <button
            type="button"
            onClick={() => setIsRecurring(true)}
            className={`${styles.toggleBtn} ${isRecurring ? styles.toggleBtnActive : ""}`}
          >
            Gasto Recorrente
          </button>
        </div>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={`custom-scrollbar ${styles.scrollArea}`}>
            <div className={styles.section}>
              <h5 className={styles.sectionTitle}>Detalhes da Despesa</h5>
              <div className={styles.fieldGrid}> 

                <div className={styles.colSpan2}> 
                  <label htmlFor="amount" className={styles.label}>Monto (R$)</label>
                  <div className={styles.inputRow}>
                    <input
                      type="number"
                      id="amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required={!isRecurring} 
                      step="0.01"
                      className={styles.field}
                      placeholder="150.50"
                    />
                  </div>
                </div>

                {isRecurring && (
                  <div className={styles.colSpan1Bottom}> 
                    <input
                      type="checkbox"
                      id="hasPredefinedAmount"
                      checked={hasPredefinedAmount}
                      onChange={(e) => setHasPredefinedAmount(e.target.checked)}
                      disabled={!amount || parseFloat(amount) === 0} 
                      className={styles.checkbox}
                    />
                    <label htmlFor="hasPredefinedAmount" className={styles.checkboxLabel}>Valor Predefinido?</label>
                  </div>
                )}

                {isRecurring ? (
                  <div className={styles.colSpan1}> 
                    <label htmlFor="dueDay" className={styles.label}>Dia Vto.</label>
                    <input type="number" id="dueDay" value={dueDay} onChange={(e) => setDueDay(e.target.value === '' ? '' : parseInt(e.target.value, 10))} required min="1" max="31" className={styles.field} />
                  </div>
                ) : (
                  <div className={styles.colSpan2}> 
                    <DatePicker
                      id="expense-date"
                      label="Data da Despesa"
                      onChange={handleDateChange}
                      defaultDate={expenseDate || new Date()}
                      placeholder="Selecione a data"
                    />
                  </div>
                )}

                <div className={styles.colSpan2}> 
                  <label htmlFor="expenseType" className={styles.label}>Tipo de Despesa</label>
                  <select id="expenseType" value={expenseTypeId} onChange={(e) => setExpenseTypeId(e.target.value)} required className={styles.field}>
                    <option value="">Selecione um tipo</option>
                    {expenseTypes.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                  </select>
                </div>

                <div className={styles.colSpan2}> 
                  <label htmlFor="account" className={styles.label}>Conta</label>
                  <select id="account" value={accountId} onChange={(e) => setAccountId(e.target.value)} required className={styles.field}>
                    <option value="">Selecione uma conta</option>
                    {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                  </select>
                </div>

                {!isRecurring && (
                    <div className={styles.colSpan4Tall}> 
                      <label htmlFor="residentUnit" className={styles.label}>Unidade Residencial (Opcional)</label>
                      <select id="residentUnit" value={residentUnitId} onChange={(e) => setResidentUnitId(e.target.value)} className={styles.field}>
                        <option value="">Nenhuma / Geral</option>
                        {residentUnits.map(unit => <option key={unit.id} value={unit.id}>{unit.unit}</option>)}
                      </select>
                    </div>
                )}

                {isRecurring && (
                  <div className={styles.colSpan4Tall}> 
                    <div className={styles.monthsHeader}>
                      <label className={styles.labelInline}>Meses de Recorrência</label>
                      <div className={styles.monthsRow}>
                        <input
                          type="checkbox"
                          id="selectAllMonths"
                          onChange={handleSelectAllMonths}
                          checked={allAvailableSelected}
                          className={styles.checkbox}
                        />
                        <label htmlFor="selectAllMonths" className={styles.checkboxLabelTertiary}>
                          Todos
                        </label>
                      </div>
                    </div>
                    <div className={styles.monthsGrid}>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                        <div key={month} className={styles.monthsRow}>
                          <input
                            type="checkbox"
                            id={`month-${month}`}
                            checked={monthsOfYear.includes(month)}
                            onChange={() => handleMonthChange(month)}
                            disabled={month < currentMonth}
                            className={styles.checkbox}
                          />
                          <label
                            htmlFor={`month-${month}`}
                            className={`${styles.monthLabel} ${month < currentMonth ? styles.monthLabelDisabled : ""}`}
                          >
                            {new Date(0, month - 1).toLocaleString('pt-BR', { month: 'short' }).toUpperCase()}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className={styles.colSpan4Tall}>
                  <label htmlFor="description" className={styles.label}>Descrição {isRecurring && '(Opcional)'}</label>
                  <input type="text" id="description" value={description} onChange={(e) => setDescription(e.target.value)} required={!isRecurring} className={styles.field} />
                </div>
              </div>
            </div>
          </div>
          {error && <ErrorAlert message={error} />}
          {success && <SuccessAlert message={success} />}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.btnSecondary}>Cancelar</button>
            <button type="submit" disabled={loading} className={styles.btnPrimary}>
              {loading ? 'Salvando...' : 'Salvar Despesa'}
            </button>
          </div>
        </form>
    </Modal>
  );
};

export default AddExpenseModal;