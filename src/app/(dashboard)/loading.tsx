import BrandLogo from "@/components/brand/BrandLogo";

export default function DashboardLoading() {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-light">
      {/* Logo mark */}
      <div className="relative mb-8">
        <div className="absolute inset-0 rounded-[1.35rem] bg-emerald-500/20 animate-ping" />
        <BrandLogo href="" size="xl" showWordmark={false} />
      </div>

      {/* Wordmark */}
      <BrandLogo href="" size="md" className="mb-6" />

      {/* Animated bar */}
      <div className="w-48 h-1 bg-black/5 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            background: "linear-gradient(90deg, #10b981, #f59e0b)",
            animation: "sturevision-slide 1.2s ease-in-out infinite",
          }}
        />
      </div>

      <p className="text-slate-500 text-sm mt-4 font-medium">Loading…</p>

      <style>{`
        @keyframes sturevision-slide {
          0%   { margin-left: 0%;   width: 30%; }
          50%  { margin-left: 60%;  width: 40%; }
          100% { margin-left: 0%;   width: 30%; }
        }
      `}</style>
    </div>
  );
}
