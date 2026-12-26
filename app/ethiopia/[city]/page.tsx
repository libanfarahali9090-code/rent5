import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Explore, { type Query } from "@/components/Explore";
import { getText } from "@/lib/locale";
import { CITIES } from "@/lib/types";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<Query> };
const find = async (params: Props["params"]) => { const { city } = await params; return CITIES.find((c) => c.slug === city); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  return c ? { title: `Homes for rent in ${c.name}`, description: `Rooms, apartments, houses and commercial space for rent in ${c.name}, Ethiopia.`, alternates: { canonical: `/ethiopia/${c.slug}` } } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const c = await find(params);
  if (!c) notFound();
  const { locale } = await getText();
  return <Explore s={await searchParams} path={`/ethiopia/${c.slug}`} fixedCity={c}
    title={locale === "am" ? c.am : `Homes for rent in ${c.name}`} intro={`Browse properties listed by landlords in ${c.name}.`} />;
}
