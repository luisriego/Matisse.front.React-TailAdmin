import React, { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import PageMeta from '../components/common/PageMeta';
import PageBreadcrumb from '../components/common/PageBreadCrumb';
import { Hook } from 'flatpickr/dist/types/options';
import { Modal } from "../components/ui/modal";
import AddGasConsumptionModal from "../components/modal/AddGasConsumptionModal";
import AddAccountModal from "../components/modal/AddAccountModal";
import ConfirmationModal from "../components/modal/ConfirmationModal";
import SlipSettings from "../components/slips/SlipSettings";
import GasConsumptionCard from "../components/gas/GasConsumptionCard";
import GenerateSlipsCard from "../components/slips/GenerateSlipsCard";
import MonthlyExpensesTable from "../components/expenses/MonthlyExpensesTable";
import FullScreenLoader from "../components/common/FullScreenLoader";
import styles from "./Slips.module.scss";
import { ExpenseType, ResidentUnit, Account, GasReading } from '../types';
import { parseJsonResponseBody } from '../utils/safeJsonResponse';
import {
  findLatestMonthWithExpenseActivity,
  getDefaultAccountingMonthDate,
} from "../utils/defaultAccountingMonth";
import {
  GAS_BASELINE_REFERENCE_YM_KEY,
  getBaselineReferenceYmFromStorage,
  parseYm,
  ymFromDateLocal,
} from "../utils/gasBaselineReference";
import { parseGasReadingFromUi } from "../utils/gasReadingParser";
import {
  getGasPeriodsForTargetMonth,
  formatGasReadingForUi,
} from "../utils/gasPeriods";
import { parsePtBrM3, fetchUnitsMissingBaselineGas } from "../utils/gasBaselineSetup";
import { resolveBaselineGasGate } from "../utils/gasBaselineGate";
import {
  parsePtBrCurrencyToCents,
  parseRequiredCurrencyToCents,
  formatReaisFromCents,
  formatCentsToPtBr,
  formatSlipAmount,
  formatIsoDate,
  collectUuidCandidates,
} from "../utils/slipPresentation";
import {
  type ExplainPayload,
  buildExpectedCents,
  buildExplainSummary,
  buildSyndicValidation,
  buildExplainSyndicComparableCents,
  buildDisplayedCreditTotal,
  computeQuadraturaDifference,
  buildAiInsights,
} from "../utils/slipExplain";
import { loadConventionForMonth } from "../utils/condominiumConvention";
import {
  loadMonthBillingParams,
  saveMonthBillingParams,
} from "../utils/billingPolicyService";
import {
  peekSlipsWizardReferenceYm,
  clearSlipsWizardReferenceYm,
} from "../utils/slipsWizardReference";
import { fetchActiveResidentUnits } from "../utils/fetchActiveResidentUnits";

type SlipRecord = {
  id: string;
  residentUnitId?: string | null;
  amount?: number | null;
  status?: string | null;
  dueDate?: string | null;
  createdAt?: string | null;
  paidAt?: string | null;
};

const Slips: React.FC = () => {
  const navigate = useNavigate();
  const [targetMonth, setTargetMonth] = useState<Date | null>(() => getDefaultAccountingMonthDate());
  const [catalogReady, setCatalogReady] = useState(false);
  /** Evita recargar gás duplicado quando o mount já carregou o mesmo mês. */
  const lastGasYmRef = useRef<string | null>(null);
  const [paramsLoadedYm, setParamsLoadedYm] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [expenseTypes, setExpenseTypes] = useState<ExpenseType[]>([]);
  const [residentUnits, setResidentUnits] = useState<ResidentUnit[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);

  const [gasReadings, setGasReadings] = useState<GasReading[]>([]);
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);
  const [selectedGasReading, setSelectedGasReading] = useState<GasReading | null>(null);
  const [isGasPriceModalOpen, setIsGasPriceModalOpen] = useState(false);
  const [gasPriceInput, setGasPriceInput] = useState("");
  const [gasPriceModalError, setGasPriceModalError] = useState<string | null>(null);
  const [savingGasPrice, setSavingGasPrice] = useState(false);

  const [isBaselineGasModalOpen, setIsBaselineGasModalOpen] = useState(false);
  const [unitsNeedingBaselineGas, setUnitsNeedingBaselineGas] = useState<ResidentUnit[]>([]);
  const [baselineGasInput, setBaselineGasInput] = useState<Record<string, string>>({});
  const [baselineGasError, setBaselineGasError] = useState<string | null>(null);
  const [savingBaselineGas, setSavingBaselineGas] = useState(false);
  const [baselinePeriodYm, setBaselinePeriodYm] = useState(() => getBaselineReferenceYmFromStorage());
  const [baselineMissingLoading, setBaselineMissingLoading] = useState(false);

  const [extraFee, setExtraFee] = useState("");
  const [reserveFund, setReserveFund] = useState("");
  const [gasUnitPrice, setGasUnitPrice] = useState("");
  const [syndicTotal, setSyndicTotal] = useState("600,00");

  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const [confirmationModalContent, setConfirmationModalContent] = useState({ title: '', message: '' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isClosingPeriod, setIsClosingPeriod] = useState(false);
  const [isPeriodClosed, setIsPeriodClosed] = useState(false);
  const [isExplainModalOpen, setIsExplainModalOpen] = useState(false);
  const [isLoadingExplain, setIsLoadingExplain] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [explainData, setExplainData] = useState<ExplainPayload | null>(null);
  const [slipsGenerated, setSlipsGenerated] = useState<SlipRecord[]>([]);
  const [isLoadingSlips, setIsLoadingSlips] = useState(false);
  const [slipsError, setSlipsError] = useState<string | null>(null);
  const [expectedTotalInput, setExpectedTotalInput] = useState("");
  const [expectedGasInput, setExpectedGasInput] = useState("");
  const [expectedSyndicInput, setExpectedSyndicInput] = useState("");
  const [expectedSyndicSharedInput, setExpectedSyndicSharedInput] = useState("600,00");
  const [expectedSyndicIndividualInput, setExpectedSyndicIndividualInput] = useState("");
  const [expectedSyndicIndividualUnit, setExpectedSyndicIndividualUnit] = useState("Apto 401");
  const [expectedExtraInput, setExpectedExtraInput] = useState("");
  const [expectedReserveInput, setExpectedReserveInput] = useState("");
  const [expectedBaseInput, setExpectedBaseInput] = useState("");

  useEffect(() => {
    if (!targetMonth) return;
    let cancelled = false;
    const ym = ymFromDateLocal(targetMonth);
    setParamsLoadedYm(null);
    setIsPeriodClosed(false);

    const cached = loadConventionForMonth(ym);
    setExtraFee(cached.extraFee);
    setReserveFund(cached.reserveFund);
    setSyndicTotal(cached.syndicFee);
    setExpectedSyndicSharedInput(cached.syndicFee.trim() || "600,00");
    if (cached.gasPricePerM3) {
      setGasUnitPrice(cached.gasPricePerM3);
    }

    void loadMonthBillingParams(ym).then((params) => {
      if (cancelled) return;
      setExtraFee(params.extraFee);
      setReserveFund(params.reserveFund);
      setSyndicTotal(params.syndicFee);
      setExpectedSyndicSharedInput(params.syndicFee.trim() || "600,00");
      if (params.gasPricePerM3) {
        setGasUnitPrice(params.gasPricePerM3);
      }
      setParamsLoadedYm(ym);
    });

    return () => {
      cancelled = true;
    };
  }, [targetMonth]);

  useEffect(() => {
    if (!targetMonth || !paramsLoadedYm) return;
    const ym = ymFromDateLocal(targetMonth);
    if (ym !== paramsLoadedYm) return;

    const timer = window.setTimeout(() => {
      void saveMonthBillingParams(ym, {
        extraFee,
        reserveFund,
        syndicFee: syndicTotal,
        syndicDistribution: "EQUAL",
        gasPricePerM3: gasUnitPrice,
      });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [
    targetMonth,
    paramsLoadedYm,
    extraFee,
    reserveFund,
    syndicTotal,
    gasUnitPrice,
  ]);

  const isGenerationDisabled =
    !extraFee ||
    !reserveFund ||
    !gasUnitPrice ||
    gasReadings.some(
      (reading) => !reading.currentReading.trim() || reading.previousReading === null,
    );

  const fetchAccountsOnly = useCallback(async (): Promise<Account[]> => {
    const token = localStorage.getItem("token");
    if (!token) return [];
    const response = await fetch("/api/v1/accounts", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const accountsData = await response.json();
    const list = accountsData.accounts || [];
    setAccounts(list);
    return list;
  }, []);

  
  const fetchSpecificReading = useCallback(
    async (unitId: string, year: number, month: number, token: string): Promise<number | null> => {
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const response = await fetch(`/api/v1/gas/resident-units/${unitId}/reading/${year}/${month}`, {
          headers,
        });
        if (response.ok) {
          const data = (await response.json()) as { reading?: unknown };
          const r = data.reading;
          if (typeof r === "number" && Number.isFinite(r)) return r;
          return null;
        }
        if (response.status === 404) return null;
        console.error(`Error fetching reading for unit ${unitId} in ${month}/${year}:`, response.statusText);
        return null;
      } catch (err) {
        console.error(`Exception fetching reading for unit ${unitId} in ${month}/${year}:`, err);
        return null;
      }
    },
    [],
  );

  const refreshGasReadingsForTargetMonth = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || !targetMonth || residentUnits.length === 0) return;
    const tm = targetMonth;
    const {
      previousReadingYear,
      previousReadingMonth,
      currentReadingYear,
      currentReadingMonth,
    } = getGasPeriodsForTargetMonth(tm);
    const readingsPromises = residentUnits.map(async (unit) => {
      const prevReading = await fetchSpecificReading(unit.id, previousReadingYear, previousReadingMonth, token);
      const currReading = await fetchSpecificReading(unit.id, currentReadingYear, currentReadingMonth, token);
      return { prevReading, currReading };
    });
    const allReadingsData = await Promise.all(readingsPromises);
    setGasReadings(
      residentUnits.map((unit, index) => ({
        residentUnitId: unit.id,
        unit: unit.unit,
        previousReading: allReadingsData[index].prevReading,
        currentReading: formatGasReadingForUi(allReadingsData[index].currReading),
      })),
    );
    lastGasYmRef.current = ymFromDateLocal(tm);
  }, [targetMonth, residentUnits, fetchSpecificReading]);

  /** Carga inicial única: não depende de `targetMonth` para evitar segundo full-screen loader ao sincronizar o mês. */
  useEffect(() => {
    let cancelled = false;
    const fetchInitialData = async () => {
      setLoading(true);
      setCatalogReady(false);
      setPageError(null);
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Token não encontrado.");
        const headers = { Authorization: `Bearer ${token}` };

        const fromApi = await findLatestMonthWithExpenseActivity(token);
        let resolved: Date;
        if (fromApi) {
          resolved = fromApi;
        } else {
          const wizardYm = peekSlipsWizardReferenceYm();
          if (wizardYm) {
            const [y, m] = wizardYm.split("-").map(Number);
            resolved = new Date(y, m - 1, 1);
            clearSlipsWizardReferenceYm();
          } else {
            resolved = getDefaultAccountingMonthDate();
          }
        }
        const monthToUse = resolved;
        if (!cancelled) {
          setTargetMonth((prev) => {
            if (
              prev &&
              prev.getFullYear() === resolved.getFullYear() &&
              prev.getMonth() === resolved.getMonth()
            ) {
              return prev;
            }
            return new Date(resolved.getFullYear(), resolved.getMonth(), 1);
          });
        }

        const [typesRes, accountsRes, gasPriceRes, unitsData] = await Promise.all([
          fetch('/api/v1/expense-types', { headers }),
          fetch('/api/v1/accounts', { headers }),
          fetch('/api/v1/gas/price', { headers }),
          fetchActiveResidentUnits(token),
        ]);

        if (cancelled) return;

        const residentsLoaded: ResidentUnit[] = unitsData;
        let accountsLoaded: Account[] = [];

        setResidentUnits(unitsData);

        if (unitsData.length > 0) {
          const {
            previousReadingYear,
            previousReadingMonth,
            currentReadingYear,
            currentReadingMonth,
          } = getGasPeriodsForTargetMonth(monthToUse);

          const readingsPromises = unitsData.map(async (unit) => {
            const prevReading = await fetchSpecificReading(unit.id, previousReadingYear, previousReadingMonth, token);
            const currReading = await fetchSpecificReading(unit.id, currentReadingYear, currentReadingMonth, token);
            return { prevReading, currReading };
          });
          const allReadingsData = await Promise.all(readingsPromises);

          if (cancelled) return;

          const initialGasReadings: GasReading[] = unitsData.map((unit, index) => ({
            residentUnitId: unit.id,
            unit: unit.unit,
            previousReading: allReadingsData[index].prevReading,
            currentReading: formatGasReadingForUi(allReadingsData[index].currReading),
          }));
          setGasReadings(initialGasReadings);
          lastGasYmRef.current = ymFromDateLocal(monthToUse);
        }

        if (typesRes.ok) {
          const expenseTypesData = await typesRes.json();
          setExpenseTypes(expenseTypesData);
        } else {
          console.error('Falha ao carregar tipos de despesa.');
        }

        if (accountsRes.ok) {
          const accountsData = await accountsRes.json();
          const accountsList = accountsData.accounts || [];
          accountsLoaded = accountsList;
          setAccounts(accountsList);
          if (accountsList.length === 0) {
            setPageError("Nenhuma conta contábil encontrada. Cadastre ao menos uma conta para usar Boletos.");
            setIsAddAccountModalOpen(true);
          }
        } else {
          console.error('Falha ao carregar contas.');
        }

        if (gasPriceRes.ok) {
          const monthParams = loadConventionForMonth(ymFromDateLocal(monthToUse));
          if (monthParams.gasPricePerM3) {
            setGasUnitPrice(monthParams.gasPricePerM3);
            setIsGasPriceModalOpen(false);
          } else {
            const gasPriceData = await gasPriceRes.json();
            const priceInReais = gasPriceData.price_per_m3_in_cents / 100;
            setGasUnitPrice(priceInReais.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
            setIsGasPriceModalOpen(false);
          }
        } else {
          const errorData = await parseJsonResponseBody<{ message?: string }>(gasPriceRes);
          const originalMessage = errorData?.message || 'Falha ao carregar o preço do gás.';
          const parts = originalMessage.split(':');
          const finalMessage = parts.length > 1 ? parts[parts.length - 1].trim() : originalMessage;
          setPageError(finalMessage);
          if (gasPriceRes.status === 404 || /não foi definido/i.test(finalMessage)) {
            setGasPriceInput("");
            setGasPriceModalError(null);
            setIsGasPriceModalOpen(true);
          }
        }

        if (
          !cancelled &&
          gasPriceRes.ok &&
          residentsLoaded.length > 0 &&
          accountsLoaded.length > 0
        ) {
          const baselineYm = getBaselineReferenceYmFromStorage();
          const gate = await resolveBaselineGasGate(residentsLoaded, token, baselineYm);
          if (!cancelled) setBaselinePeriodYm(gate.ym);
          if (!cancelled && gate.kind === "needsInput" && gate.missing.length > 0) {
            setUnitsNeedingBaselineGas(gate.missing);
            setBaselineGasInput((prev) => {
              const next = { ...prev };
              for (const u of gate.missing) {
                if (next[u.id] === undefined) next[u.id] = "";
              }
              return next;
            });
            setBaselineGasError(null);
            setIsBaselineGasModalOpen(true);
          }
        }

      } catch (err: unknown) {
        console.error("Erro ao carregar dados iniciais:", err);
        if (err instanceof Error) {
          const originalMessage = err.message;
          const parts = originalMessage.split(':');
          const finalMessage = parts.length > 1 ? parts[parts.length - 1].trim() : originalMessage;
          setPageError(finalMessage);
        } else {
          setPageError("Ocorreu um erro desconhecido ao carregar os dados.");
        }
      } finally {
        if (!cancelled) {
          setCatalogReady(true);
          setLoading(false);
        }
      }
    };
    fetchInitialData();
    return () => {
      cancelled = true;
    };
  }, [fetchSpecificReading]);

  /** Ao mudar o mês no picker: atualiza leituras de gás sem overlay de ecrã inteiro. */
  useEffect(() => {
    if (!targetMonth || !catalogReady) return;
    const ym = ymFromDateLocal(targetMonth);
    if (lastGasYmRef.current === ym) return;
    if (residentUnits.length === 0) return;

    let cancelled = false;
    void (async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      const {
        previousReadingYear,
        previousReadingMonth,
        currentReadingYear,
        currentReadingMonth,
      } = getGasPeriodsForTargetMonth(targetMonth);

      const readingsPromises = residentUnits.map(async (unit) => {
        const prevReading = await fetchSpecificReading(unit.id, previousReadingYear, previousReadingMonth, token);
        const currReading = await fetchSpecificReading(unit.id, currentReadingYear, currentReadingMonth, token);
        return { prevReading, currReading };
      });
      const allReadingsData = await Promise.all(readingsPromises);
      if (cancelled) return;
      setGasReadings(
        residentUnits.map((unit, index) => ({
          residentUnitId: unit.id,
          unit: unit.unit,
          previousReading: allReadingsData[index].prevReading,
          currentReading: formatGasReadingForUi(allReadingsData[index].currReading),
        })),
      );
      lastGasYmRef.current = ym;
    })();

    return () => {
      cancelled = true;
    };
  }, [targetMonth, catalogReady, residentUnits, fetchSpecificReading]);

  useEffect(() => {
    if (!catalogReady || residentUnits.length === 0 || !paramsLoadedYm) return;
    setExpectedSyndicSharedInput(syndicTotal.trim() || "600,00");

    const n = residentUnits.length;
    const extraPer = parsePtBrCurrencyToCents(extraFee);
    const resPer = parsePtBrCurrencyToCents(reserveFund);
    if (typeof extraPer === "number" && n > 0) {
      setExpectedExtraInput(formatReaisFromCents(extraPer * n));
    }
    if (typeof resPer === "number" && n > 0) {
      setExpectedReserveInput(formatReaisFromCents(resPer * n));
    }
  }, [catalogReady, residentUnits, extraFee, reserveFund, syndicTotal, paramsLoadedYm]);

  
  const handleMonthChange: Hook = useCallback((selectedDates) => {
    if (selectedDates.length > 0) setTargetMonth(selectedDates[0]);
  }, []);

  const handleGenerateSlips = async () => {
    setError(null);
    setSuccess(null);
    if (!targetMonth) {
      setError("Por favor, selecione um mês e ano para gerar os boletos.");
      return;
    }
    setIsExplainModalOpen(true);
    await fetchGenerationExplain();
  };

  const fetchGenerationExplain = useCallback(async () => {
    if (!targetMonth) {
      setExplainError("Selecione um mês para executar a análise.");
      return;
    }
    setIsLoadingExplain(true);
    setExplainError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado.");
      const year = targetMonth.getFullYear();
      const month = targetMonth.getMonth() + 1;
      const formattedMonth = `${year}-${String(month).padStart(2, "0")}`;
      const extraFeeCents = parsePtBrCurrencyToCents(extraFee);
      const reserveFundCents = parsePtBrCurrencyToCents(reserveFund);
      const query = new URLSearchParams({ targetMonth: formattedMonth });
      if (typeof extraFeeCents === "number") {
        // Compatibilidade: alguns backends esperam nomes antigos, outros o contrato "perUnit".
        query.set("extraFee", String(extraFeeCents));
        query.set("extraFeePerUnitCents", String(extraFeeCents));
      }
      if (typeof reserveFundCents === "number") {
        query.set("reserveFund", String(reserveFundCents));
        query.set("reserveFundPerUnitCents", String(reserveFundCents));
      }

      const response = await fetch(`/api/v1/slips/generation/explain?${query.toString()}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const errData = await parseJsonResponseBody<{ message?: string }>(response);
        throw new Error(errData?.message || "Falha ao consultar análise sem persistência.");
      }
      const data = (await response.json()) as ExplainPayload;
      console.group("[Slips] explain response (DEBUG — remover depois)");
      console.log("Full payload:", JSON.stringify(data, null, 2));
      if (Array.isArray(data.units) && data.units.length > 0) {
        console.log("units[0] keys:", Object.keys(data.units[0] as object));
        console.log("units[0] sample:", JSON.stringify(data.units[0], null, 2));
      }
      if (data.components) console.log("components keys:", Object.keys(data.components));
      if (data.totals) console.log("totals keys:", Object.keys(data.totals));
      console.groupEnd();
      setExplainData(data);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : "Falha desconhecida ao consultar análise.");
      setExplainData(null);
    } finally {
      setIsLoadingExplain(false);
    }
  }, [targetMonth, extraFee, reserveFund]);

  const handleOpenExplainModal = () => {
    setIsExplainModalOpen(true);
    void fetchGenerationExplain();
  };

  const fetchSlipDetailsByIds = useCallback(async (ids: string[]) => {
    const token = localStorage.getItem("token");
    if (!token || ids.length === 0) {
      setSlipsGenerated([]);
      return;
    }
    setIsLoadingSlips(true);
    setSlipsError(null);
    try {
      const rows = await Promise.all(
        ids.map(async (id) => {
          const res = await fetch(`/api/v1/slips/${id}`, { headers: { Authorization: `Bearer ${token}` } });
          if (!res.ok) return { id } as SlipRecord;
          const data = (await res.json()) as Record<string, unknown>;
          const raw = (data.slip && typeof data.slip === "object" ? data.slip : data) as Record<string, unknown>;
          return {
            id: String(raw.id ?? id),
            residentUnitId: (raw.residentUnitId as string) ?? null,
            amount: typeof raw.amount === "number" ? raw.amount : null,
            status: (raw.status as string) ?? null,
            dueDate: (raw.dueDate as string) ?? null,
            createdAt: (raw.createdAt as string) ?? null,
            paidAt: (raw.paidAt as string) ?? null,
          } as SlipRecord;
        }),
      );
      setSlipsGenerated(rows);
    } catch (err) {
      setSlipsError(err instanceof Error ? err.message : "Falha ao carregar boletos gerados.");
      setSlipsGenerated(ids.map((id) => ({ id })));
    } finally {
      setIsLoadingSlips(false);
    }
  }, []);

  const expectedCents = useMemo(
    () =>
      buildExpectedCents({
        total: expectedTotalInput,
        gas: expectedGasInput,
        syndic: expectedSyndicInput,
        syndicShared: expectedSyndicSharedInput,
        syndicIndividual: expectedSyndicIndividualInput,
        extra: expectedExtraInput,
        reserve: expectedReserveInput,
        base: expectedBaseInput,
      }),
    [
      expectedTotalInput,
      expectedGasInput,
      expectedSyndicInput,
      expectedSyndicSharedInput,
      expectedSyndicIndividualInput,
      expectedExtraInput,
      expectedReserveInput,
      expectedBaseInput,
    ],
  );

  const explainSummary = useMemo(
    () => buildExplainSummary(explainData, gasUnitPrice, gasReadings),
    [explainData, gasUnitPrice, gasReadings],
  );

  const syndicValidation = useMemo(
    () =>
      buildSyndicValidation(
        explainSummary,
        expectedCents.syndicShared,
        expectedCents.syndicIndividual,
        expectedSyndicIndividualUnit,
      ),
    [
      explainSummary,
      expectedCents.syndicShared,
      expectedCents.syndicIndividual,
      expectedSyndicIndividualUnit,
    ],
  );

  /**
   * Total da coluna «Rateio síndico» exibível no comparador: com partes iguais coincide com o total definido em `syndicValidation.expectedTotal`.
   * Não usar o agregado `components` quando a API só traz frações (senão aparece tipo R$555 em vez das R$600 aplicadas nas linhas).
   */
  const explainSyndicComparableCents = useMemo(
    () => buildExplainSyndicComparableCents(syndicValidation),
    [syndicValidation],
  );

  /** Soma da coluna «Crédito» tal como aparece na tabela (≠ soma dos `total` brutos da API quando recompomos síndico/gás no cliente). */
  const explainDisplayedCreditTotal = useMemo(
    () => buildDisplayedCreditTotal(explainSummary, syndicValidation),
    [explainSummary, syndicValidation],
  );

  const explainQuadraturaDifference = useMemo(
    () => computeQuadraturaDifference(explainSummary, explainDisplayedCreditTotal),
    [explainSummary, explainDisplayedCreditTotal],
  );

  const aiInsights = useMemo(
    () =>
      buildAiInsights(
        expectedCents,
        explainSummary,
        explainQuadraturaDifference,
        explainSyndicComparableCents,
      ),
    [expectedCents, explainSummary, explainQuadraturaDifference, explainSyndicComparableCents],
  );

  const persistedSlipIdsForTargetMonth = useMemo(() => {
    if (!targetMonth) return [];
    const key = `slips.generated.ids.${ymFromDateLocal(targetMonth)}`;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch {
      return [];
    }
  }, [targetMonth]);

  useEffect(() => {
    if (persistedSlipIdsForTargetMonth.length > 0) {
      void fetchSlipDetailsByIds(persistedSlipIdsForTargetMonth);
    } else {
      setSlipsGenerated([]);
    }
  }, [persistedSlipIdsForTargetMonth, fetchSlipDetailsByIds]);

  const generateWithAccountingCheck = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado.");

      const checkTotalResponse = await fetch("/api/v1/slips/check-total", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: 400000 }),
      });

      if (checkTotalResponse.ok) {
        const checkTotalData = await checkTotalResponse.json();
        if (checkTotalData.status === "alert_generated") {
          setConfirmationModalContent({
            title: "Alerta de Contabilidade",
            message: checkTotalData.message,
          });
          setLoading(false);
          setIsConfirmationModalOpen(true);
          return;
        }
      }
      await proceedWithGeneration();
    } catch (err) {
      if (err instanceof Error) setError(err.message);
      else setError("Ocorreu um erro desconhecido.");
      setLoading(false);
    }
  };

  const proceedWithGeneration = async (force = false) => {
    setIsGenerating(true);
    setError(null);
    setSuccess(null);

    if (!targetMonth) {
      setError("Mês alvo não selecionado.");
      setIsGenerating(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado.");

      const year = targetMonth.getFullYear();
      const month = targetMonth.getMonth() + 1;
      const formattedMonth = `${year}-${month.toString().padStart(2, '0')}`;

      const extraFeeCents = parseRequiredCurrencyToCents(extraFee, "Taxa Extra");
      const reserveFundCents = parseRequiredCurrencyToCents(reserveFund, "Fundo de Reserva");

      const response = await fetch('/api/v1/slips/generation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetMonth: formattedMonth,
          force,
          extraFee: extraFeeCents,
          reserveFund: reserveFundCents,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Falha ao gerar os boletos.');
      }

      const generationPayload = await response.json().catch(() => null);
      const idSet = new Set<string>();
      collectUuidCandidates(generationPayload, idSet);
      const generatedIds = [...idSet];
      if (generatedIds.length === 0 || !targetMonth) {
        throw new Error(
          "A geração não retornou IDs de boletos. Operação bloqueada para evitar sucesso sem rastreabilidade.",
        );
      }
      localStorage.setItem(`slips.generated.ids.${ymFromDateLocal(targetMonth)}`, JSON.stringify(generatedIds));
      await fetchSlipDetailsByIds(generatedIds);

      setSuccess(`Boletos para ${formattedMonth} gerados com sucesso!`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocorreu um erro desconhecido ao gerar os boletos.');
      }
    } finally {
      setIsGenerating(false);
      setIsConfirmationModalOpen(false);
      setLoading(false);
    }
  };

  const handleClosePeriod = async () => {
    if (!targetMonth) return;
    const year = targetMonth.getFullYear();
    const month = targetMonth.getMonth() + 1;
    const formattedMonth = `${year}-${month.toString().padStart(2, '0')}`;

    setIsClosingPeriod(true);
    setPageError(null);
    setSuccess(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado.");

      const response = await fetch(`/api/v1/periods/${formattedMonth}/close`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setIsPeriodClosed(true);
        setSuccess(`Período contábil ${formattedMonth} fechado com sucesso!`);
        return;
      }

      if (response.status === 409) {
        setIsPeriodClosed(true);
        setPageError(`O período ${formattedMonth} já se encontra fechado.`);
        return;
      }

      if (response.status === 422) {
        setPageError(`Não é possível fechar o período ${formattedMonth}: nenhum boleto associado a este período.`);
        return;
      }

      const errData = await response.json().catch(() => null);
      throw new Error(errData?.message || `Erro ao fechar período contábil (${response.status})`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setPageError(err.message);
      } else {
        setPageError("Ocorreu um erro desconhecido ao fechar o período.");
      }
    } finally {
      setIsClosingPeriod(false);
    }
  };

  const handleOpenGasModal = (reading: GasReading) => {
    
    setSelectedGasReading(reading);
    setIsGasModalOpen(true);
  };

  const handleCloseGasModal = () => {
    setIsGasModalOpen(false);
    setSelectedGasReading(null);
  };

  const handleSaveGasConsumption = async (updatedReading: GasReading) => {
    setPageError(null);
    setSuccess(null);

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado.");
      if (!targetMonth) throw new Error("Mês alvo não selecionado.");

      const readingDate = new Date(targetMonth);
      const readingYear = readingDate.getFullYear();
      const readingMonth = readingDate.getMonth() + 1; 

      const readingParsed = parseGasReadingFromUi(updatedReading.currentReading);
      if (readingParsed === "invalid" || readingParsed === null || readingParsed <= 0) {
        throw new Error("A leitura atual deve usar formato brasileiro (vírgula decimal) e ser maior que 0.");
      }
      const readingValue = readingParsed;

      const body = {
        id: crypto.randomUUID(),
        residentUnitId: updatedReading.residentUnitId,
        year: readingYear,
        month: readingMonth,
        reading: readingValue,
      };

      const response = await fetch('/api/v1/gas/reading', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Falha ao salvar a leitura de gás.');
      }

      
      const unitsData = residentUnits; 

      const {
        previousReadingYear,
        previousReadingMonth,
        currentReadingYear,
        currentReadingMonth,
      } = getGasPeriodsForTargetMonth(targetMonth);

      const readingsPromises = unitsData.map(async unit => {
        const prevReading = await fetchSpecificReading(unit.id, previousReadingYear, previousReadingMonth, token);
        const currReading = await fetchSpecificReading(unit.id, currentReadingYear, currentReadingMonth, token);
        return { prevReading, currReading };
      });
      const allReadingsData = await Promise.all(readingsPromises);

      setGasReadings(unitsData.map((unit, index) => ({
        residentUnitId: unit.id,
        unit: unit.unit,
        previousReading: allReadingsData[index].prevReading,
        currentReading: formatGasReadingForUi(allReadingsData[index].currReading),
      })));

      setSuccess('Consumo de gás salvo com sucesso!');
      setTimeout(() => setSuccess(null), 3000);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.';
      console.error("Erro ao salvar consumo de gás:", message);
      setPageError(message);
    }
  };

  const handleSaveGasPrice = async () => {
    setGasPriceModalError(null);
    const token = localStorage.getItem("token");
    if (!token) {
      setGasPriceModalError("Token de autenticação não encontrado.");
      return;
    }
    const normalized = gasPriceInput.trim().replace(/\./g, "").replace(",", ".");
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setGasPriceModalError("Informe um valor válido para o preço do m³ (ex.: 26,40).");
      return;
    }
    const cents = Math.round(parsed * 100);
    setSavingGasPrice(true);
    try {
      const res = await fetch("/api/v1/gas/price/direct", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pricePerM3InCents: cents,
          price_per_m3_in_cents: cents,
        }),
      });
      if (!res.ok) {
        const errData = await parseJsonResponseBody<{ message?: string }>(res);
        throw new Error(errData?.message || "Falha ao guardar o preço do gás.");
      }
      setGasUnitPrice(
        (cents / 100).toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
      );
      setPageError(null);
      setIsGasPriceModalOpen(false);
      setSuccess("Preço do gás definido com sucesso!");
      setTimeout(() => setSuccess(null), 2500);

      const accCheck = await fetch("/api/v1/accounts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!accCheck.ok) return;
      const accPayload = await accCheck.json();
      const accRows = accPayload.accounts || [];
      if (accRows.length === 0) return;

      const unitsActRes = await fetch("/api/v1/resident-unit/actives", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (unitsActRes.ok) {
        const unitsList: ResidentUnit[] = await unitsActRes.json();
        const baselineYm = getBaselineReferenceYmFromStorage();
        const gate = await resolveBaselineGasGate(unitsList, token, baselineYm);
        setBaselinePeriodYm(gate.ym);
        if (gate.kind === "needsInput" && gate.missing.length > 0) {
          setUnitsNeedingBaselineGas(gate.missing);
          setBaselineGasInput((prev) => {
            const next = { ...prev };
            for (const u of gate.missing) {
              if (next[u.id] === undefined) next[u.id] = "";
            }
            return next;
          });
          setBaselineGasError(null);
          setIsBaselineGasModalOpen(true);
        }
      }
    } catch (err) {
      setGasPriceModalError(err instanceof Error ? err.message : "Falha ao guardar o preço do gás.");
    } finally {
      setSavingGasPrice(false);
    }
  };

  const handleDismissBaselineGasModal = () => {
    setIsBaselineGasModalOpen(false);
    setUnitsNeedingBaselineGas([]);
    setBaselineGasInput({});
    setBaselineGasError(null);
    setBaselineMissingLoading(false);
  };

  const handleBaselinePeriodYmChange = useCallback(
    (ym: string) => {
      setBaselinePeriodYm(ym);
      localStorage.setItem(GAS_BASELINE_REFERENCE_YM_KEY, ym);
      const parsed = parseYm(ym);
      const token = localStorage.getItem("token");
      if (!parsed || !token || residentUnits.length === 0) {
        setUnitsNeedingBaselineGas([]);
        return;
      }
      setBaselineMissingLoading(true);
      setBaselineGasError(null);
      void (async () => {
        try {
          const missing = await fetchUnitsMissingBaselineGas(residentUnits, token, parsed.year, parsed.month);
          setUnitsNeedingBaselineGas(missing);
          setBaselineGasInput((prev) => {
            const next = { ...prev };
            for (const u of missing) {
              if (next[u.id] === undefined) next[u.id] = "";
            }
            return next;
          });
        } catch {
          setBaselineGasError("Não foi possível verificar as leituras em falta para esse mês.");
        } finally {
          setBaselineMissingLoading(false);
        }
      })();
    },
    [residentUnits],
  );

  const handleSaveBaselineGasReadings = async () => {
    setBaselineGasError(null);
    const token = localStorage.getItem("token");
    if (!token) {
      setBaselineGasError("Token de autenticação não encontrado.");
      return;
    }
    const period = parseYm(baselinePeriodYm);
    if (!period) {
      setBaselineGasError("Selecione um mês de referência válido.");
      return;
    }
    const readingYear = period.year;
    const readingMonth = period.month;
    for (const u of unitsNeedingBaselineGas) {
      const p = parsePtBrM3(baselineGasInput[u.id] ?? "");
      if (p === "invalid" || p === null) {
        setBaselineGasError(`Indique um contador inicial válido (m³, ≥ 0) para "${u.unit}".`);
        return;
      }
    }
    setSavingBaselineGas(true);
    try {
      for (const u of unitsNeedingBaselineGas) {
        const reading = parsePtBrM3(baselineGasInput[u.id] ?? "") as number;
        const response = await fetch("/api/v1/gas/reading", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            id: crypto.randomUUID(),
            residentUnitId: u.id,
            year: readingYear,
            month: readingMonth,
            reading,
          }),
        });
        if (!response.ok) {
          const errData = await parseJsonResponseBody<{ message?: string }>(response);
          throw new Error(errData?.message || `Falha ao gravar contador de gás para ${u.unit}.`);
        }
      }
      localStorage.setItem(GAS_BASELINE_REFERENCE_YM_KEY, baselinePeriodYm);
      handleDismissBaselineGasModal();
      setSuccess("Contadores iniciais de gás guardados com sucesso.");
      setTimeout(() => setSuccess(null), 2500);
      await refreshGasReadingsForTargetMonth();
    } catch (e) {
      setBaselineGasError(e instanceof Error ? e.message : "Falha ao guardar.");
    } finally {
      setSavingBaselineGas(false);
    }
  };

  const baselineHumanLabel = useMemo(() => {
    const p = parseYm(baselinePeriodYm);
    if (!p) return baselinePeriodYm;
    return new Date(p.year, p.month - 1, 1).toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
  }, [baselinePeriodYm]);

  const targetMonthLabel = useMemo(() => {
    if (!targetMonth) return "—";
    return targetMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  }, [targetMonth]);

  const gasMonthMappingLabel = useMemo(() => {
    if (!targetMonth) return null;
    const {
      previousReadingYear,
      previousReadingMonth,
      currentReadingYear,
      currentReadingMonth,
    } = getGasPeriodsForTargetMonth(targetMonth);
    const billingLabel = targetMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const currentPeriodLabel = `${String(currentReadingMonth).padStart(2, "0")}/${currentReadingYear}`;
    const previousPeriodLabel = `${String(previousReadingMonth).padStart(2, "0")}/${previousReadingYear}`;
    return `Boletos: ${billingLabel}. Gás: consumo = leitura ${currentPeriodLabel} − leitura ${previousPeriodLabel}.`;
  }, [targetMonth]);

  const gasTablePeriodLabels = useMemo(() => {
    if (!targetMonth) return { previous: "", current: "" };
    const p = getGasPeriodsForTargetMonth(targetMonth);
    return {
      previous: `${String(p.previousReadingMonth).padStart(2, "0")}/${p.previousReadingYear}`,
      current: `${String(p.currentReadingMonth).padStart(2, "0")}/${p.currentReadingYear}`,
    };
  }, [targetMonth]);

  return (
    <>
      <FullScreenLoader isOpen={loading && !isConfirmationModalOpen} />
      <PageMeta title="Boletos | Matisse" description="Página para geração e gestão de boletos" />
      <PageBreadcrumb pageTitle="Boletos" />

      {pageError && (
        <div className={styles.alertError} role="alert">
          <span className={styles.emphasis}>Erro!</span> {pageError}
        </div>
      )}

      {success && (
        <div className={styles.alertSuccess} role="alert">
          <span className={styles.emphasis}>Sucesso!</span> {success}
        </div>
      )}


      {!loading && (
        <div className={styles.stack}>
          <p className={styles.intro}>
            Introduza as leituras de gás e os parâmetros do mês (taxa extra, fundo, síndico e preço do gás)
            antes de gerar boletos. Cada mês guarda os seus valores no servidor; meses sem alteração herdam o último definido.
          </p>
          {gasMonthMappingLabel && (
            <div className={styles.infoBanner}>
              {gasMonthMappingLabel}
            </div>
          )}
          <div className={styles.toolbar}>
            {isPeriodClosed && (
              <span className={styles.periodClosedBadge}>
                🔒 Período Fechado
              </span>
            )}
            <button
              type="button"
              onClick={handleClosePeriod}
              disabled={isClosingPeriod || isPeriodClosed}
              className={styles.btnWarning}
            >
              {isClosingPeriod ? "A fechar período…" : "Fechar Período Contábil"}
            </button>
            <button
              type="button"
              onClick={handleOpenExplainModal}
              className={styles.btnBrandOutline}
            >
              Validar cálculo sem persistir
            </button>
          </div>
          <div className={styles.cardsGrid}>
            <GenerateSlipsCard
              targetMonth={targetMonth}
              onMonthChange={handleMonthChange}
              onGenerate={handleGenerateSlips}
              loading={isGenerating}
              error={error}
              success={success}
              className={styles.span3}
              isGenerationDisabled={isGenerationDisabled || !!pageError || accounts.length === 0}
            />
            <div className={styles.span3}>
              <SlipSettings
                targetMonthLabel={targetMonthLabel}
                extraFee={extraFee}
                setExtraFee={setExtraFee}
                reserveFund={reserveFund}
                setReserveFund={setReserveFund}
                gasUnitPrice={gasUnitPrice}
                setGasUnitPrice={setGasUnitPrice}
                syndicTotal={syndicTotal}
                setSyndicTotal={setSyndicTotal}
              />
            </div>
            <GasConsumptionCard
              residentUnits={residentUnits}
              gasReadings={gasReadings}
              gasUnitPrice={gasUnitPrice}
              onOpenGasModal={handleOpenGasModal}
              previousPeriodLabel={gasTablePeriodLabels.previous}
              currentPeriodLabel={gasTablePeriodLabels.current}
              className={styles.span6}
            />
          </div>

          <MonthlyExpensesTable
            targetMonth={targetMonth}
            expenseTypes={expenseTypes}
            residentUnits={residentUnits}
            accounts={accounts}
          />
        </div>
      )}

      <AddGasConsumptionModal
        isOpen={isGasModalOpen}
        onClose={handleCloseGasModal}
        gasReading={selectedGasReading}
        gasUnitPrice={gasUnitPrice}
        onSave={handleSaveGasConsumption}
      />

      <Modal
        isOpen={isBaselineGasModalOpen}
        onClose={handleDismissBaselineGasModal}
        title="Contadores iniciais de gás"
        width="lg"
        showCloseButton={false}
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        <div className={styles.stackMd}>
          <p className={styles.mutedText}>
            Escolha o <strong className={styles.strongText}>mês de referência</strong>. Cada valor é a
            leitura do contador nesse mês. Só aparecem unidades sem registo nesse período. Pode gravar aqui, fechar sem
            gravar ou ir a <strong className={styles.strongText}>Unidades residenciais</strong>.
          </p>
          <div>
            <label
              htmlFor="baseline-gas-period-ym"
              className={styles.label}
            >
              Mês de referência do contador
            </label>
            <input
              id="baseline-gas-period-ym"
              type="month"
              value={baselinePeriodYm}
              onChange={(e) => {
                const v = e.target.value;
                if (v) handleBaselinePeriodYmChange(v);
              }}
              className={`${styles.input} ${styles.inputMonth}`}
              disabled={savingBaselineGas}
            />
            <p className={styles.hintXs}>
              Período selecionado:{" "}
              <strong className={styles.strongMuted}>{baselineHumanLabel}</strong>
              {baselineMissingLoading ? " — a atualizar a lista…" : null}
            </p>
          </div>
          {unitsNeedingBaselineGas.length === 0 && !baselineMissingLoading ? (
            <p className={styles.mutedText}>
              Nenhuma unidade carece de leitura neste mês. Escolha outro mês se pretender registar ou corrigir doutro
              período.
            </p>
          ) : null}
          <div className={styles.scrollList}>
            {unitsNeedingBaselineGas.map((u) => (
              <div key={u.id} className={styles.unitRow}>
                <span className={styles.unitName}>{u.unit}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={baselineGasInput[u.id] ?? ""}
                  onChange={(e) =>
                    setBaselineGasInput((prev) => ({ ...prev, [u.id]: e.target.value }))
                  }
                  placeholder="m³"
                  className={`${styles.input} ${styles.inputRight}`}
                  disabled={savingBaselineGas}
                />
              </div>
            ))}
          </div>
          {baselineGasError && (
            <p className={styles.errorText}>{baselineGasError}</p>
          )}
          <p className={styles.mutedXs}>
            <strong className={styles.hintStrong}>Fechar sem guardar:</strong> sai deste
            assistente sem gravar; as unidades continuam sem leitura neste mês.{" "}
            <strong className={styles.hintStrong}>Não definir aqui:</strong> fecha e abre
            &quot;Unidades residenciais&quot; para registar o contador no formulário de cada unidade.
          </p>
          <div className={styles.modalActions}>
            <button
              type="button"
              onClick={handleDismissBaselineGasModal}
              className={styles.btnSecondary}
              disabled={savingBaselineGas}
            >
              Fechar sem guardar
            </button>
            <button
              type="button"
              onClick={() => {
                handleDismissBaselineGasModal();
                navigate("/unidades-residenciais");
              }}
              className={styles.btnBrandOutline}
              disabled={savingBaselineGas}
            >
              Não definir aqui — abrir Unidades residenciais
            </button>
            <button
              type="button"
              onClick={() => void handleSaveBaselineGasReadings()}
              className={styles.btnPrimary}
              disabled={
                savingBaselineGas ||
                baselineMissingLoading ||
                unitsNeedingBaselineGas.length === 0
              }
            >
              {savingBaselineGas ? "Guardando..." : "Guardar contadores"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isGasPriceModalOpen}
        onClose={() => setIsGasPriceModalOpen(false)}
        title="Definir preço do gás"
        width="md"
        showCloseButton={false}
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        <div className={styles.stackMd}>
          <p className={styles.mutedText}>
            O preço do gás ainda não está definido. Informe o valor por m³ para habilitar a geração de boletos.
          </p>
          <div>
            <label className={styles.label}>
              Preço do m³ (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={gasPriceInput}
              onChange={(e) => setGasPriceInput(e.target.value)}
              placeholder="Ex.: 26,40"
              className={styles.inputLarge}
              disabled={savingGasPrice}
            />
          </div>
          {gasPriceModalError && (
            <p className={styles.errorText}>{gasPriceModalError}</p>
          )}
          <div className={styles.modalActionsEnd}>
            <button
              type="button"
              onClick={() => setIsGasPriceModalOpen(false)}
              className={styles.btnSecondary}
              disabled={savingGasPrice}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveGasPrice}
              className={styles.btnPrimary}
              disabled={savingGasPrice}
            >
              {savingGasPrice ? "Guardando..." : "Guardar preço"}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmationModal
        isOpen={isConfirmationModalOpen}
        onClose={() => {
          setIsConfirmationModalOpen(false);
          setLoading(false);
        }}
        onConfirm={() => proceedWithGeneration(true)}
        title={confirmationModalContent.title}
        message={confirmationModalContent.message}
        confirmText="Gerar Mesmo Assim"
        cancelText="Cancelar"
        isLoading={isGenerating}
      />

      <Modal
        isOpen={isExplainModalOpen}
        onClose={() => setIsExplainModalOpen(false)}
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
              onClick={() => void fetchGenerationExplain()}
              className={styles.btnPrimary}
              disabled={isLoadingExplain}
            >
              {isLoadingExplain ? "Analisando..." : "Atualizar análise"}
            </button>
            <button
              type="button"
              onClick={() => void generateWithAccountingCheck()}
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
                    value={expectedTotalInput}
                    onChange={(e) => setExpectedTotalInput(e.target.value)}
                    placeholder="Objetivo total (R$)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedBaseInput}
                    onChange={(e) => setExpectedBaseInput(e.target.value)}
                    placeholder="Objetivo base/despesas (R$)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedSyndicInput}
                    onChange={(e) => setExpectedSyndicInput(e.target.value)}
                    placeholder="Objetivo p/ comparar só coluna síndico (≠ as 600 de partes iguais)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedSyndicSharedInput}
                    onChange={(e) => setExpectedSyndicSharedInput(e.target.value)}
                    placeholder="Total rateio síndico dividido igual (padrão 600,00)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedSyndicIndividualInput}
                    onChange={(e) => setExpectedSyndicIndividualInput(e.target.value)}
                    placeholder="Ajuste individual síndico (R$)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    value={expectedSyndicIndividualUnit}
                    onChange={(e) => setExpectedSyndicIndividualUnit(e.target.value)}
                    placeholder="Unidade do ajuste (ex.: Apto 401)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedExtraInput}
                    onChange={(e) => setExpectedExtraInput(e.target.value)}
                    placeholder="Objetivo taxa extra (R$)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedReserveInput}
                    onChange={(e) => setExpectedReserveInput(e.target.value)}
                    placeholder="Objetivo fundo reserva (R$)"
                    className={styles.input}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={expectedGasInput}
                    onChange={(e) => setExpectedGasInput(e.target.value)}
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

      {!loading && (
        <div className={styles.slipsPanel}>
          <h3 className={styles.panelTitle}>
            Boletos gerados (mês selecionado)
          </h3>
          {isLoadingSlips ? (
            <p className={styles.mutedText}>Carregando boletos...</p>
          ) : slipsGenerated.length === 0 ? (
            <p className={styles.mutedText}>
              Nenhum boleto listado ainda para este mês no frontend.
            </p>
          ) : (
            <div className={styles.scroll}>
              <table className={styles.tableLeft}>
                <thead className={styles.tableHeadPlain}>
                  <tr>
                    <th className={styles.cell}>ID</th>
                    <th className={styles.cell}>Unidade</th>
                    <th className={styles.cell}>Valor</th>
                    <th className={styles.cell}>Status</th>
                    <th className={styles.cell}>Vencimento</th>
                    <th className={styles.cell}>Pago em</th>
                  </tr>
                </thead>
                <tbody>
                  {slipsGenerated.map((row) => (
                    <tr key={row.id} className={styles.rowDivider}>
                      <td className={styles.cellMono}>{row.id}</td>
                      <td className={styles.cell}>{row.residentUnitId ?? "—"}</td>
                      <td className={styles.cell}>{formatSlipAmount(row.amount)}</td>
                      <td className={styles.cell}>{row.status ?? "—"}</td>
                      <td className={styles.cell}>{formatIsoDate(row.dueDate)}</td>
                      <td className={styles.cell}>{formatIsoDate(row.paidAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {slipsError && (
            <p className={styles.slipsError}>{slipsError}</p>
          )}
        </div>
      )}

      <AddAccountModal
        isOpen={isAddAccountModalOpen}
        onClose={() => setIsAddAccountModalOpen(false)}
        showCloseButton={false}
        closeOnBackdropClick={false}
        closeOnEscape={false}
        onAccountAdded={async () => {
          const list = await fetchAccountsOnly();
          if (list.length > 0) {
            setPageError((prev) =>
              prev?.includes("Nenhuma conta contábil encontrada") ? null : prev
            );
            setIsAddAccountModalOpen(false);
          }
        }}
      />
    </>
  );
};

export default Slips;
