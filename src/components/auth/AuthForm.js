"use client";

import { useActionState } from "react";
import { login, register } from "../../../app/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form className="auth-form" action={action}>
      <label htmlFor="login-email">Email address</label>
      <input id="login-email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      <label htmlFor="login-password">Password</label>
      <input id="login-password" name="password" type="password" autoComplete="current-password" required placeholder="Your password" />
      {state?.error && <p className="auth-error" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Signing in..." : "Sign in"}</button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);

  return (
    <form className="auth-form" action={action}>
      <label htmlFor="register-name">Full name</label>
      <input id="register-name" name="name" type="text" autoComplete="name" minLength={2} required placeholder="Your name" />
      <label htmlFor="register-email">Email address</label>
      <input id="register-email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      <label htmlFor="register-password">Password</label>
      <input id="register-password" name="password" type="password" autoComplete="new-password" minLength={8} required placeholder="At least 8 characters" />
      <label htmlFor="register-confirm">Confirm password</label>
      <input id="register-confirm" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required placeholder="Repeat password" />
      {state?.error && <p className="auth-error" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Creating account..." : "Create account"}</button>
    </form>
  );
}
