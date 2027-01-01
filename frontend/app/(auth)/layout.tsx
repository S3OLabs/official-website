import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from '@/components/shared/BrandLogo';
import { adminFontCss } from '@/lib/adminFonts';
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
      <style dangerouslySetInnerHTML={{ __html: adminFontCss }} />
      <header className="auth-layout-header">
        <Link className="auth-brand" href="/" aria-label="S3O Labs home">
          <BrandLogo variant="full" decorative priority />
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
