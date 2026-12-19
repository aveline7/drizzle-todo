import Link from "next/link";
import AuthLayout from "../../src/components/auth/AuthLayout";
import { LoginForm } from "../../src/components/auth/AuthForm";

export const metadata = { title: "Sign in — QALB" };

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue your worship journey."
      footer={<p className="auth-footer">New to QALB? <Link href="/register">Create an account</Link></p>}
    >
      <LoginForm />
    </AuthLayout>
  );
}
