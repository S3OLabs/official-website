import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import "./auth.css";

export const metadata: Metadata = {
  title: { template: '%s | S3O Labs', default: 'Sign in | S3O Labs' },
  description: 'Access your S3O Labs workspace.',
  robots: { index: false, follow: false },
};

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="auth-shell auth-workspace">
      <header className="auth-layout-header">
        <Link className="auth-brand" href="/" aria-label="S3O Labs home">
          <span className="auth-brand-mark" aria-hidden="true">S3O</span>
          S3O Labs
        </Link>
        <Link href="/" className="auth-back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to website
        </Link>
      </header>
      <div className="auth-layout-content">{children}</div>
      <footer className="auth-layout-footer">
        <span>&copy; {new Date().getFullYear()} S3O Labs. All rights reserved.</span>
        <span>
          <ShieldCheck size={14} aria-hidden="true" /> Private workspace
        </span>
      </footer>
    </main>
  );
}
