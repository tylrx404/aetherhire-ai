import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Menu, X } from "lucide-react";
import { Button } from "../ui";
import { cn } from "../../utils/cn";
import { useAuth } from "../../lib/auth";

const LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#workflow", label: "Workflow" },
  { href: "#testimonials", label: "Customers" },
  { href: "#pricing", label: "Pricing" },
];

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("flex items-center gap-2 group", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-sky-500 shadow-lg shadow-violet-900/40 transition-transform group-hover:scale-105">
        <Sparkles className="h-5 w-5 text-white" strokeWidth={2.5} />
      </div>
      <span className="text-lg font-bold tracking-tight text-white">AetherHire<span className="text-violet-400">AI</span></span>
    </Link>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={cn("sticky top-0 z-50 w-full transition-all duration-300", scrolled ? "glass-strong shadow-lg shadow-black/20" : "bg-transparent")}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Logo />
        <nav className="hidden items-center gap-8 lg:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-medium text-white/60 transition-colors hover:text-white">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <Button size="sm" onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>Log in</Button>
              <Button size="sm" onClick={() => navigate("/signup")}>Get started free</Button>
            </>
          )}
        </div>
        <button className="text-white lg:hidden" onClick={() => setOpen((o) => !o)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <div className="glass-strong border-t border-white/10 px-6 py-4 lg:hidden">
          <div className="flex flex-col gap-4">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="text-sm font-medium text-white/70">
                {l.label}
              </a>
            ))}
            <div className="mt-2 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => navigate("/login")}>Log in</Button>
              <Button className="flex-1" onClick={() => navigate("/signup")}>Get started</Button>
            </div>
          </div>
        </div>
      )}
    </motion.header>
  );
}
