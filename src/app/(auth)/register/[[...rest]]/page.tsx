import { SignUp } from "@clerk/nextjs";
import BrandLogo from "@/components/brand/BrandLogo";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-gradient-light flex items-center justify-center relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md px-4 py-8">
        <div className="text-center mb-8">
          <BrandLogo size="md" className="mb-4 justify-center" />
          <p className="text-slate-500 text-sm">Join 500+ students who study smarter.</p>
        </div>

        <SignUp
          fallbackRedirectUrl="/dashboard"
          appearance={{
            elements: {
              rootBox: "w-full",
              card: "bg-paper-elevated border border-black/10 shadow-2xl rounded-2xl",
              headerTitle: "text-slate-900",
              headerSubtitle: "text-slate-600",
              formButtonPrimary: "btn-brand",
              formFieldInput: "bg-black/5 border-black/10 text-slate-900 placeholder:text-slate-500",
              formFieldLabel: "text-slate-600",
              footerAction: "text-slate-600",
              footerActionLink: "text-emerald-600",
              dividerLine: "bg-black/10",
              dividerText: "text-slate-500",
              socialButtonsBlockButton: "bg-black/5 border-black/10 text-slate-700 hover:bg-black/10",
              socialButtonsBlockButtonText: "text-slate-700",
            },
          }}
        />
      </div>
    </div>
  );
}
