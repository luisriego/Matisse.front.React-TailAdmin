import { useCallback, useEffect, useState } from "react";
import styles from "./SetupWizard.module.scss";
import AddAccountModal from "../modal/AddAccountModal";
import ResidentUnitsBulkForm from "../resident-units/ResidentUnitsBulkForm";
import { fetchActiveResidentUnits } from "../../utils/fetchActiveResidentUnits";
import { createResidentUnitsBatch } from "../../utils/createResidentUnitsBatch";
import { prefetchCatalogTypes } from "../../utils/catalogCache";
import type { ParsedResidentUnitDraft } from "../../utils/parseBulkResidentUnitLines";
import type { SetupStatusPayload } from "../../types/setupApi";
import {
  missingSetupItems,
  SETUP_STEP_LABELS,
  type SetupBasicStep,
  type SetupCatalogs,
} from "../../utils/setupGate";

interface SetupWizardProps {
  initialStep: SetupBasicStep;
  catalogs: SetupCatalogs;
  bannerMessage?: string;
  refreshing?: boolean;
  onRefresh: () => Promise<SetupStatusPayload | null>;
}

function StepIndicator({ current }: { current: SetupBasicStep }) {
  return (
    <ol className={styles.steps}>
      {SETUP_STEP_LABELS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={label}
            className={`${styles.stepChip} ${
              active ? styles.stepChipActive : done ? styles.stepChipDone : ""
            }`}
          >
            {index + 1}. {label}
          </li>
        );
      })}
    </ol>
  );
}

function UnitsStep({
  existingUnits,
  onSuccess,
}: {
  existingUnits: SetupCatalogs["units"];
  onSuccess: (createdCount: number) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (drafts: ParsedResidentUnitDraft[]) => {
    setIsSubmitting(true);
    setError(null);
    setInfo(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token não encontrado.");

      const { created, skipped } = await createResidentUnitsBatch(token, drafts);

      if (skipped.length > 0) {
        setInfo(
          `${skipped.length} unidade(s) já existiam e foram ignoradas: ${skipped.join(", ")}.`,
        );
      }

      const actives = await fetchActiveResidentUnits(token);
      if (actives.length === 0) {
        if (created === 0 && skipped.length === drafts.length) {
          throw new Error(
            "As unidades já existem no servidor, mas GET /api/v1/resident-unit/actives devolveu lista vazia. Verifique frações ideiais (> 0) no servidor.",
          );
        }
        throw new Error(
          "Unidades gravadas, mas GET /api/v1/resident-unit/actives devolveu lista vazia. Verifique no servidor.",
        );
      }

      onSuccess(actives.length);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro ao criar as unidades.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (existingUnits.length > 0) {
    return (
      <div className={styles.shellNarrow}>
        <h2 className={styles.stepTitle}>
          Passo 1 — Unidades residenciais
        </h2>
        <div className={styles.successBanner}>
          {existingUnits.length} unidade(s) registada(s) no condomínio.
        </div>
        <div className={styles.tableShell}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.tableHeadRow}>
                <th className={styles.th}>Unidade</th>
                <th className={styles.th}>Fração ideal</th>
              </tr>
            </thead>
            <tbody>
              {existingUnits.map((u) => (
                <tr key={u.id} className={styles.tableRow}>
                  <td className={styles.td}>{u.unit}</td>
                  <td className={styles.tdMuted}>
                    {u.idealFraction.toLocaleString("pt-BR", {
                      minimumFractionDigits: 4,
                      maximumFractionDigits: 6,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={() => onSuccess(existingUnits.length)}
          className={styles.btnPrimaryFull}
        >
          Continuar para tipos de receita e despesa
        </button>
      </div>
    );
  }

  return (
    <div className={styles.shellNarrow}>
      <h2 className={styles.stepTitle}>
        Passo 1 — Unidades residenciais
      </h2>
      <p className={styles.stepSubtitle}>
        Registe cada unidade com fração ideal e e-mail do morador (convite por
        correio). A soma das frações deve ser 1,0000. Importação em texto:{" "}
        <span className={styles.monoXs}>
          Apto. 401 - 0,145678 - email@dominio.com
        </span>
      </p>

      {info && (
        <div className={styles.infoBanner}>
          {info}
        </div>
      )}

      <ResidentUnitsBulkForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitLabel="Registar todas as unidades"
        externalError={error}
      />
    </div>
  );
}

function TypesStep({
  catalogs,
  onRefresh,
  onContinue,
  refreshing,
}: {
  catalogs: SetupCatalogs;
  onRefresh: () => Promise<SetupStatusPayload | null>;
  onContinue: () => void;
  refreshing: boolean;
}) {
  const expenseOk = catalogs.expenseTypes.length > 0;
  const incomeOk = catalogs.incomeTypes.length > 0;
  const allOk = expenseOk && incomeOk;

  const handleAction = async () => {
    const token = localStorage.getItem("token");
    if (token) {
      await prefetchCatalogTypes(token);
    }
    await onRefresh();
  };

  useEffect(() => {
    if (allOk) {
      onContinue();
    }
  }, [allOk, onContinue]);

  return (
    <div className={styles.shell}>
      <h2 className={styles.stepTitle}>
        Passo 2 — Tipos de ingreso y gasto
      </h2>
      <p className={styles.stepSubtitle}>
        O servidor deve disponibilizar catálogos de tipos (seed/migrations Symfony).
        Sem tipos, não é possível registar movimentos no condomínio.
      </p>

      <ul className={styles.typeList}>
        <li
          className={`${styles.typeItem} ${expenseOk ? styles.typeItemOk : styles.typeItemPending}`}
        >
          <span>Tipos de gasto</span>
          <span className={styles.typeValue}>
            {expenseOk
              ? `${catalogs.expenseTypes.length} tipo(s)`
              : "Pendente"}
          </span>
        </li>
        <li
          className={`${styles.typeItem} ${incomeOk ? styles.typeItemOk : styles.typeItemPending}`}
        >
          <span>Tipos de ingreso</span>
          <span className={styles.typeValue}>
            {incomeOk
              ? `${catalogs.incomeTypes.length} tipo(s)`
              : "Pendente"}
          </span>
        </li>
      </ul>

      {!incomeOk && catalogs.incomeTypesHint && (
        <p className={styles.errorText}>
          {catalogs.incomeTypesHint}
        </p>
      )}

      {!allOk && (
        <p className={styles.hintText}>
          Se acabou de inicializar a base de dados, execute o seed do backend e
          clique em «Verificar novamente».
        </p>
      )}

      <button
        type="button"
        onClick={() => void handleAction()}
        disabled={refreshing}
        className={styles.btnPrimaryFull}
      >
        {refreshing
          ? "A verificar…"
          : allOk
            ? "Continuar para contas"
            : "Verificar novamente"}
      </button>
    </div>
  );
}

function AccountsStep({
  catalogs,
  onRefresh,
}: {
  catalogs: SetupCatalogs;
  onRefresh: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(catalogs.accounts.length === 0);

  return (
    <div className={styles.shell}>
      <h2 className={styles.stepTitle}>
        Passo 3 — Contas contábeis
      </h2>
      <p className={styles.stepSubtitle}>
        Cadastre pelo menos uma conta (caixa, banco, etc.) com saldo inicial.
      </p>

      {catalogs.accounts.length > 0 ? (
        <ul className={styles.accountList}>
          {catalogs.accounts.map((a) => (
            <li
              key={a.id}
              className={styles.accountItem}
            >
              {a.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.warningText}>
          Nenhuma conta registada ainda.
        </p>
      )}

      <div className={styles.actionStack}>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={styles.btnPrimaryFull}
        >
          {catalogs.accounts.length === 0
            ? "Registrar primeira conta"
            : "Adicionar outra conta"}
        </button>
        {catalogs.accounts.length > 0 && (
          <button
            type="button"
            onClick={() => void onRefresh()}
            className={styles.btnSecondaryFull}
          >
            Concluir configuração inicial
          </button>
        )}
      </div>

      <AddAccountModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onAccountAdded={() => {
          void onRefresh();
          setModalOpen(false);
        }}
        closeOnBackdropClick={false}
        closeOnEscape={false}
        showCloseButton={catalogs.accounts.length > 0}
      />
    </div>
  );
}

export default function SetupWizard({
  initialStep,
  catalogs,
  bannerMessage,
  refreshing = false,
  onRefresh,
}: SetupWizardProps) {
  const [step, setStep] = useState<SetupBasicStep>(initialStep);

  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  const handleRefresh = useCallback(async (): Promise<SetupStatusPayload | null> => {
    return await onRefresh();
  }, [onRefresh]);

  const handleTypesContinue = useCallback(() => {
    setStep(2);
  }, []);

  const handleUnitsSuccess = useCallback(
    (createdCount: number) => {
      if (createdCount > 0) {
        setStep((prev) => (prev < 1 ? 1 : prev));
      }
      void handleRefresh();
    },
    [handleRefresh],
  );

  const missing = missingSetupItems(catalogs);

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
    >
      {refreshing && (
        <div className={styles.progressTrack}>
          <div className={styles.progressBar} />
        </div>
      )}
      <header className={styles.header}>
        <h1
          id="setup-wizard-title"
          className={styles.title}
        >
          Configuração inicial do condomínio
        </h1>
        <p className={styles.subtitle}>
          Complete os passos obrigatórios. Não é possível usar a aplicação até
          registar unidades, tipos, contas e demais dados básicos.
        </p>
        {bannerMessage && (
          <p className={styles.brandText}>
            {bannerMessage}
          </p>
        )}
        {missing.length > 0 && (
          <p className={styles.missingText}>
            Pendente: {missing.join(", ")}
          </p>
        )}
      </header>

      <main className={styles.main}>
        <StepIndicator current={step} />

        {step === 0 && (
          <UnitsStep
            existingUnits={catalogs.units}
            onSuccess={handleUnitsSuccess}
          />
        )}
        {step === 1 && (
          <TypesStep
            catalogs={catalogs}
            onRefresh={handleRefresh}
            onContinue={handleTypesContinue}
            refreshing={refreshing}
          />
        )}
        {step === 2 && (
          <AccountsStep catalogs={catalogs} onRefresh={handleRefresh} />
        )}
      </main>
    </div>
  );
}
