// The callmyapi mark: a yellow rounded square holding a black "send" glyph,
// next to a tight lowercase wordmark. Flat, no gradients — by design.
export function Logo({
  iconOnly = false,
  size = 22,
}: {
  iconOnly?: boolean;
  size?: number;
}) {
  const mark = (
    <span
      className="inline-flex items-center justify-center rounded-[7px] bg-accent shrink-0"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.32) }}
    >
      <svg
        width={size * 0.58}
        height={size * 0.58}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#1d1d1f"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M4 7l5 5-5 5" />
        <path d="M13 17h7" />
      </svg>
    </span>
  );

  if (iconOnly) return mark;

  return (
    <div className="flex items-center gap-2 select-none">
      {mark}
      <span className="text-[15px] font-semibold tracking-tight">
        callmyapi
      </span>
    </div>
  );
}
