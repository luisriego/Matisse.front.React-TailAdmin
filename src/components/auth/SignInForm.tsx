import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "../../icons";
import Label from "../form/Label";
import Input from "../form/input/InputField";
import Button from "../ui/button/Button";
import { clearSetupUnitBypass } from "../../utils/jwtResidentialUnit";
import {
  SetupStatusFetchError,
  applyBusinessSetupCompleteFromStatus,
  clearLocalBusinessSetupComplete,
  fetchSetupStatus,
} from "../../utils/setupApi";
import { resendConfirmationEmail } from "../../utils/confirmationResendApi";
import styles from "./SignInForm.module.scss";

export default function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const fromSignup = (
      location.state as { pendingConfirmationEmail?: string } | null
    )?.pendingConfirmationEmail?.trim();
    if (fromSignup) {
      setEmail(fromSignup);
      setInfo(
        "Conta criada. Verifique o e-mail de confirmação ou use «Reenviar confirmação» abaixo.",
      );
      navigate("/signin", { replace: true, state: null });
      return;
    }

    if (searchParams.get("error") === "activation_failed") {
      setError("Link de ativação inválido ou expirado.");
      setInfo("");
      const next = new URLSearchParams(searchParams);
      next.delete("error");
      setSearchParams(next, { replace: true });
      return;
    }
    if (searchParams.get("message") === "password_set") {
      setInfo("Senha definida. Faça login.");
      setError("");
      const next = new URLSearchParams(searchParams);
      next.delete("message");
      setSearchParams(next, { replace: true });
    }
  }, [location.state, navigate, searchParams, setSearchParams]);

  const handleResendConfirmation = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Indique o e-mail acima.");
      return;
    }
    setError("");
    setInfo("");
    setIsResending(true);
    try {
      const message = await resendConfirmationEmail(trimmed);
      setInfo(message);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível reenviar o e-mail.",
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/v1/login_check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        const raw = errorData?.message?.trim() || "";
        if (/jwt|private\.pem|lexik_jwt/i.test(raw)) {
          throw new Error(
            "Serviço temporariamente indisponível. Tente novamente em alguns minutos.",
          );
        }
        throw new Error(raw || "Falha ao entrar");
      }

      const data = await response.json();
      clearSetupUnitBypass();
      clearLocalBusinessSetupComplete();
      localStorage.setItem("token", data.token);

      try {
        const status = await fetchSetupStatus(data.token);
        applyBusinessSetupCompleteFromStatus(status);
      } catch (e: unknown) {
        if (
          e instanceof SetupStatusFetchError &&
          e.statusCode === 401
        ) {
          localStorage.removeItem("token");
          setError("Sessão inválida ao verificar o estado inicial.");
          return;
        }
      }
      navigate("/", { replace: true });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Falha ao entrar";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const busy = isLoading || isResending;

  return (
    <div className={styles.pageWrap}>
      <div className={styles.backRow}>
        <Link
          to="/"
          className={styles.backLink}
        >
          <ChevronLeftIcon className={styles.backIcon} />
          Voltar ao painel
        </Link>
      </div>
      <div className={styles.formWrap}>
        <div>
          <div className={styles.headingBlock}>
            <h1 className={styles.pageTitle}>
              Entrar
            </h1>
            <p className={styles.pageSubtitle}>
              Digite seu e-mail e senha para entrar!
            </p>
          </div>
          <div>
            <form onSubmit={handleSubmit}>
              <div className={styles.formFields}>
                <div>
                  <Label>
                    E-mail <span className={styles.requiredMark}>*</span>{" "}
                  </Label>
                  <Input
                    type="email"
                    placeholder="info@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>
                    Senha <span className={styles.requiredMark}>*</span>{" "}
                  </Label>
                  <div className={styles.fieldWrap}>
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Digite sua senha"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className={styles.toggleBtn}
                    >
                      {showPassword ? (
                        <EyeIcon className={styles.eyeIcon} />
                      ) : (
                        <EyeCloseIcon className={styles.eyeIcon} />
                      )}
                    </span>
                  </div>
                </div>
                {info && (
                  <div className={styles.infoAlert}>
                    {info}
                  </div>
                )}
                {error && (
                  <div className={styles.errorText}>
                    {error}
                  </div>
                )}
                <div>
                  <Button className="w-full" size="sm" disabled={busy}>
                    {isLoading ? "Entrando..." : "Entrar"}
                  </Button>
                </div>
              </div>
            </form>

            <p className={styles.resendBlock}>
              Conta ainda não ativada?{" "}
              <button
                type="button"
                onClick={() => void handleResendConfirmation()}
                disabled={busy}
                className={styles.resendBtn}
              >
                {isResending
                  ? "A reenviar confirmação…"
                  : "Reenviar confirmação"}
              </button>
              <span className={styles.resendHint}>
                Reenvia o link de ativação da conta (não redefine a senha). Use
                apenas se ainda não confirmou o e-mail de registo.
              </span>
            </p>

            <div className={styles.signupRow}>
              <p className={styles.signupText}>
                Não tem uma conta?{" "}
                <Link
                  to="/signup"
                  className={styles.signupLink}
                >
                  Cadastre-se
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
