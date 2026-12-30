import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import CategoryTiles from "@/components/CategoryTiles";
import { ViewTransition } from "react";
import IntentLink from "@/components/IntentLink";
import { blurStyle } from "@/lib/blur";
import HomeTop from "@/components/HomeTop";
import { typeLabel } from "@/lib/i18n";
import { getText } from "@/lib/locale";
import { settings } from "@/lib/settings";
import { server } from "@/lib/supabase-server";
import { CITIES, TYPES, money, type Listing } from "@/lib/types";
import "./home.css";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  // Old search links pointed at the home page
  const s = await searchParams;
  if (s.q || s.type || s.city) redirect(`/properties?${new URLSearchParams(s)}`);

  const { t, locale } = await getText();
  const db = await server();
  const open = () => db.from("listings").select("*").eq("published", true).eq("blocked", false);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  const [recent, picks, ads, places, site] = await Promise.all([
    open().order("created_at", { ascending: false }).limit(7),
    // Chosen by an administrator; empty until migration 0005 has been run
    db.from("featured").select("*").order("created_at", { ascending: false }).limit(100),
    // Empty until migration 0008 has been run
    db.from("promos").select("*").lte("starts", today).gte("ends", today).order("id", { ascending: false }).limit(3),
    db.from("listings").select("id,title,price,lat,lng").eq("published", true).eq("blocked", false).not("lat", "is", null).limit(200),
    settings(),
  ]);
  if (recent.error) throw new Error(recent.error.message);
  // Paid places run out; ones an administrator added have no end date
  const ids = (picks.data ?? []).filter((p) => !p.expires_at || new Date(p.expires_at) > new Date()).slice(0, 24).map((p) => p.listing_id as number);
  const featured = ids.length ? ((await open().in("id", ids)).data ?? []) as Listing[] : [];
  // Featured homes come first, in the order the administrator added them (newest first)
  featured.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const [first, ...rest] = [...featured, ...((recent.data ?? []) as Listing[]).filter((l) => !featured.some((f) => f.id === l.id))];

  const card = (h: Listing) => (
    <>
      {h.photos[0] && <ViewTransition name={`photo-${h.id}`}><img src={h.photos[0]} alt="" loading={h === first ? undefined : "lazy"} style={blurStyle(h.photos[0])} /></ViewTransition>}
      <span><small>{h.area}, {h.city}</small><b>{h.title}</b><strong>{money(h.price, locale)} <small>/ {t.perMonth}</small></strong></span>
    </>
  );

  // The newest advert made by an administrator takes the big banner; without one it invites owners
  const [ad, ...others] = ads.data ?? [];

  return (
    <div className="showcase">
      <HomeTop pins={places.data ?? []} search={t.search} hint={`${t.city} · ${t.category} · ETB`} show={t.showMap} hide={t.hideMap}>
        <form action="/properties">
          <label>{t.city}<select name="city" defaultValue=""><option value="">{t.allCities}</option>{CITIES.map((c) => <option key={c.slug} value={c.name}>{locale === "am" ? c.am : c.name}</option>)}</select></label>
          <label>{t.category}<select name="type" defaultValue=""><option value="">{t.allTypes}</option>{TYPES.map((v) => <option key={v} value={v}>{typeLabel(t, v)}</option>)}</select></label>
          <label>{t.maxRent}<input name="max" type="number" min="1" placeholder="ETB" /></label>
          <button><Search /> {t.search}</button>
        </form>
      </HomeTop>
      {/* The picture does the selling; one small label says what the promotion is */}
      <a className="big" href={ad?.link ?? "/listings/new"}>
        <img src={ad?.image || "/hero.jpg"} alt="" fetchPriority="high" />
        <span>
          <span>
            <b>{ad?.title ?? t.list}</b>
            {/* "Free" is only said while no listing plan is charged */}
            <small>{ad ? ad.body : site.plan_price ? t.ctaText : t.freeNote}</small>
          </span>
          <i><ArrowUpRight /></i>
        </span>
      </a>
      {/* The heading stays for screen readers and search engines */}
      <h1 className="sr">{t.heroTitle}</h1>
      <CategoryTiles t={t} />
      {first ? <IntentLink className="lead" href={`/listings/${first.id}`}>{card(first)}</IntentLink> : (
        <Link className="lead" href="/listings/new"><img src="/hero.jpg" alt="" /><span><b>{t.noHomes}</b></span></Link>
      )}
      {others.map((a) => (
        <a className="advert" key={a.id} href={a.link}>
          {a.image && <img src={a.image} alt="" loading="lazy" />}
          <span><b>{a.title}</b>{a.body && <small>{a.body}</small>}</span>
        </a>
      ))}
      {rest.length > 0 && <div className="wall">{rest.map((h) => <IntentLink key={h.id} href={`/listings/${h.id}`}>{card(h)}</IntentLink>)}</div>}
      <Link className="more" href="/properties">{t.viewAll} <ArrowUpRight /></Link>
      {ad && <Link className="offer" href="/listings/new">{t.ctaTitle}<b>{t.list}</b></Link>}
    </div>
  );
}
