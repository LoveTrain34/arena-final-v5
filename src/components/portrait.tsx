export function Portrait({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      className={`aspect-square w-full rounded-xl object-cover ${className}`}
    />
  );
}
