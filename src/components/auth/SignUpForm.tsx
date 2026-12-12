import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "../../icons";
import Label from "../form/Label";
import Input from "../form/input/InputField";
import Button from "../ui/button/Button";
import styles from "./SignUpForm.module.scss";

export default function SignUpForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const userId = uuidv4();
      const response = await fetch("/api/v1/users/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: userId,
          name,
          email,
          password,
        }),
      });

      if (!response.ok) {
        const errorData = (await response.json().catch(() => null)) as {
          message?: string;
          error?: string;
        } | null;
        const msg = errorData?.error || errorData?.message;
        if (msg) {
          throw new Error(msg);
        }
        if (response.status === 502 || response.status === 504 || response.status === 500) {
          throw new Error("O servidor backend está indisponível ou em reinicialização. Tente novamente.");
        }
        throw new Error(`Falha ao registrar (código ${response.status}).`);
      }

      navigate("/signin", {
        replace: true,
        state: { pendingConfirmationEmail: email.trim() },
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Falha ao registrar");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`no-scrollbar ${styles.pageWrap}`}>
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
              Cadastre-se
            </h1>
            <p className={styles.pageSubtitle}>
              Crie sua conta para começar.
            </p>
          </div>
          <div>
            <form onSubmit={handleSubmit}>
              <div className={styles.formFields}>
                <div>
                  <Label>
                    Nome<span className={styles.requiredMark}>*</span>
                  </Label>
                  <Input
                    type="text"
                    placeholder="Digite seu nome completo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>
                    E-mail<span className={styles.requiredMark}>*</span>
                  </Label>
                  <Input
                    type="email"
                    placeholder="Digite seu e-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>
                    Senha<span className={styles.requiredMark}>*</span>
                  </Label>
                  <div className={styles.fieldWrap}>
                    <Input
                      placeholder="Digite sua senha"
                      type={showPassword ? "text" : "password"}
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
                {error && (
                  <div className={styles.errorText}>
                    {error}
                  </div>
                )}
                <div>
                  <Button className="w-full" size="sm" disabled={isLoading}>
                    {isLoading ? "Cadastrando..." : "Cadastre-se"}
                  </Button>
                </div>
              </div>
            </form>

            <div className={styles.signinRow}>
              <p className={styles.signinText}>
                Já tem uma conta?{" "}
                <Link
                  to="/signin"
                  className={styles.signinLink}
                >
                  Entrar
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
