import type { Metadata } from "next";
import { LoginForm } from "@/components/dashboard/LoginForm";

export const metadata: Metadata = {
  title: "Login — Leona Properties",
  robots: { index: false, follow: true },
};

export default function Login() {
  return <LoginForm />;
}
