import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { PageShell } from "../components/visual";
import { Hero } from "../components/landing/Hero";
import { Features } from "../components/landing/Features";
import { Pipeline } from "../components/landing/Pipeline";
import { Workflow } from "../components/landing/Workflow";
import { Testimonials } from "../components/landing/Testimonials";
import { Pricing } from "../components/landing/Pricing";
import { CTA } from "../components/landing/CTA";

export default function LandingPage() {
  return (
    <PageShell>
      <Navbar />
      <Hero />
      <Features />
      <Pipeline />
      <Workflow />
      <Testimonials />
      <Pricing />
      <CTA />
      <Footer />
    </PageShell>
  );
}
