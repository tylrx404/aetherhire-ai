/**
 * Static landing page content — not runtime data, not mock data.
 * These are product-level copy/assets that change only with content updates.
 */

import type { Testimonial, PricingPlan } from "./types";

export const TESTIMONIALS: Testimonial[] = [
  {
    name: "Ritika Malhotra",
    title: "VP of Talent Acquisition",
    company: "Zynith Labs",
    avatarSeed: "ritika-malhotra",
    quote:
      "AetherHire cut our screening time from 3 weeks to 2 days. The AI explanations gave our recruiters confidence to trust the ranking instead of second-guessing it.",
  },
  {
    name: "Arjun Nair",
    title: "Head of Engineering",
    company: "Quantum Byte",
    avatarSeed: "arjun-nair",
    quote:
      "We finally have an ATS that understands a resume the way a senior engineer would. Semantic matching caught candidates our keyword filters were silently rejecting.",
  },
  {
    name: "Sneha Kapoor",
    title: "Founder & CEO",
    company: "Loop Health",
    avatarSeed: "sneha-kapoor",
    quote:
      "The hiring confidence score and skill-gap analysis became the backbone of our interview loop. It's like having a staff engineer pre-screen every resume.",
  },
  {
    name: "Devansh Rao",
    title: "Director of People",
    company: "Northstar AI",
    avatarSeed: "devansh-rao",
    quote:
      "Beautiful product, real ML underneath. Our recruiters actually enjoy using AetherHire — that alone tells you everything about the UX quality.",
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: "Starter",
    price: "₹0",
    period: "/forever",
    description: "For small teams validating AI-powered hiring.",
    features: [
      "1 active job requisition",
      "Up to 50 resumes/mo",
      "Semantic ranking & scoring",
      "Basic analytics dashboard",
      "Email support",
    ],
    cta: "Start for free",
  },
  {
    name: "Growth",
    price: "₹24,999",
    period: "/month",
    description: "For scaling talent teams that need speed and depth.",
    features: [
      "10 active job requisitions",
      "Up to 2,500 resumes/mo",
      "AI explanations & interview questions",
      "Advanced analytics + export (CSV/Excel/PDF)",
      "Skill-gap & career progression analysis",
      "Priority support",
    ],
    highlighted: true,
    cta: "Start free trial",
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For organizations with high-volume, compliance-critical hiring.",
    features: [
      "Unlimited requisitions & resumes",
      "Custom LLM fine-tuning",
      "SOC2 + data residency controls",
      "SSO/SAML & admin console",
      "Dedicated success manager",
      "Custom SLAs",
    ],
    cta: "Talk to sales",
  },
];
