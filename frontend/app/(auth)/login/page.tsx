"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useUi } from "@/contexts/UiProvider";

export default function LoginPage() {
  const router = useRouter();
  const { notify } = useUi();
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    else if (password.length < 12)
      nextErrors.password =
        "Your password must contain at least 12 characters.";
    setErrors(nextErrors);
    setError("");
    if (nextErrors.email || nextErrors.password) {
      (nextErrors.email ? emailInput : passwordInput).current?.focus();
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        if (
          response.status === 429 ||
          result?.message === "Please try again later"
        )
          throw Error("Too many sign-in attempts. Please try again later.");
        throw Error(
          response.status >= 500
            ? "We couldn't connect to your workspace. Please try again."
            : "Unable to sign in. Check your email and password, then try again.",
        );
      }
      const me = await fetch("/api/v1/auth/me", {
        signal: AbortSignal.timeout(15000),
      });
      if (!me.ok)
        throw Error("Could not load your account. Please sign in again.");
      const user = await me.json();
      notify("Signed in successfully.", "success");
      router.replace(user.roles?.includes("SUPER_ADMIN") ? "/admin" : "/");
      router.refresh();
    } catch (caught) {
      const message =
        caught instanceof TypeError || (caught as Error).name === "TimeoutError"
          ? "Unable to connect. Check your internet connection and try again."
          : (caught as Error).message;
      setError(message);
      notify(message, "error");
      setBusy(false);
    }
  }

  return (
    <div className="login-workspace">
      <section className="login-panel" aria-labelledby="login-heading">
        <div className="login-form-content">
          <div className="login-lock-icon" aria-hidden="true">
            <LockKeyhole size={23} />
          </div>
          <h1 id="login-heading">Welcome back.</h1>
          <p className="login-intro">Sign in to manage your S3O Labs website.</p>

          <form
            className="login-form"
            onSubmit={signIn}
            noValidate
            aria-busy={busy}
          >
            {error && (
              <Alert severity="error" className="login-error">
                {error}
              </Alert>
            )}
            <div className="login-field">
              <label htmlFor="login-email">Email address</label>
              <TextField
                id="login-email"
                name="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                inputRef={emailInput}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setErrors((previous) => ({ ...previous, email: undefined }));
                  setError("");
                }}
                required
                disabled={busy}
                autoComplete="username"
                fullWidth
                error={!!errors.email}
                helperText={errors.email}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Mail size={18} aria-hidden="true" />
                      </InputAdornment>
                    ),
                  },
                  htmlInput: {
                    inputMode: "email",
                    autoCapitalize: "none",
                    spellCheck: false,
                  },
                }}
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password">Password</label>
              <TextField
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                inputRef={passwordInput}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    password: undefined,
                  }));
                  setError("");
                }}
                onKeyDown={(event) =>
                  setCapsLock(event.getModifierState("CapsLock"))
                }
                onKeyUp={(event) =>
                  setCapsLock(event.getModifierState("CapsLock"))
                }
                onBlur={() => setCapsLock(false)}
                required
                disabled={busy}
                autoComplete="current-password"
                fullWidth
                error={!!errors.password}
                helperText={
                  errors.password || (capsLock ? "Caps Lock is on." : undefined)
                }
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockKeyhole size={18} aria-hidden="true" />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          type="button"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          aria-pressed={showPassword}
                          aria-controls="login-password"
                          disabled={busy}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => setShowPassword((value) => !value)}
                          edge="end"
                        >
                          {showPassword ? (
                            <EyeOff size={19} />
                          ) : (
                            <Eye size={19} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                  htmlInput: { minLength: 12, maxLength: 128 },
                }}
              />
            </div>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={busy}
              className="login-submit"
              disableElevation
            >
              <span>{busy ? "Signing in…" : "Sign in"}</span>
              {busy ? (
                <CircularProgress
                  size={18}
                  color="inherit"
                  className="login-submit-indicator"
                />
              ) : (
                <ArrowRight
                  size={18}
                  className="login-submit-indicator"
                  aria-hidden="true"
                />
              )}
            </Button>
          </form>

          <div className="login-links">
            <a href="/forgot-password">Forgot your password?</a>
            <span className="login-links-sep">&middot;</span>
            <a href="/register">Create an account</a>
          </div>

          <div className="login-access-note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Access is managed by your website administrator.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
