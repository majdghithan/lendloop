import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-[1.05rem] font-semibold tracking-tight">
      <Image src="/logo.svg" alt="" width={32} height={32} priority />
      LendLoop
    </Link>
  );
}
