import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { parseGasReadingFromUi } from '../../utils/gasReadingParser';
import styles from './AddGasConsumptionModal.module.scss';

interface GasReading {
  residentUnitId: string;
  unit: string;
  previousReading: number | null;
  currentReading: string;
}

interface AddGasConsumptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  gasReading: GasReading | null;
  gasUnitPrice: string;
  onSave: (updatedReading: GasReading) => void;
}

const AddGasConsumptionModal: React.FC<AddGasConsumptionModalProps> = ({ isOpen, onClose, gasReading, gasUnitPrice, onSave }) => {
  const [currentReadingInput, setCurrentReadingInput] = useState<string>('');

  useEffect(() => {
    if (gasReading) {
      
      setCurrentReadingInput(gasReading.currentReading || '');
    }
  }, [gasReading]);

  const handleCurrentReadingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const safe = raw.replace(/[^0-9.,]/g, "");
    setCurrentReadingInput(safe);
  };

  const handleSave = () => {
    if (gasReading) {
      onSave({ ...gasReading, currentReading: currentReadingInput });
      onClose();
    }
  };

  if (!gasReading) return null;

  const parseReadingInput = (value: string): number => {
    const parsed = parseGasReadingFromUi(value);
    return typeof parsed === "number" ? parsed : 0;
  };

  const parsePtBrPrice = (value: string): number => {
    if (!value) return 0;
    
    const sanitized = value.replace(/\./g, '').replace(',', '.');
    return parseFloat(sanitized) || 0;
  };

  const previousReading = gasReading.previousReading;
  const currentReadingNum = parseReadingInput(currentReadingInput);
  const totalConsumption =
    previousReading !== null && currentReadingNum > previousReading
      ? currentReadingNum - previousReading
      : 0;

  const unitPrice = parsePtBrPrice(gasUnitPrice);
  const totalValue = totalConsumption * unitPrice;
  const missingPrev = previousReading === null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Consumo de Gás - Apto. ${gasReading.unit}`} width="xl">
      <div className={styles.body}>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Anterior:</span>
          <span className={styles.rowValue}>
            {missingPrev ? (
              <span className={styles.missingText}>Sem leitura no mês anterior</span>
            ) : (
              <>
                {previousReading.toLocaleString("pt-BR", {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}{" "}
                m³
              </>
            )}
          </span>
        </div>
        {missingPrev ? (
          <p className={styles.missingAlert}>
            É necessário ter leitura registada no mês anterior ao boleto. Sem isso, o consumo não é calculado.
          </p>
        ) : null}
        <div className={styles.row}>
          <label htmlFor="modal-current-reading" className={styles.rowLabel}>Atual:</label>
          <div className={styles.inputWrap}>
            <input
              id="modal-current-reading"
              type="text"
              inputMode="decimal"
              value={currentReadingInput}
              onChange={handleCurrentReadingChange}
              className={styles.readingInput}
              placeholder="0,000"
              autoFocus
            />
            <span className={styles.inputHint}>
              Use vírgula como decimal
            </span>
          </div>
        </div>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Total:</span>
          <span className={styles.rowValue}>{totalConsumption.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} m³</span>
        </div>
        <div className={`${styles.row} ${styles.totalRow}`}>
          <span className={styles.totalLabel}>Valor a Pagar:</span>
          {unitPrice > 0 ? (
            <span className={styles.valuePositive}>{totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
          ) : (
            <span className={styles.valueWarning}>Preço do gás não definido</span>
          )}
        </div>
      </div>
      <div className={styles.footer}>
        <button
          onClick={handleSave}
          disabled={
            missingPrev || !currentReadingNum || (previousReading !== null && currentReadingNum < previousReading)
          }
          className={styles.saveBtn}
        >
          Salvar Consumo
        </button>
      </div>
    </Modal>
  );
};

export default AddGasConsumptionModal;
