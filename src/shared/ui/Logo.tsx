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
        src="/assets/logo_cicipin.png"
        alt="Cicipin"
        className={`shrink-0 object-contain ${className || "size-12"}`}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/assets/logo_cicipin_tulisan.png"
      alt="Cicipin"
      className={`w-auto shrink-0 object-contain ${className || "h-11"}`}
    />
  );
}
