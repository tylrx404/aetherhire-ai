import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, User, Building2, Eye, EyeOff, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "./AuthLayout";
import { GoogleIcon } from "./LoginPage";
import { Button, Input, Label } from "../../components/ui";
import { useAuth } from "../../lib/auth";

const schema = z
  .object({
    name: z.string().min(2, "Enter your full name"),
    company: z.string().min(2, "Enter your company name"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
type FormData = z.infer<typeof schema>;

const REQUIREMENTS = ["At least 8 characters", "Mix of letters & numbers", "One special character recommended"];

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const password = watch("password") ?? "";

  const onSubmit = async (data: FormData) => {
    try {
      await signup(data.name, data.email, data.password, data.company);
      toast.success("Account created! Setting up your workspace...");
      navigate("/dashboard");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      toast.success("Signed up with Google");
      navigate("/dashboard");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start ranking candidates with AI in the next 2 minutes.">
      <button
        onClick={handleGoogle}
        disabled={googleLoading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-60"
      >
        <GoogleIcon className="h-4 w-4" />
        {googleLoading ? "Connecting to Google..." : "Sign up with Google"}
      </button>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-white/30">OR SIGN UP WITH EMAIL</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Full name</Label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <Input className="pl-10" placeholder="Ananya Sharma" {...register("name")} />
            </div>
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Company</Label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <Input className="pl-10" placeholder="Nimbus Inc." {...register("company")} />
            </div>
            {errors.company && <p className="mt-1 text-xs text-red-400">{errors.company.message}</p>}
          </div>
        </div>
        <div>
          <Label>Work email</Label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <Input className="pl-10" placeholder="you@company.com" {...register("email")} />
          </div>
          {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
        </div>
        <div>
          <Label>Password</Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <Input className="pl-10 pr-10" type={showPassword ? "text" : "password"} placeholder="••••••••" {...register("password")} />
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
          <div className="mt-2 space-y-1">
            {REQUIREMENTS.map((r, i) => (
              <div key={r} className="flex items-center gap-1.5 text-xs text-white/30">
                <Check className={`h-3 w-3 ${password.length >= 8 && i === 0 ? "text-emerald-400" : ""}`} />
                {r}
              </div>
            ))}
          </div>
        </div>
        <div>
          <Label>Confirm password</Label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <Input className="pl-10" type="password" placeholder="••••••••" {...register("confirmPassword")} />
          </div>
          {errors.confirmPassword && <p className="mt-1 text-xs text-red-400">{errors.confirmPassword.message}</p>}
        </div>
        <Button type="submit" className="group w-full" loading={isSubmitting}>
          Create account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-white/40">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-violet-300 hover:text-violet-200">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
