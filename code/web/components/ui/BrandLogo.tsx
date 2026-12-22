import Image from "next/image";

export function BrandLogo({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return <Image src="/assets/images/logo.png" alt="GlamSync" width={274} height={60} priority={priority} className={`h-auto ${className}`} />;
}
