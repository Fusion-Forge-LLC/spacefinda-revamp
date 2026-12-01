import React, { Suspense } from "react";
import HomeHeader from "@/components/home/HomeHeader";
import Hero from "@/components/home/Hero";
import TrustSignals from "@/components/home/TrustSignals";
import HomeListings, { HomeListingsSkeleton } from "@/components/home/home-listings";
import ExpansionGrid from "@/components/home/ExpansionGrid";
import HowItWorks from "@/components/home/HowItWorks";
import HostCTA from "@/components/home/HostCTA";
import HeroHeader from "@/components/home/hero-header";
import Footer from "@/components/footer/footer";
import { Toaster } from "sonner";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#FEFEFE]">
      <HeroHeader />
      <TrustSignals />
      <Suspense fallback={<HomeListingsSkeleton />}>
        <HomeListings />
      </Suspense>
      <ExpansionGrid />
      <HowItWorks />
      <HostCTA />
      <Footer />
      <Toaster position="bottom-right" />
    </main>
  );
}
