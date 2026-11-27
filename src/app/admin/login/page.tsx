'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { defaultEasing } from '@/lib/motion';
import { useAdminAuth } from '@/store/admin/auth';
import { useAdminBootstrap } from '@/lib/admin/hooks';
import { DEMO_ACCOUNTS, ROLE_META } from '@/lib/admin/permissions';
import { WordmarkMark } from '@/components/ui/Icons';
import { TextInput } from '@/components/admin/ui';

export default function AdminLoginPage() {
  useAdminBootstrap();
  const router = useRouter();
  const login = useAdminAuth((s) => s.login);
  const user = useAdminAuth((s) => s.user);
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0]!.email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0]!.password);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) router.replace('/admin/dashboard');
  }, [user, router]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const result = login(email, password);
    if (!result.ok) {
      setError(result.error);
      setSubmitting(false);
      return;
    }
    router.replace('/admin/dashboard');
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream/40 lg:flex-row">
      {/* Brand panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-ink p-12 text-paper lg:flex">
        <div className="flex items-center gap-3">
          <WordmarkMark className="h-8 w-8 text-gold" />
          <span className="font-serif text-[18px]">Chai &amp; Co.</span>
        </div>
        <div className="max-w-md">
          <p className="small-caps text-[11px] tracking-[0.24em] text-gold/80">
            Merchant console
          </p>
          <h1 className="mt-4 font-serif text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] tracking-tight">
            Grown in the clouds.
            <br />
            Managed from here.
          </h1>
          <p className="mt-6 max-w-sm text-[13.5px] leading-relaxed text-paper/65">
            Track orders, restock the tins, watch the numbers move. Everything your
            single-estate tea room needs, in one quiet place.
          </p>
        </div>
        <p className="text-[11px] text-paper/40">
          Ilam · Kathmandu · Biratnagar — est. 1971
        </p>
        <div
          className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #C9A227, transparent 70%)' }}
          aria-hidden
        />
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: defaultEasing }}
          className="w-full max-w-[400px]"
        >
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <WordmarkMark className="h-7 w-7 text-clay" />
            <span className="font-serif text-[16px]">Chai &amp; Co. Console</span>
          </div>

          <p className="small-caps text-[10px] tracking-[0.22em] text-ink/45">
            Sign in
          </p>
          <h2 className="mt-2 font-serif text-[30px] leading-tight text-ink">
            Welcome back
          </h2>
          <p className="mt-2 text-[13px] text-ink/55">
            Use a demo account below to explore the console.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
            <TextInput
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <TextInput
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <p
                role="alert"
                className="rounded-md border border-[#a6461f]/30 bg-[#a6461f]/8 px-3 py-2 text-[12.5px] text-[#8a3413]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 h-11 rounded-md bg-ink text-[13.5px] font-medium text-paper transition-colors hover:bg-night disabled:opacity-50"
            >
              {submitting ? 'Signing in…' : 'Sign in to console'}
            </button>
          </form>

          <div className="mt-8">
            <p className="text-[10px] uppercase tracking-[0.16em] text-ink/40">
              Demo accounts
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                    setError(null);
                  }}
                  className={cn(
                    'rounded-md border px-3 py-2 text-left transition-colors',
                    email === account.email
                      ? 'border-clay/40 bg-clay/6'
                      : 'border-ink/12 hover:border-ink/25'
                  )}
                >
                  <span className="block text-[12px] font-medium text-ink">
                    {ROLE_META[account.role].label}
                  </span>
                  <span className="block truncate text-[10.5px] text-ink/50">
                    {account.email}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-ink/40">
              Password for every demo account:{' '}
              <span className="font-mono text-ink/60">chaico</span>
            </p>
          </div>

          <p className="mt-8 text-center text-[12px] text-ink/45">
            <Link href="/" className="underline-offset-2 hover:text-ink hover:underline">
              ← Back to the storefront
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
