"use client";

import { Suspense } from "react";
import { Spinner } from "@/components/business/ui";
import { DashboardClient } from "./dashboard-client";

export default function BusinessDashboardPage() {
  return (
    <main className="bg-gray-50 dark:bg-[#0f0f0f] text-gray-900 dark:text-gray-100 min-h-screen pt-20">
      <Suspense
        fallback={
          <div className="py-32 flex justify-center items-center gap-2 text-gray-500 dark:text-gray-400">
            <Spinner /> Loading…
          </div>
        }
      >
        <DashboardClient />
      </Suspense>
    </main>
  );
}
