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
        className={`shrink-0 scale-125 object-contain ${className || "size-14"}`}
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
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/assets/logo-cicipin-samping.png"
      alt="Cicipin"
      className={`w-auto shrink-0 object-contain ${className || "h-14"}`}
    />
  );
}
