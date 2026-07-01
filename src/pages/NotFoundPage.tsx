import { Link } from "react-router-dom";
import { Sparkles, ArrowLeft } from "lucide-react";
import { PageShell } from "../components/visual";
import { Button } from "../components/ui";

export default function NotFoundPage() {
  return (
    <PageShell>
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500 shadow-lg shadow-violet-900/40">
          <Sparkles className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-7xl font-bold text-white">404</h1>
        <p className="mt-3 max-w-md text-white/50">
          Looks like this candidate profile doesn't exist in our vector index. Let's get you back on track.
        </p>
        <Link to="/">
          <Button className="mt-8">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Button>
        </Link>
      </div>
    </PageShell>
  );
}
