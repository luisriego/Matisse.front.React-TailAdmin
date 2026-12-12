import { Link } from "react-router-dom";

import type { SetupStatusPayload } from "../../types/setupApi";

import {

  listCoreSetupSteps,

  pendingCoreStepKeys,

} from "../../utils/setupCoreSteps";

import CoreSetupGasForm from "./CoreSetupGasForm";
import styles from "./CoreSetupPanel.module.scss";



interface CoreSetupPanelProps {

  status: SetupStatusPayload;

  onRefresh: () => Promise<SetupStatusPayload | null>;

  refreshing?: boolean;

}



export default function CoreSetupPanel({

  status,

  onRefresh,

  refreshing = false,

}: CoreSetupPanelProps) {

  const steps = listCoreSetupSteps(status);

  const pendingKeys = pendingCoreStepKeys(status);

  const needsGasPrice = pendingKeys.includes("gasPrice");

  const needsGasReadings = pendingKeys.includes("gasReadings");

  const gasPending = needsGasPrice || needsGasReadings;

  const nonGasPending = steps.filter(

    (s) => !s.done && s.key !== "gasPrice" && s.key !== "gasReadings",

  );



  return (

    <div className={styles.panel}>

      <header className={styles.header}>

        <h1 className={styles.title}>

          {gasPending ? "Preço e leituras iniciais de gás" : "Configuração operacional"}

        </h1>

        <p className={styles.subtitle}>

          {gasPending

            ? "Preencha abaixo e guarde. Só depois poderá aceder a Boletos e ao resto da aplicação."

            : "Conclua os passos pendentes abaixo."}

        </p>

      </header>



      <main className={styles.main}>

        {gasPending && (

          <CoreSetupGasForm

            needsPrice={needsGasPrice}

            needsReadings={needsGasReadings}

            onSaved={onRefresh}

          />

        )}



        {nonGasPending.length > 0 && (

          <ul className={styles.stepList}>

            {nonGasPending.map((step) => (

              <li

                key={step.key}

                className={styles.stepItem}

              >

                <div className={styles.stepRow}>

                  <div className={styles.stepBody}>

                    <p className={styles.stepLabel}>

                      {step.label}

                    </p>

                    <p className={styles.stepHint}>

                      {step.hint}

                    </p>

                  </div>

                  <span className={styles.stepBadge}>

                    Pendente

                  </span>

                </div>

                {step.key === "initialBalances" && (

                  <Link

                    to="/contas"

                    className={styles.accountsLink}

                  >

                    Abrir Contas →

                  </Link>

                )}

              </li>

            ))}

          </ul>

        )}



        {steps.every((s) => s.done) === false && (

          <button

            type="button"

            onClick={() => void onRefresh()}

            disabled={refreshing}

            className={styles.refreshButton}

          >

            {refreshing ? "A verificar…" : "Verificar novamente"}

          </button>

        )}

      </main>

    </div>

  );

}

