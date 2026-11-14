import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Admin Sign In", robots: { index: false } };

export default function AdminLoginPage() {
  return <LoginForm />;
}
