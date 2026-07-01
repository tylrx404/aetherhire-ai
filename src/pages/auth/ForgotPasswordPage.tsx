import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "./AuthLayout";
import { Button, Input, Label } from "../../components/ui";
import { useAuth } from "../../lib/auth";

const schema = z.object({ email: z.string().email("Enter a valid email address") });
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { requestOtp } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    const code = await requestOtp(data.email);
    sessionStorage.setItem("aetherhire.otp", code);
    sessionStorage.setItem("aetherhire.otp.email", data.email);
    setSent(true);
    toast.success(`Verification code sent to ${data.email}`);
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your work email and we'll send you a one-time verification code.">
      {!sent ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label>Work email</Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <Input className="pl-10" placeholder="you@company.com" {...register("email")} />
            </div>
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
          </div>
          <Button type="submit" className="group w-full" loading={isSubmitting}>
            Send verification code <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </form>
      ) : (
        <div className="glass rounded-2xl p-6 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-400" />
          <h3 className="text-lg font-semibold text-white">Check your inbox</h3>
          <p className="mt-2 text-sm text-white/45">We sent a 6-digit code to {getValues("email")}.</p>
          <Button className="mt-5 w-full" onClick={() => navigate("/verify-otp")}>
            Enter verification code
          </Button>
        </div>
      )}
      <p className="mt-8 text-center text-sm text-white/40">
        Remembered your password?{" "}
        <Link to="/login" className="font-medium text-violet-300 hover:text-violet-200">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}
