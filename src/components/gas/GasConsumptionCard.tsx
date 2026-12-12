import React from 'react';
import ComponentCard from '../common/ComponentCard';
import { parseGasReadingFromUi } from '../../utils/gasReadingParser';
import styles from './GasConsumptionCard.module.scss';

interface ResidentUnit {
  id: string;
  unit: string;
}

interface GasReading {
  residentUnitId: string;
  unit: string;
  previousReading: number | null;
  currentReading: string;
}

interface GasConsumptionCardProps {
  residentUnits: ResidentUnit[];
  gasReadings: GasReading[];
  gasUnitPrice: string;
  onOpenGasModal: (reading: GasReading) => void;
  /** MM/AAAA do mês cuja leitura de fecho é usada como "Anterior" no cálculo. */
  previousPeriodLabel?: string;
  /** MM/AAAA do mês da leitura "Atual" (mês do boleto). */
  currentPeriodLabel?: string;
  className?: string;
}

const GasConsumptionCard: React.FC<GasConsumptionCardProps> = ({
  residentUnits,
  gasReadings,
  gasUnitPrice,
  onOpenGasModal,
  previousPeriodLabel = "",
  currentPeriodLabel = "",
  className = "",
}) => {

  const parseReadingInput = (value: string): number => {
    const parsed = parseGasReadingFromUi(value);
    return typeof parsed === 'number' ? parsed : 0;
  };

  const parsePtBrPrice = (value: string): number => {
    if (!value) return 0;
    const sanitized = value.replace(/\./g, '').replace(',', '.');
    return parseFloat(sanitized) || 0;
  };

  const unitPrice = parsePtBrPrice(gasUnitPrice);

  return (
    <ComponentCard title="Consumo de gás por unidade" className={className}>
      {residentUnits.length === 0 ? (
        <p className={styles.emptyText}>
          Não há unidades residenciais cadastradas.
        </p>
      ) : (
        <div className={styles.scrollWrap}>
          <div className={styles.minFull}>
            {(previousPeriodLabel || currentPeriodLabel) && (
              <p className={styles.formulaHint}>
                Consumo = leitura atual ({currentPeriodLabel || "—"}) − leitura anterior (
                {previousPeriodLabel || "—"}). Sem leitura anterior, o consumo não é calculado.
              </p>
            )}
            <div className={styles.headerRow}>
              <div className={styles.colUnit}>Unidade</div>
              <div className={styles.colReading}>
                <div>Anterior</div>
                {previousPeriodLabel ? (
                  <div className={styles.colPeriod}>
                    {previousPeriodLabel}
                  </div>
                ) : null}
              </div>
              <div className={styles.colReading}>
                <div>Atual</div>
                {currentPeriodLabel ? (
                  <div className={styles.colPeriod}>
                    {currentPeriodLabel}
                  </div>
                ) : null}
              </div>
              <div className={styles.colConsumption}>Consumo</div>
              <div className={styles.colValue}>Valor</div>
            </div>
            <ul className={styles.list}>
              {gasReadings.map((reading) => {
                const currentReadingNum = parseReadingInput(reading.currentReading);
                const prev = reading.previousReading;
                const totalConsumption =
                  prev !== null && currentReadingNum > prev ? currentReadingNum - prev : 0;
                const totalValue = totalConsumption * unitPrice;
                const missingPrev = prev === null;

                return (
                  <li
                    key={reading.residentUnitId}
                    onClick={() => onOpenGasModal(reading)}
                    className={styles.row}
                  >
                    <div className={styles.unitCell}>{`Apto. ${reading.unit}`}</div>
                    <div
                      className={`${styles.prevCell} ${missingPrev ? styles.prevMissing : styles.prevMuted}`}
                    >
                      {missingPrev
                        ? "Sem leitura"
                        : prev.toLocaleString("pt-BR", { minimumFractionDigits: 3 })}
                    </div>
                    <div className={styles.currentCell}>
                      {reading.currentReading.trim()
                        ? currentReadingNum.toLocaleString("pt-BR", { minimumFractionDigits: 3 })
                        : "—"}
                    </div>
                    <div className={styles.consumptionCell}>
                      {missingPrev ? "—" : `${totalConsumption.toLocaleString("pt-BR", { minimumFractionDigits: 3 })} m³`}
                    </div>
                    <div className={styles.valueCell}>
                      {missingPrev || unitPrice <= 0
                        ? "—"
                        : totalValue.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </ComponentCard>
  );
};

export default GasConsumptionCard;
