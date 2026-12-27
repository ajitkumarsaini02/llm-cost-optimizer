import { WorkloadForm } from "@/components/WorkloadForm";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section aria-labelledby="workload-heading" className="space-y-2">
        <h1 id="workload-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Configure Multi-Line LLM Workloads
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 sm:text-base">
          Add your production or planned LLM workloads below. Changes are saved automatically in your
          browser and evaluated deterministically without double-counting optimization levers.
        </p>
      </section>

      <WorkloadForm />
    </div>
  );
}
