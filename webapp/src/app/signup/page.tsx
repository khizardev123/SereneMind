import { SignupForm } from "@/components/signup/SignupForm";
import { AppFooter } from "@/components/ui/AppFooter";
import { AuthHeader } from "@/components/ui/AuthHeader";
import { AuthPanel } from "@/components/ui/AuthPanel";

export default function SignupPage() {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <AuthHeader ctaHref="/login" ctaLabel="Sign in" />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-12 lg:flex-row lg:items-start lg:justify-between lg:gap-16 lg:py-16">
        <div className="fade-in flex-1 lg:max-w-md">
          <div className="mb-6 rounded-2xl border border-border bg-card/80 p-4 shadow-sm lg:hidden">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">SereneMind</p>
            <p className="mt-2 font-serif text-base leading-relaxed text-foreground">
              Begin gently. Your space is private and supportive.
            </p>
          </div>
          <p className="mb-3 text-sm text-foreground-secondary">
            Create your SereneMind account to access a safe, supportive space.
          </p>
          <h1 className="section-title mb-8">Sign up</h1>
          <SignupForm />
        </div>

        <AuthPanel variant="signup" accent="lavender" />
      </main>

      <AppFooter maxWidth="5xl" />
    </div>
  );
}
