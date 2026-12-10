import React from "react";
import { Modal } from "../ui/modal";
import { formatCentsToPtBr } from "../../utils/slipPresentation";
import type {
  ExpectedCents,
  ExplainSummary,
  SyndicValidationResult,
} from "../../utils/slipExplain";
import styles from "./ExplainModal.module.scss";

/** Raw (pt-BR string) values of the direct-comparison inputs. */
export interface ExpectedInputsValues {
  total: string;
  base: string;
  syndic: string;
  syndicShared: string;
  syndicIndividual: string;
  syndicIndividualUnit: string;
  extra: string;
  reserve: string;
  gas: string;
}

export type ExpectedInputsField = keyof ExpectedInputsValues;

interface ExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** True while the generation analysis is being (re)fetched. */
  isLoadingExplain: boolean;
  /** Refetches the generation analysis from the backend. */
  onRefresh: () => void;
  isGenerating: boolean;
  /** Generates the slips with an accounting pre-check. */
  onGenerate: () => void;
  explainError: string | null;
  explainSummary: ExplainSummary | null;
  syndicValidation: SyndicValidationResult | null;
  /** Sum of the credit column recomputed on the client (null when unavailable). */
  explainDisplayedCreditTotal: number | null;
  /** Explicit backend difference (null when unavailable). */
  explainQuadraturaDifference: number | null;
  /** Syndic column value comparable with the objective input (undefined when unavailable). */
  explainSyndicComparableCents: number | undefined;
  expectedCents: ExpectedCents;
  aiInsights: string[];
  expectedInputs: ExpectedInputsValues;
  onExpectedChange: (field: ExpectedInputsField, value: string) => void;
}

/** Validation modal comparing the backend generation payload with expected values (no persistence). */
const ExplainModal: React.FC<ExplainModalProps> = ({
  isOpen,
  onClose,
  isLoadingExplain,
  onRefresh,
  isGenerating,
  onGenerate,
  explainError,
  explainSummary,
  syndicValidation,
  explainDisplayedCreditTotal,
  explainQuadraturaDifference,
  explainSyndicComparableCents,
  expectedCents,
  aiInsights,
  expectedInputs,
  onExpectedChange,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Validação de geração (sem persistir)"
      width="4xl"
    >
      <div className={styles.stackMd}>
        <p className={styles.mutedText}>
          Esta análise não grava boletos. Use para validar quadratura, identificar linhas não alocadas e comparar com
          o demonstrativo antes de gerar.
        </p>
        <div className={styles.toolbarWrap}>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className={styles.btnPrimary}
            disabled={isLoadingExplain}
          >
            {isLoadingExplain ? "Analisando..." : "Atualizar análise"}
          </button>
          <button
            type="button"
            onClick={() => void onGenerate()}
            className={styles.btnSuccess}
            disabled={isLoadingExplain || isGenerating || syndicValidation?.blocking === true}
          >
            {isGenerating ? "Gerando..." : "Gerar boletos agora"}
          </button>
          {explainSummary?.gasFromEventsCalendarMonth && (
            <span className={styles.mutedXs}>
              Gás carregado do calendário: {explainSummary.gasFromEventsCalendarMonth}
            </span>
          )}
        </div>
        {explainError && (
          <p className={styles.errorText}>{explainError}</p>
        )}
        {explainSummary && (
          <div className={styles.stackMd}>
            {explainSummary.missingFromBackend.length > 0 && (
              <div className={styles.missingPanel}>
                <p className={styles.emphasis}>Componentes não retornados pelo backend:</p>
                <p>{explainSummary.missingFromBackend.join(", ")}</p>
                <p className={styles.missingNote}>
                  Os valores marcados com * na tabela não vieram no payload de <code>explain</code> por unidade; quando dá para
                  calcular neste cliente (ex.: consumo × preço do gás ou taxas/fixos que você informou nos campos de geração), eles aparecem
                  preenchidos — o * indica apenas que{" "}
                  <strong className={styles.emphasis}>não são totais garantidos pela API.</strong>
                  Para fechar só com servidor, o backend deve devolver esses componentes por unidade e nos totais.
                </p>
              </div>
            )}
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead className={styles.tableHead}>
                  <tr>
                    <th className={styles.cellLeft}>Apto.</th>
                    <th className={styles.cellRight}>Fração ideal</th>
                    <th className={styles.cellRight}>Despesas previstas</th>
                    <th className={styles.cellRight}>Rateio Síndico</th>
                    <th className={styles.cellRight}>Taxa extra</th>
                    <th className={styles.cellRight}>Fundo reserva</th>
                    <th className={styles.cellRight}>Gás</th>
                    <th className={styles.cellRight}>Crédito</th>
                  </tr>
                </thead>
                <tbody>
                  {explainSummary.units.map((row) => (
                    (() => {
                      const displaySyndic =
                        syndicValidation?.enabled
                          ? (syndicValidation.expectedByUnit[row.id] ?? row.syndic)
                          : row.syndic;
                      const displayCredit =
                        syndicValidation?.enabled
                          ? row.base + displaySyndic + row.extra + row.reserve + row.gas
                          : row.total;
                      return (
                        <tr key={row.id} className={styles.rowDivider}>
                          <td className={styles.cellLeft}>{row.unitLabel}</td>
                          <td className={styles.cellRight}>
                            {typeof row.idealFraction === "number"
                              ? row.idealFraction.toLocaleString("pt-BR", { minimumFractionDigits: 6, maximumFractionDigits: 7 })
                              : "—"}
                          </td>
                          <td className={styles.cellRight}>{formatCentsToPtBr(row.base)}</td>
                          <td className={styles.cellRight}>
                            {formatCentsToPtBr(displaySyndic)}
                          </td>
                          <td className={styles.cellRight}>
                            {formatCentsToPtBr(row.extra)}
                            {row.extraIsLocal && <span className={styles.localFlag} title="Componente ausente no payload do backend">*</span>}
                          </td>
                          <td className={styles.cellRight}>
                            {formatCentsToPtBr(row.reserve)}
                            {row.reserveIsLocal && <span className={styles.localFlag} title="Componente ausente no payload do backend">*</span>}
                          </td>
                          <td className={styles.cellRight}>
                            {formatCentsToPtBr(row.gas)}
                            {row.gasIsLocal && <span className={styles.localFlag} title="Componente ausente no payload do backend">*</span>}
                          </td>
                          <td className={styles.cellStrong}>{formatCentsToPtBr(displayCredit)}</td>
                        </tr>
                      );
                    })()
                  ))}
                  <tr className={styles.rowTotal}>
                    <td className={styles.cellLeft}>Total</td>
                    <td className={styles.cellRight}>100,00%</td>
                    <td className={styles.cellRight}>{formatCentsToPtBr(explainSummary.componentMap.base)}</td>
                    <td className={styles.cellRight}>
                      {formatCentsToPtBr(
                        syndicValidation?.enabled
                          ? syndicValidation.expectedTotal
                          : explainSummary.componentMap.syndic,
                      )}
                    </td>
                    <td className={styles.cellRight}>{formatCentsToPtBr(explainSummary.componentMap.extra)}</td>
                    <td className={styles.cellRight}>{formatCentsToPtBr(explainSummary.componentMap.reserve)}</td>
                    <td className={styles.cellRight}>{formatCentsToPtBr(explainSummary.componentMap.gas)}</td>
                    <td className={styles.cellRight}>
                      {formatCentsToPtBr(
                        typeof explainDisplayedCreditTotal === "number"
                          ? explainDisplayedCreditTotal
                          : explainSummary.unitsTotalCents,
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.panel}>
                <p className={styles.statLabel}>Total backend</p>
                <p className={styles.statValue}>{formatCentsToPtBr(explainSummary.totalCents)}</p>
              </div>
              <div className={styles.panel}>
                <p className={styles.statLabel}>Soma por unidades</p>
                <p className={styles.statValue}>
                  {formatCentsToPtBr(
                    typeof explainDisplayedCreditTotal === "number"
                      ? explainDisplayedCreditTotal
                      : explainSummary.unitsTotalCents,
                  )}
                </p>
                {typeof explainDisplayedCreditTotal === "number" &&
                  Math.abs(explainDisplayedCreditTotal - explainSummary.unitsTotalCents) > 1 ? (
                    <p className={styles.statNote}>
                      A soma dos <code className={styles.statCode}>total</code> na resposta foi{" "}
                      {formatCentsToPtBr(explainSummary.unitsTotalCents)}; o número acima é o da coluna Crédito
                      (consistente com a regra síndico e componentes que recompôs no cliente).
                    </p>
                  ) : null}
              </div>
              <div className={styles.panel}>
                <p className={styles.statLabel}>Diferença de quadratura</p>
                <p className={styles.statValue}>
                  {formatCentsToPtBr(
                    typeof explainQuadraturaDifference === "number"
                      ? explainQuadraturaDifference
                      : explainSummary.explicitDifference,
                  )}
                </p>
              </div>
            </div>

            <div className={styles.panel}>
              <p className={styles.panelTitleMedium}>
                Comparação direta com o demonstrativo (objetivo x cálculo)
              </p>
              <div className={styles.compareInputs}>
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.total}
                  onChange={(e) => onExpectedChange("total", e.target.value)}
                  placeholder="Objetivo total (R$)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.base}
                  onChange={(e) => onExpectedChange("base", e.target.value)}
                  placeholder="Objetivo base/despesas (R$)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.syndic}
                  onChange={(e) => onExpectedChange("syndic", e.target.value)}
                  placeholder="Objetivo p/ comparar só coluna síndico (≠ as 600 de partes iguais)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.syndicShared}
                  onChange={(e) => onExpectedChange("syndicShared", e.target.value)}
                  placeholder="Total rateio síndico dividido igual (padrão 600,00)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.syndicIndividual}
                  onChange={(e) => onExpectedChange("syndicIndividual", e.target.value)}
                  placeholder="Ajuste individual síndico (R$)"
                  className={styles.input}
                />
                <input
                  type="text"
                  value={expectedInputs.syndicIndividualUnit}
                  onChange={(e) => onExpectedChange("syndicIndividualUnit", e.target.value)}
                  placeholder="Unidade do ajuste (ex.: Apto 401)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.extra}
                  onChange={(e) => onExpectedChange("extra", e.target.value)}
                  placeholder="Objetivo taxa extra (R$)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.reserve}
                  onChange={(e) => onExpectedChange("reserve", e.target.value)}
                  placeholder="Objetivo fundo reserva (R$)"
                  className={styles.input}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={expectedInputs.gas}
                  onChange={(e) => onExpectedChange("gas", e.target.value)}
                  placeholder="Objetivo gás (R$)"
                  className={styles.input}
                />
              </div>
              {syndicValidation && (
                <div
                  className={`${styles.validationNotice} ${
                    syndicValidation.blocking
                      ? styles.validationError
                      : syndicValidation.equalRuleDiffersFromBackend
                        ? styles.validationInfo
                        : styles.validationOk
                  }`}
                >
                  <p className={styles.emphasis}>{syndicValidation.message}</p>
                  {syndicValidation.enabled && (
                    <p>
                      Compartilhado por unidade: {formatCentsToPtBr(Math.round(syndicValidation.perUnit))} | Total esperado
                      coluna síndico: {formatCentsToPtBr(syndicValidation.expectedTotal)}
                    </p>
                  )}
                  {syndicValidation.blocking && syndicValidation.mismatches.length > 0 && (
                    <p>
                      Unidades fora da regra:{" "}
                      {syndicValidation.mismatches
                        .slice(0, 5)
                        .map((row) => row.unitLabel)
                        .join(", ")}
                    </p>
                  )}
                </div>
              )}
              <div className={styles.tableScrollSm}>
                <table className={styles.table}>
                  <thead className={styles.tableHead}>
                    <tr>
                      <th className={styles.cellLeft}>Componente</th>
                      <th className={styles.cellRight}>Objetivo</th>
                      <th className={styles.cellRight}>Calculado</th>
                      <th className={styles.cellRight}>Diferença</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: "Total", expected: expectedCents.total, actual: explainSummary.totalCents },
                      { label: "Despesas previstas", expected: expectedCents.base, actual: explainSummary.componentMap.base },
                      {
                        label: "Rateio Síndico",
                        expected: expectedCents.syndic,
                        actual:
                          typeof explainSyndicComparableCents === "number"
                            ? explainSyndicComparableCents
                            : explainSummary.componentMap.syndic,
                      },
                      { label: "Taxa extra", expected: expectedCents.extra, actual: explainSummary.componentMap.extra },
                      { label: "Fundo reserva", expected: expectedCents.reserve, actual: explainSummary.componentMap.reserve },
                      { label: "Gás", expected: expectedCents.gas, actual: explainSummary.componentMap.gas },
                    ].map((row) => {
                      const delta =
                        typeof row.expected === "number" && typeof row.actual === "number"
                          ? row.actual - row.expected
                          : null;
                      return (
                        <tr key={row.label} className={styles.rowDivider}>
                          <td className={styles.cell}>{row.label}</td>
                          <td className={styles.cellRight}>{formatCentsToPtBr(row.expected)}</td>
                          <td className={styles.cellRight}>{formatCentsToPtBr(row.actual)}</td>
                          <td className={styles.cellRight}>{formatCentsToPtBr(delta)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className={styles.insightsPanel}>
                {aiInsights.map((line) => (
                  <p key={line}>• {line}</p>
                ))}
              </div>
            </div>

            <div className={styles.panel}>
              <p className={styles.panelTitleMedium}>Ponto 4 explicado: avisos e não alocados</p>
              {(explainSummary.warnings.length > 0 || explainSummary.unallocatedLines.length > 0) ? (
                <>
                  {explainSummary.warnings.length > 0 && (
                    <div className={styles.mbSection}>
                      <p className={styles.warnHeading}>Warnings</p>
                      {explainSummary.warnings.map((warning) => (
                        <p key={warning} className={styles.warnItem}>• {warning}</p>
                      ))}
                    </div>
                  )}
                  {explainSummary.unallocatedLines.length > 0 && (
                    <div>
                      <p className={styles.errorHeading}>Linhas não alocadas</p>
                      {explainSummary.unallocatedLines.slice(0, 8).map((line, index) => (
                        <p key={index} className={styles.errorItem}>
                          • {JSON.stringify(line)}
                        </p>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className={styles.mutedText}>
                  Nenhum aviso e nenhuma linha não alocada. Isso significa que o backend conseguiu imputar tudo em unidades/componentes.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ExplainModal;