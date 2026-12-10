import React from "react";
import ComponentCard from "../common/ComponentCard";
import styles from "./SlipSettings.module.scss";

interface SlipSettingsProps {
  targetMonthLabel: string;
  extraFee: string;
  setExtraFee: (value: string) => void;
  reserveFund: string;
  setReserveFund: (value: string) => void;
  gasUnitPrice: string;
  setGasUnitPrice: (value: string) => void;
  syndicTotal: string;
  setSyndicTotal: (value: string) => void;
  className?: string;
}

const SlipSettings: React.FC<SlipSettingsProps> = ({
  targetMonthLabel,
  extraFee,
  setExtraFee,
  reserveFund,
  setReserveFund,
  gasUnitPrice,
  setGasUnitPrice,
  syndicTotal,
  setSyndicTotal,
  className = "",
}) => {
  return (
    <ComponentCard title="Parâmetros do mês" className={className}>
      <div className={styles.stack}>
        <p className={styles.mutedXs}>
          Valores aplicados a <strong className={styles.hintStrong}>{targetMonthLabel}</strong>.
          Guardados automaticamente para este mês. Rateio síndico: sempre partes iguais.
        </p>
        <div>
          <label htmlFor="extra-fee" className={styles.label}>
            Taxa extra (por unidade)
          </label>
          <input
            type="text"
            id="extra-fee"
            value={extraFee}
            onChange={(e) => setExtraFee(e.target.value)}
            className={styles.input}
            placeholder="250,00"
          />
        </div>
        <div>
          <label htmlFor="reserve-fund" className={styles.label}>
            Fundo de reserva (por unidade)
          </label>
          <input
            type="text"
            id="reserve-fund"
            value={reserveFund}
            onChange={(e) => setReserveFund(e.target.value)}
            className={styles.input}
            placeholder="93,70"
          />
        </div>
        <div>
          <label htmlFor="syndic-total" className={styles.label}>
            Rateio síndico total (R$)
          </label>
          <input
            type="text"
            id="syndic-total"
            value={syndicTotal}
            onChange={(e) => setSyndicTotal(e.target.value)}
            className={styles.input}
            placeholder="600,00"
          />
        </div>
        <div>
          <label htmlFor="gas-unit-price" className={styles.label}>
            Preço do gás (R$ / m³)
          </label>
          <input
            type="text"
            id="gas-unit-price"
            value={gasUnitPrice}
            onChange={(e) => setGasUnitPrice(e.target.value)}
            className={styles.input}
            placeholder="26,00"
          />
        </div>
      </div>
    </ComponentCard>
  );
};

export default SlipSettings;
