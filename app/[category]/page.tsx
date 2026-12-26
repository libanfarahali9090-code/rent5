import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Explore, { type Query } from "@/components/Explore";
import { typeLabel } from "@/lib/i18n";
import { getText } from "@/lib/locale";
import { CATEGORIES } from "@/lib/types";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<Query> };
const find = async (params: Props["params"]) => { const { category } = await params; return CATEGORIES.find((c) => c.slug === category); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  if (!c) return {};
  const name = c.type === "Commercial" ? "Commercial space" : `${c.type}s`;
  return { title: `${name} for rent in Ethiopia`, description: `${name} for rent in Ethiopian cities.`, alternates: { canonical: `/${c.slug}` } };
}

export default async function Page({ params, searchParams }: Props) {
  const c = await find(params);
  if (!c) notFound();
  const { t } = await getText();
  return <Explore s={await searchParams} path={`/${c.slug}`} title={typeLabel(t, c.type)} fixedType={c.type} />;
}
