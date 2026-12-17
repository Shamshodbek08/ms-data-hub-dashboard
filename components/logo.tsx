export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-12 w-12 text-lg" : "h-9 w-9 text-sm";
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${box} flex shrink-0 items-center justify-center rounded-xl bg-brand-700 font-semibold tracking-tight text-white`}
        aria-hidden
      >
        MS
      </div>
      <div className="leading-tight">
        <div className={size === "lg" ? "text-xl font-semibold" : "text-sm font-semibold"}>MS Data Hub</div>
        <div className="text-xs text-stone-500">Muslim Society, HKUSTSU</div>
      </div>
    </div>
  );
}
