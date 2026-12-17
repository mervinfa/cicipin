export function Logo({
  className = "",
  variant = "inline",
}: {
  className?: string;
  variant?: "inline" | "full" | "icon";
}) {
  if (variant === "icon") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/assets/logo_cicipin.png"
        alt="Cicipin"
        className={`shrink-0 object-contain ${className || "size-14"}`}
      />
    );
  }

  if (variant === "full") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/assets/logo_cicipin_tulisan.png"
        alt="Cicipin"
        className={`w-auto shrink-0 object-contain ${className || "h-24"}`}
      />
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/logo_cicipin.png"
        alt=""
        aria-hidden="true"
        className="size-11 shrink-0 object-contain"
      />
      <span className="font-logo text-3xl font-extrabold leading-none tracking-tight text-fg">
        cicipin
      </span>
    </span>
  );
}
