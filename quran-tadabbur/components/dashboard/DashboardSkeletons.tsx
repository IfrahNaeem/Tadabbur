import { cn } from "@/lib/utils";

export function SectionSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-2xl bg-cream-dark/60", className)} />
  );
}

export function WelcomeHeaderSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <SectionSkeleton className="h-9 w-64" />
      <SectionSkeleton className="h-5 w-80" />
      <SectionSkeleton className="h-5 w-72" />
      <div className="flex flex-wrap gap-3 pt-2">
        <SectionSkeleton className="h-8 w-40 rounded-full" />
        <SectionSkeleton className="h-8 w-36 rounded-full" />
        <SectionSkeleton className="h-8 w-40 rounded-full" />
      </div>
    </div>
  );
}

export function DailyVerseSkeleton() {
  return (
    <SectionSkeleton className="h-64 w-full rounded-2xl" />
  );
}

export function ReadingPlanSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <SectionSkeleton className="h-6 w-56" />
      <SectionSkeleton className="h-3 w-full rounded-full" />
      <SectionSkeleton className="h-11 w-40 rounded-xl" />
      <div className="flex flex-wrap gap-1.5 pt-2">
        {Array.from({ length: 114 }).map((_, i) => (
          <SectionSkeleton key={i} className="h-3 w-3 rounded-full" />
        ))}
      </div>
    </div>
  );
}

export function DailyAdhkarSkeleton() {
  return <SectionSkeleton className="h-44 w-full rounded-2xl" />;
}

export function DailyIbadahSkeleton() {
  return <SectionSkeleton className="h-48 w-full rounded-2xl" />;
}

export function DailyWirdSkeleton() {
  return <SectionSkeleton className="h-56 w-full rounded-2xl" />;
}

export function RecentActivitySkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <SectionSkeleton className="h-6 w-40" />
      {Array.from({ length: 3 }).map((_, i) => (
        <SectionSkeleton key={i} className="h-24 w-full rounded-xl" />
      ))}
    </div>
  );
}
