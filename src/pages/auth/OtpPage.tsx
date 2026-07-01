import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "./AuthLayout";
import { Button } from "../../components/ui";
import { useAuth } from "../../lib/auth";

export default function OtpPage() {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(30);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const { verifyOtp, requestOtp } = useAuth();
  const navigate = useNavigate();

  const email = sessionStorage.getItem("aetherhire.otp.email") || "you@company.com";
  const expected = sessionStorage.getItem("aetherhire.otp") || "000000";

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const handleChange = (idx: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...digits];
    next[idx] = val;
    setDigits(next);
    if (val && idx < 5) inputs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) inputs.current[idx - 1]?.focus();
  };

  const handleVerify = async () => {
    const code = digits.join("");
    if (code.length < 6) {
      toast.error("Enter the full 6-digit code");
      return;
    }
    setLoading(true);
    try {
      const ok = await verifyOtp(email, code, expected);
      if (ok) {
        toast.success("Identity verified! You can now set a new password.");
        navigate("/login");
      } else {
        toast.error("Incorrect code. Hint: check the toast notification sent to your 'inbox'.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const code = await requestOtp(email);
    sessionStorage.setItem("aetherhire.otp", code);
    setResendCooldown(30);
    toast.success(`New code sent: ${code} (demo mode)`);
  };

  return (
    <AuthLayout title="Verify your identity" subtitle={`We sent a 6-digit verification code to ${email}.`}>
      <div className="glass mb-6 flex items-center gap-3 rounded-xl p-4 text-xs text-violet-200">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        Demo mode: your code is <span className="font-mono font-bold">{expected}</span>
      </div>
      <div className="flex justify-between gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            value={d}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            maxLength={1}
            inputMode="numeric"
            className="h-14 w-12 rounded-xl border border-white/10 bg-white/5 text-center text-xl font-bold text-white outline-none focus:border-violet-400/50 focus:ring-2 focus:ring-violet-500/20"
          />
        ))}
      </div>
      <Button className="group mt-6 w-full" onClick={handleVerify} loading={loading}>
        Verify code <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Button>
      <p className="mt-6 text-center text-sm text-white/40">
        Didn't get a code?{" "}
        {resendCooldown > 0 ? (
          <span className="text-white/30">Resend in {resendCooldown}s</span>
        ) : (
          <button onClick={handleResend} className="font-medium text-violet-300 hover:text-violet-200">
            Resend code
          </button>
        )}
      </p>
    </AuthLayout>
  );
}
