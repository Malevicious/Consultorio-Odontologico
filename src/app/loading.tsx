import { SkeletonTable } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <SkeletonTable rows={6} />
    </div>
  );
}
