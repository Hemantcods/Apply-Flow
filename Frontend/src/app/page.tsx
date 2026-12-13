import type { Metadata } from "next";

import { Cta } from "@/components/landing/cta";
import { DashboardPreview } from "@/components/landing/dashboard-preview";
import { Features } from "@/components/landing/features";
import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingNavbar } from "@/components/landing/navbar";

export const metadata: Metadata = {
  title: "ApplyFlow — Every application, sent and accounted for",
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <LandingNavbar />
      <main className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <DashboardPreview />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
