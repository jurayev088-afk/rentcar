type FuelPillsProps = {
  labels: string[];
  className?: string;
};

export default function FuelPills({ labels, className = "" }: FuelPillsProps) {
  const items = labels.map((s) => s.trim()).filter(Boolean);
  if (!items.length) {
    return <span className="font-extrabold text-[#1f2d25]">—</span>;
  }
  return (
    <span className={`flex flex-wrap gap-1 ${className}`}>
      {items.map((label) => (
        <span
          key={label}
          className="inline-flex max-w-full items-center rounded-full bg-[#eaf6ef] px-2 py-0.5 text-[11px] font-extrabold leading-4 text-[#00863e] ring-1 ring-[#bfe0cb]"
        >
          {label}
        </span>
      ))}
    </span>
  );
}
