export function Logo({
  className = "",
  variant = "full",
}: {
  className?: string;
  variant?: "full" | "icon";
}) {
  if (variant === "icon") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/assets/logo-icon.svg"
        alt="Cicipin"
        className={`size-10 shrink-0 ${className}`}
      />
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/logo-icon.svg"
        alt=""
        aria-hidden="true"
        className="size-8 shrink-0"
      />
      <span className="font-logo text-2xl font-extrabold leading-none tracking-tight text-fg">
        cicipin
      </span>
    </span>
  );
}
