// PROTOTYPE: three different home pages on the real data, shown with /?variant=A, B or C. Not for main.
import { ArrowUpRight, MapPin, Plus, Search } from "lucide-react";
import Link from "next/link";
import { typeLabel, type Locale, type Text } from "@/lib/i18n";
import { CATEGORIES, CITIES, TYPES, money, type Listing } from "@/lib/types";
import "./variants.css";

export type Data = { t: Text; locale: Locale; homes: Listing[]; found: { city: string; type: string }[] };
export const NAMES = { A: "Finder", B: "Showcase", C: "City by city" };

const Photo = ({ h }: { h: Listing }) => (h.photos[0] ? <img src={h.photos[0]} alt="" loading="lazy" /> : <span className="pnoimg" />);
const Empty = ({ t }: { t: Text }) => <Link className="pempty" href="/listings/new">{t.noHomes}</Link>;

function SearchForm({ t, locale }: { t: Text; locale: Locale }) {
  return (
    <form action="/properties" className="psearch">
      <label><span>{t.city}</span><select name="city" defaultValue=""><option value="">{t.allCities}</option>{CITIES.map((c) => <option key={c.slug} value={c.name}>{locale === "am" ? c.am : c.name}</option>)}</select></label>
      <label><span>{t.category}</span><select name="type" defaultValue=""><option value="">{t.allTypes}</option>{TYPES.map((v) => <option key={v} value={v}>{typeLabel(t, v)}</option>)}</select></label>
      <label><span>{t.maxRent}</span><input name="max" type="number" min="1" placeholder="ETB" /></label>
      <button><Search /> {t.search}</button>
    </form>
  );
}

/** Search is the page: no banner, a compact list you can scan quickly */
export function VariantA({ t, locale, homes, found }: Data) {
  return (
    <div className="pa">
      <h1>{t.heroTitle}</h1>
      <SearchForm t={t} locale={locale} />
      <nav className="pa-types" aria-label={t.categories}>
        {CATEGORIES.map((c) => <Link key={c.slug} href={`/${c.slug}`}>{typeLabel(t, c.type)}<b>{found.filter((f) => f.type === c.type).length}</b></Link>)}
      </nav>
      <div className="phead"><h2>{t.recent}</h2><Link href="/properties">{t.viewAll}</Link></div>
      {homes.length === 0 && <Empty t={t} />}
      <ul className="pa-list">
        {homes.map((h) => (
          <li key={h.id}><Link href={`/listings/${h.id}`}>
            <Photo h={h} />
            <span><strong>{money(h.price, locale)}<small> / {t.perMonth}</small></strong><b>{h.title}</b><small><MapPin /> {h.area}, {h.city}</small></span>
          </Link></li>
        ))}
      </ul>
      <Link className="pa-post" href="/listings/new"><Plus /> {t.list}</Link>
    </div>
  );
}

/** One home at a time, the photo does the selling */
export function VariantB({ t, locale, homes }: Data) {
  const [first, ...rest] = homes;
  const over = (h: Listing) => <span><small>{h.area}, {h.city}</small><b>{h.title}</b><strong>{money(h.price, locale)} <small>/ {t.perMonth}</small></strong></span>;
  return (
    <div className="pb">
      <Link className="pb-lead" href={first ? `/listings/${first.id}` : "/listings/new"}>
        {first ? <Photo h={first} /> : <img src="/hero.jpg" alt="" />}
        {first ? over(first) : <span><b>{t.noHomes}</b></span>}
      </Link>
      <h1>{t.heroTitle}</h1>
      <details className="pb-find"><summary><Search /> {t.search}</summary><SearchForm t={t} locale={locale} /></details>
      <div className="pb-wall">
        {rest.map((h) => <Link key={h.id} href={`/listings/${h.id}`}><Photo h={h} />{over(h)}</Link>)}
      </div>
      <Link className="pb-all" href="/properties">{t.viewAll} <ArrowUpRight /></Link>
    </div>
  );
}

/** Organised by place: choose your city, see its homes */
export function VariantC({ t, locale, homes, found }: Data) {
  const count = (city: string) => found.filter((f) => f.city === city).length;
  const busy = CITIES.filter((c) => count(c.name) > 0).sort((a, b) => count(b.name) - count(a.name));
  const quiet = CITIES.filter((c) => count(c.name) === 0);
  return (
    <div className="pc">
      <h1>{t.heroTitle}</h1>
      <SearchForm t={t} locale={locale} />
      {busy.length === 0 && <Empty t={t} />}
      {busy.map((c) => (
        <section key={c.slug}>
          <div className="pc-city">
            <h2><span lang="am">{c.am}</span>{c.name}</h2>
            <Link href={`/ethiopia/${c.slug}`}>{count(c.name)} {count(c.name) === 1 ? t.homeCount : t.homesCount} <ArrowUpRight /></Link>
          </div>
          <div className="pc-row">
            {homes.filter((h) => h.city === c.name).map((h) => (
              <Link key={h.id} href={`/listings/${h.id}`}><Photo h={h} /><b>{money(h.price, locale)}</b><span>{h.title}</span><small>{h.area}</small></Link>
            ))}
          </div>
        </section>
      ))}
      <h2 className="pc-more">{t.cities}</h2>
      <ul className="pc-index">
        {quiet.map((c) => <li key={c.slug}><Link href={`/ethiopia/${c.slug}`}><span lang="am">{c.am}</span>{c.name}</Link></li>)}
      </ul>
      <Link className="pc-post" href="/listings/new">{t.ctaTitle} <b>{t.list}</b></Link>
    </div>
  );
}
