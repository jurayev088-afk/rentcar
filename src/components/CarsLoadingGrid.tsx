export default function CarsLoadingGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-[16px] border border-[#e8ecea] bg-white shadow-[0_6px_18px_rgba(16,37,26,0.06)]"
        >
          {/* Mobile skeleton */}
          <div className="flex gap-2.5 p-2.5 sm:hidden">
            <div className="w-[42%] shrink-0">
              <div className="cars-skel aspect-[4/3] animate-pulse rounded-[12px]" />
              <div className="cars-skel mt-1.5 h-3 w-24 animate-pulse rounded" />
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <div className="cars-skel h-3.5 w-4/5 animate-pulse rounded" />
              <div className="cars-skel h-2.5 w-1/2 animate-pulse rounded" />
              <div className="cars-skel mt-1 h-3 w-full animate-pulse rounded" />
              <div className="cars-skel h-3 w-full animate-pulse rounded" />
              <div className="mt-auto flex justify-end gap-1.5 pt-2">
                <div className="cars-skel h-9 w-9 animate-pulse rounded-full" />
                <div className="cars-skel-btn h-9 w-24 animate-pulse rounded-full" />
              </div>
            </div>
          </div>

          {/* Desktop skeleton */}
          <div className="hidden sm:block">
            <div className="cars-skel aspect-[16/10] animate-pulse" />
            <div className="space-y-2.5 px-3.5 py-3">
              <div className="cars-skel h-3.5 w-4/5 animate-pulse rounded" />
              <div className="cars-skel h-2.5 w-1/2 animate-pulse rounded" />
              <div className="flex gap-2 border-b border-[#eef2f0] pb-2">
                <div className="cars-skel h-3 flex-1 animate-pulse rounded" />
                <div className="cars-skel h-3 flex-1 animate-pulse rounded" />
                <div className="cars-skel h-3 flex-1 animate-pulse rounded" />
              </div>
              <div className="flex justify-between gap-2">
                <div className="cars-skel h-8 w-1/2 animate-pulse rounded" />
                <div className="cars-skel h-8 w-1/2 animate-pulse rounded" />
              </div>
              <div className="flex gap-2 pt-0.5">
                <div className="cars-skel h-10 w-10 animate-pulse rounded-full" />
                <div className="cars-skel-btn h-10 flex-1 animate-pulse rounded-[12px]" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
