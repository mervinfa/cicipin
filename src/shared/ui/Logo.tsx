export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-logo text-2xl font-extrabold leading-none tracking-tight text-fg ${className}`}
    >
      cicipin
    </span>
  );
}
