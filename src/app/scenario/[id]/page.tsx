import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { ScenarioViewer } from "@/components/ScenarioViewer";

export default function ScenarioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[55vh] max-w-4xl flex-col items-center justify-center px-4 py-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Loading saved scenario…
          </p>
        </div>
      }
    >
      <ScenarioViewer />
    </Suspense>
  );
}
