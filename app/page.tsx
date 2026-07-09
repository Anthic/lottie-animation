"use client";

import dynamic from "next/dynamic";

// Load the player showcase dynamically to bypass server-side rendering issues
const LottieShowcase = dynamic(() => import("@/components/LottieShowcase"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white">
      <div className="w-12 h-12 rounded-full border-4 border-violet-500/25 border-t-violet-500 animate-spin"></div>
      <p className="mt-4 text-xs font-semibold text-zinc-455 animate-pulse tracking-wider">
        LOADING VIEWER...
      </p>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="w-screen h-screen overflow-hidden bg-white flex items-center justify-center">
      <LottieShowcase />
    </main>
  );
}
