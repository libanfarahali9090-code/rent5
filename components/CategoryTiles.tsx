import { BedDouble, Building2, House, Sofa, Store, Users } from "lucide-react";
import Link from "next/link";
import type { Text } from "@/lib/i18n";

export default function CategoryTiles({ t }: { t: Text }) {
  return (
    <nav className="fcats" aria-label={t.categories}>
      {([["/rooms", t.rooms, BedDouble], ["/apartments", t.apartments, Building2], ["/houses", t.houses, House],
        ["/shared-rooms", t.sharedRooms, Users], ["/studios", t.studios, Sofa], ["/commercial", t.commercial, Store]] as const)
        .map(([href, label, Icon]) => <Link key={href} href={href}><Icon />{label}</Link>)}
    </nav>
  );
}
