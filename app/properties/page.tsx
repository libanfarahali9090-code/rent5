import Explore, { type Query } from "@/components/Explore";

export const metadata = { title: "Explore properties", description: "Rooms, apartments, houses and commercial space for rent across Ethiopia.", alternates: { canonical: "/properties" } };
export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  return <Explore s={await searchParams} path="/properties" title="Explore properties" />;
}
