import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminLogin } from "@/lib/admin.functions";
import { setAdminPassword } from "@/lib/use-admin";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { useSiteLogo } from "@/lib/use-site-logo";

export const Route = createFileRoute("/admin/login")({
  component: LoginPage,
});

function LoginPage() {
  const siteLogoUrl = useSiteLogo();
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const login = useServerFn(adminLogin);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pw.trim()) return;
    setLoading(true);
    try {
      await login({ data: { password: pw } });
      setAdminPassword(pw);
      toast.success("Welcome back");
      navigate({ to: "/admin" });
    } catch {
      toast.error("Invalid password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-shell min-h-screen bg-[linear-gradient(155deg,#022c22_0%,#005E46_48%,#03563E_80%,#071B36_100%)] relative flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      <div
        className="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-[#8ADFF0]/20 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-24 h-96 w-96 rounded-full bg-[#CBD810]/15 blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#CBD810]" /> Back to website
          </Link>
        </div>

        <form
          onSubmit={submit}
          className="rounded-3xl border border-white/20 bg-white p-7 shadow-[0_24px_60px_-16px_rgba(2,44,34,0.45)]"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-10 rounded-xl border border-[#005E46]/15 bg-[#EEF8FF] p-1.5 flex items-center justify-center shrink-0">
              <img
                src={siteLogoUrl}
                className="h-full w-full object-contain"
                alt="Dev Creative Works"
              />
            </div>
            <div>
              <h1 className="text-base font-semibold text-[#071B36] leading-tight">
                Dev Creative Works
              </h1>
              <p className="text-xs text-[#005E46] font-medium mt-0.5">
                Sign in to Admin Workspace
              </p>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#071B36]">Admin password</label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#005E46]/60" />
              <input
                type={showPw ? "text" : "password"}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-10 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 shadow-2xs transition focus:border-[#005E46] focus:outline-none focus:ring-2 focus:ring-[#005E46]/15"
                placeholder="Enter your password"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#005E46] transition"
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#005E46] text-sm font-semibold text-white shadow-xs transition hover:bg-[#03563E] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}
