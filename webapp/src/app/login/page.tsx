import { LoginForm } from "@/components/login/LoginForm";
import { AppFooter } from "@/components/ui/AppFooter";
import { AuthHeader } from "@/components/ui/AuthHeader";
import { AuthPanel } from "@/components/ui/AuthPanel";

export default function LoginPage() {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthHeader ctaHref="/signup" ctaLabel="Create account" />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-12 lg:flex-row lg:items-start lg:justify-between lg:gap-16 lg:py-16">
        <div className="fade-in flex-1 lg:max-w-md">
          <div className="mb-6 rounded-2xl border border-border bg-card/80 p-4 shadow-sm lg:hidden">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">SereneMind</p>
            <p className="mt-2 font-serif text-base leading-relaxed text-foreground">
              A calm space to check in with yourself.
            </p>
          </div>
          <p className="mb-3 text-sm text-foreground-secondary">
            Welcome back. Sign in to continue your SereneMind journey.
          </p>
          <h1 className="section-title mb-8">Sign in</h1>
          <LoginForm />
        </div>

        <AuthPanel variant="login" accent="blue" />
      </main>

      <AppFooter maxWidth="5xl" />
    </div>
  );
}
