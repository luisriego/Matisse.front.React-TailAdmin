import React from 'react';
import { Hook } from 'flatpickr/dist/types/options';
import ComponentCard from '../common/ComponentCard';
import DatePicker from '../form/date-picker';
import ErrorAlert from '../common/alerts/ErrorAlert';
import SuccessAlert from '../common/alerts/SuccessAlert';
import styles from './GenerateSlipsCard.module.scss';

interface GenerateSlipsCardProps {
  targetMonth: Date | null;
  onMonthChange: Hook;
  onGenerate: () => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  className?: string;
  isGenerationDisabled?: boolean; 
}

const GenerateSlipsCard: React.FC<GenerateSlipsCardProps> = ({
  targetMonth,
  onMonthChange,
  onGenerate,
  loading,
  error,
  success,
  className = "",
  isGenerationDisabled = false, 
}) => {
  return (
    <ComponentCard title="Gerar boletos mensais" className={className}>
      <div className={styles.cardBody}>
        <div className={styles.flexGrow}>
          <DatePicker
            id="slip-generation-month"
            label="Mês e ano"
            onChange={onMonthChange}
            defaultDate={targetMonth || new Date()}
            mode="month"
            placeholder="Selecione o mês"
          />
        </div>
        <div>
          <div className={styles.alertsWrap}>
            {error && <ErrorAlert message={error} />}
            {success && <SuccessAlert message={success} />}
          </div>
          <button
            onClick={onGenerate}
            disabled={loading || !targetMonth || isGenerationDisabled} 
            className={styles.btnGenerate}
          >
            {loading ? (
              <>
                <svg className={styles.spinner} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className={styles.ringTrack} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className={styles.ringPath} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Gerando...</span>
              </>
            ) : (
              'Gerar Boletos'
            )}
          </button>
        </div>
      </div>
    </ComponentCard>
  );
};

export default GenerateSlipsCard;
