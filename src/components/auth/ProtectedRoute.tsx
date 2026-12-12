import { jwtDecode } from "jwt-decode";

import type { JwtPayload } from "jwt-decode";

import { Navigate, Outlet, useLocation } from "react-router-dom";

import SetupWizard from "../setup/SetupWizard";

import CoreSetupPanel from "../setup/CoreSetupPanel";

import { useSetupGate } from "../../hooks/useSetupGate";

import { clearSetupUnitBypass } from "../../utils/jwtResidentialUnit";

import { clearLocalBusinessSetupComplete } from "../../utils/setupApi";

import { isCoreSetupWorkPath } from "../../utils/setupCoreSteps";
import styles from "./ProtectedRoute.module.scss";



/**

 * Rutas protegidas: valida JWT + bloqueia app com SetupWizard até existirem

 * unidades, tipos de ingreso/gasto e contas (dados mínimos del condomínio).

 */

const ProtectedRoute = () => {

  const token = localStorage.getItem("token");

  const location = useLocation();

  const setupGate = useSetupGate(token);



  if (!token) return <Navigate to="/signin" replace />;



  if (setupGate.unauthorized) {

    return <Navigate to="/signin" replace />;

  }



  try {

    const decoded = jwtDecode<JwtPayload & Record<string, unknown>>(token);

    if (

      decoded.exp != null &&

      typeof decoded.exp === "number" &&

      decoded.exp * 1000 < Date.now()

    ) {

      localStorage.removeItem("token");

      clearLocalBusinessSetupComplete();

      clearSetupUnitBypass();

      return <Navigate to="/signin" replace />;

    }

  } catch {

    localStorage.removeItem("token");

    clearLocalBusinessSetupComplete();

    clearSetupUnitBypass();

    return <Navigate to="/signin" replace />;

  }



  if (setupGate.loading && !setupGate.catalogs) {

    return (

      <div className={styles.loadingState}>

        <p>A verificar sessão e configuração inicial…</p>

      </div>

    );

  }



  if (setupGate.error) {

    return (

      <div className={styles.errorState}>

        <p className={styles.errorMessage}>{setupGate.error}</p>

        <button

          type="button"

          onClick={() => void setupGate.refresh()}

          className={styles.retryButton}

        >

          Tentar novamente

        </button>

      </div>

    );

  }



  if (setupGate.needsSetup && setupGate.catalogs) {

    return (

      <SetupWizard

        initialStep={setupGate.initialStep}

        catalogs={setupGate.catalogs}

        bannerMessage={setupGate.bannerMessage}

        refreshing={setupGate.refreshing}

        onRefresh={setupGate.refresh}

      />

    );

  }



  if (

    setupGate.needsCoreSetup &&

    setupGate.catalogs &&

    setupGate.status

  ) {

    if (isCoreSetupWorkPath(location.pathname)) {

      return <Outlet />;

    }



    return (

      <CoreSetupPanel

        status={setupGate.status}

        onRefresh={setupGate.refresh}

        refreshing={setupGate.refreshing}

      />

    );

  }



  return <Outlet />;

};



export default ProtectedRoute;

