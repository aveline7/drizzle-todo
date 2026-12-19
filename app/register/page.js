import Link from "next/link";
import AuthLayout from "../../src/components/auth/AuthLayout";
import { RegisterForm } from "../../src/components/auth/AuthForm";

export const metadata = { title: "Create account — QALB" };

export default function RegisterPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Build a private Ramadan preparation and worship routine."
      footer={<p className="auth-footer">Already have an account? <Link href="/login">Sign in</Link></p>}
    >
      <RegisterForm />
    </AuthLayout>
  );
}
