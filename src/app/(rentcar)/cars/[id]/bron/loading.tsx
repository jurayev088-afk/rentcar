export default function Loading() {
  return (
    <div className="rent-bron-shell flex flex-col overflow-hidden bg-white max-lg:fixed max-lg:inset-x-0 max-lg:top-[56px] max-lg:z-20 lg:relative lg:mx-auto lg:my-8 lg:rounded-3xl lg:border lg:border-[#e5e9e7]">
      <div className="border-b border-[#eef2f0] px-3 py-2">
        <div className="h-2.5 w-16 animate-pulse rounded bg-[#e8ecea]" />
        <div className="mt-1.5 h-4 w-40 animate-pulse rounded bg-[#eef2f0]" />
      </div>
      <div className="space-y-3 px-3 py-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <div className="h-2.5 w-14 animate-pulse rounded bg-[#e8ecea]" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-[#eef2f0]" />
          </div>
        ))}
      </div>
      <div className="mt-auto border-t border-[#eef2f0] px-3 py-2">
        <div className="h-10 w-full animate-pulse rounded-full bg-[#d8f0e2]" />
      </div>
    </div>
  );
}
