export function BrandMark({
  className = "h-6 w-6",
  color = "#5a31b2",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="4" width="24" height="24" rx="7" fill={color} />
      <path
        d="M11 10.5H16.5C19.5376 10.5 22 12.9624 22 16C22 19.0376 19.5376 21.5 16.5 21.5H11V10.5Z"
        stroke="white"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="15.7" cy="16" r="1.8" fill="white" />
    </svg>
  );
}

export function BrandLogo({
  theme = "light",
}: {
  theme?: "light" | "dark";
}) {
  const isDark = theme === "dark";
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <BrandMark className="h-6 w-6" color={isDark ? "#7c52d6" : "#5a31b2"} />
      <span
        className={`text-[1.15rem] font-semibold tracking-[-0.04em] ${
          isDark ? "text-white" : "text-[#0b0b0b]"
        }`}
      >
        deptage
      </span>
    </span>
  );
}
