import type { ReactNode } from "react";

export default function BodyM({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-svh pt-16 bg-slate-100/80 dark:bg-[#0b0d12]">
      {children}
    </main>
  );
}