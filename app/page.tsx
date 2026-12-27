import { ArrowRight, BedDouble, Building2, Flag, Home as HomeIcon, MapPin, MessageCircle, Search, ShieldCheck, Sofa, Store, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Cards from "@/components/Cards";
import Faq from "@/components/Faq";
import { typeLabel } from "@/lib/i18n";
import { getText } from "@/lib/locale";
import { server } from "@/lib/supabase-server";
import { CATEGORIES, CITIES, TYPES, type Listing } from "@/lib/types";

const ICONS = { Room: BedDouble, Apartment: Building2, House: HomeIcon, "Shared room": Users, Studio: Sofa, Commercial: Store };

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  // Old search links pointed at the home page
  const s = await searchParams;
  if (s.q || s.type || s.city) redirect(`/properties?${new URLSearchParams(s)}`);

  const { t, locale } = await getText();
  const db = await server();
  const open = () => db.from("listings").select("*").eq("published", true).eq("blocked", false);
  const [recent, cityRows] = await Promise.all([
    open().order("created_at", { ascending: false }).limit(6),
    db.from("listings").select("city").eq("published", true).eq("blocked", false).limit(1000),
  ]);
  if (recent.error) throw new Error(recent.error.message);
  const counts = new Map<string, number>();
  for (const r of (cityRows.data ?? []) as { city: string }[]) counts.set(r.city, (counts.get(r.city) ?? 0) + 1);
  const cities = [...CITIES].sort((a, b) => (counts.get(b.name) ?? 0) - (counts.get(a.name) ?? 0)).slice(0, 8);

  return (
    <>
      <section className="hx">
        <h1>{t.heroTitle}</h1>
        <p>{t.heroText}</p>
        <div className="ctas">
          <Link className="btn gold" href="/properties">{t.exploreCta} <ArrowRight /></Link>
          <Link className="btn alt" href="/listings/new">{t.list}</Link>
        </div>
      </section>
      <form id="search" action="/properties" className="search hx-search">
        <label><MapPin /><span>{t.city}<select name="city" defaultValue=""><option value="">{t.allCities}</option>{CITIES.map((c) => <option key={c.slug} value={c.name}>{locale === "am" ? c.am : c.name}</option>)}</select></span></label>
        <label><Building2 /><span>{t.category}<select name="type" defaultValue=""><option value="">{t.allTypes}</option>{TYPES.map((v) => <option key={v} value={v}>{typeLabel(t, v)}</option>)}</select></span></label>
        <label><Wallet /><span>{t.maxRent}<input name="max" type="number" min="1" placeholder="ETB" /></span></label>
        <button className="btn cta"><Search /> {t.search}</button>
      </form>

      <h2>{t.categories}</h2>
      <nav className="cats" aria-label={t.categories}>
        {CATEGORIES.map((c) => {
          const Icon = ICONS[c.type];
          return <Link key={c.slug} href={`/${c.slug}`}><i><Icon /></i>{typeLabel(t, c.type)}</Link>;
        })}
      </nav>

      <div className="row"><h2>{t.recent}</h2><Link href="/properties">{t.viewAll}</Link></div>
      <Cards items={(recent.data ?? []) as Listing[]} empty={<Link href="/listings/new">{t.noHomes}</Link>} />

      <h2>{t.cities}</h2>
      <div className="towns">
        {cities.map((c) => (
          <Link key={c.slug} href={`/ethiopia/${c.slug}`}>
            <b>{locale === "am" ? c.am : c.name}</b>
            <span>{counts.get(c.name) ?? 0} {counts.get(c.name) === 1 ? t.homeCount : t.homesCount}</span>
          </Link>
        ))}
      </div>

      <h2>{t.how}</h2>
      <section className="trust">
        <div className="box"><Search /><h3>1. {t.how1}</h3><p>{t.how1t}</p></div>
        <div className="box"><MessageCircle /><h3>2. {t.how2}</h3><p>{t.how2t}</p></div>
        <div className="box"><HomeIcon /><h3>3. {t.how3}</h3><p>{t.how3t}</p></div>
      </section>

      <h2>{t.why}</h2>
      <section className="trust">
        <div className="box"><Wallet /><h3>{t.why1}</h3><p>{t.why1t}</p></div>
        <div className="box"><ShieldCheck /><h3>{t.why2}</h3><p>{t.why2t}</p></div>
        <div className="box"><Flag /><h3>{t.why3}</h3><p>{t.why3t}</p></div>
      </section>

      <section className="promo">
        <div><h2>{t.ctaTitle}</h2><p>{t.ctaText}</p></div>
        <Link className="btn" href="/listings/new">{t.list} <ArrowRight /></Link>
      </section>

      <h2>{t.faq}</h2>
      <Faq t={t} />
    </>
  );
}
