import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "../../icons";
import Label from "../form/Label";
import Input from "../form/input/InputField";
import Button from "../ui/button/Button";
import { setUserPasswordWithToken } from "../../utils/userPasswordApi";
import styles from "./SetPasswordForm.module.scss";

const MIN_PASSWORD_LEN = 6;

export default function SetPasswordForm() {
  const { userId, token } = useParams<{ userId: string; token: string }>();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const paramsMissing = !userId?.trim() || !token?.trim();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (paramsMissing) {
      setError("Link inválido. Solicite um novo convite ao síndico.");
      return;
    }

    if (password.length < MIN_PASSWORD_LEN) {
      setError(`A senha deve ter pelo menos ${MIN_PASSWORD_LEN} caracteres.`);
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setIsLoading(true);
    try {
      await setUserPasswordWithToken(userId!, token!, password);
      navigate("/signin?message=password_set", { replace: true });
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Não foi possível definir a senha.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (paramsMissing) {
    return (
      <div className={styles.invalidWrap}>
        <div className={styles.invalidAlert}>
          Link inválido. Verifique o endereço do e-mail ou contacte o síndico.
        </div>
        <p className={styles.backToSigninText}>
          <Link
            to="/signin"
            className={styles.signinLink}
          >
            Ir para entrar
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className={styles.pageWrap}>
      <div className={styles.backRow}>
        <Link
          to="/signin"
          className={styles.backLink}
        >
          <ChevronLeftIcon className={styles.backIcon} />
          Voltar ao entrar
        </Link>
      </div>
      <div className={styles.formWrap}>
        <div>
          <div className={styles.headingBlock}>
            <h1 className={styles.pageTitle}>
              Defina sua senha
            </h1>
            <p className={styles.pageSubtitle}>
              Escolha uma senha para aceder à sua unidade no Matisse.
            </p>
          </div>
          <form onSubmit={handleSubmit}>
            <div className={styles.formFields}>
              <div>
                <Label>
                  Nova senha <span className={styles.requiredMark}>*</span>
                </Label>
                <div className={styles.fieldWrap}>
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Mínimo 6 caracteres"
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
              <div>
                <Label>
                  Confirmar senha <span className={styles.requiredMark}>*</span>
                </Label>
                <div className={styles.fieldWrap}>
                  <Input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Repita a senha"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <span
                    onClick={() => setShowConfirm(!showConfirm)}
                    className={styles.toggleBtn}
                  >
                    {showConfirm ? (
                      <EyeIcon className={styles.eyeIcon} />
                    ) : (
                      <EyeCloseIcon className={styles.eyeIcon} />
                    )}
                  </span>
                </div>
              </div>
              {error && (
                <div className={styles.errorText}>{error}</div>
              )}
              <div>
                <Button className="w-full" size="sm" disabled={isLoading}>
                  {isLoading ? "A guardar…" : "Definir senha"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
