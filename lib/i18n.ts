// Interface text. Add a language by adding one object with the same keys (Oromiffa can follow).
const en = {
  announce: "Now building for Ethiopia: list your property for free.",
  explore: "Explore", rooms: "Rooms", apartments: "Apartments", houses: "Houses", sharedRooms: "Shared rooms", studios: "Studios", commercial: "Commercial",
  home: "Home", saved: "Saved", messages: "Messages", dashboard: "Dashboard", admin: "Admin", account: "Account", search: "Search", menu: "Menu",
  login: "Log in", signup: "Register", logout: "Log out", list: "List your property", other: "አማርኛ",
  heroTitle: "Find a Home That Fits Perfectly",
  heroText: "Discover rooms, apartments and houses across Ethiopia. Find your next home with confidence.",
  exploreCta: "Explore Properties", city: "City", allCities: "All cities", category: "Property type", allTypes: "All types",
  minRent: "Minimum rent (ETB)", maxRent: "Maximum rent (ETB)",
  categories: "Browse by category", recent: "Recently added", viewAll: "View all", noHomes: "No homes listed yet. Be the first to list one.",
  cities: "Popular cities", homeCount: "home", homesCount: "homes",
  how: "How RentSpace works",
  how1: "Search", how1t: "Filter by city, type and rent, and compare homes on the map.",
  how2: "Contact", how2t: "Message the landlord on the site and arrange a viewing.",
  how3: "Agree", how3t: "See the home, then sign a written rental contract.",
  why: "Why RentSpace",
  why1: "Free to list", why1t: "Publishing a property costs nothing today.",
  why2: "Private messaging", why2t: "Your email address is not shown to other users.",
  why3: "Report problems", why3t: "Report a listing and an administrator can hide it.",
  ctaTitle: "Have a property to rent?", ctaText: "Add photos, set your monthly rent in birr and receive enquiries.",
  faq: "Frequently asked questions",
  q1: "Does RentSpace take payments?", a1: "Not yet. Do not send money through anyone claiming to collect it for RentSpace.",
  q2: "Are listings verified?", a2: "Not yet. Always see the home and check who the landlord is before paying.",
  q3: "Is it free?", a3: "Searching, messaging and listing are free today.",
  about: "About", howNav: "How it works", contact: "Contact", help: "Help", faqNav: "FAQ", safety: "Safety", guidelines: "Rental guidelines", privacy: "Privacy", terms: "Terms",
  company: "Company", support: "Support", footerText: "Find your space. Feel at home.",
  perMonth: "month", beds: "bed", baths: "bath", details: "View details",
};
export type Text = typeof en;

// Draft Amharic: have a fluent speaker review it before launch.
const am: Text = {
  announce: "ለኢትዮጵያ በመገንባት ላይ፦ ንብረትዎን በነጻ ይመዝግቡ።",
  explore: "ያስሱ", rooms: "ክፍሎች", apartments: "አፓርታማዎች", houses: "ቤቶች", sharedRooms: "የጋራ ክፍሎች", studios: "ስቱዲዮዎች", commercial: "የንግድ ቦታዎች",
  home: "መነሻ", saved: "የተቀመጡ", messages: "መልእክቶች", dashboard: "ዳሽቦርድ", admin: "አስተዳደር", account: "መለያ", search: "ፈልግ", menu: "ምናሌ",
  login: "ግባ", signup: "ተመዝገብ", logout: "ውጣ", list: "ንብረትዎን ይመዝግቡ", other: "English",
  heroTitle: "ለእርስዎ የሚስማማ ቤት ያግኙ",
  heroText: "በመላው ኢትዮጵያ ክፍሎችን፣ አፓርታማዎችን እና ቤቶችን ያግኙ።",
  exploreCta: "ንብረቶችን ያስሱ", city: "ከተማ", allCities: "ሁሉም ከተሞች", category: "የንብረት ዓይነት", allTypes: "ሁሉም ዓይነቶች",
  minRent: "ዝቅተኛ ኪራይ (ብር)", maxRent: "ከፍተኛ ኪራይ (ብር)",
  categories: "በምድብ ይፈልጉ", recent: "በቅርቡ የተጨመሩ", viewAll: "ሁሉንም ይመልከቱ", noHomes: "እስካሁን የተመዘገበ ቤት የለም። የመጀመሪያው ይሁኑ።",
  cities: "ታዋቂ ከተሞች", homeCount: "ቤት", homesCount: "ቤቶች",
  how: "RentSpace እንዴት ይሠራል",
  how1: "ይፈልጉ", how1t: "በከተማ፣ በዓይነት እና በኪራይ ዋጋ ይለዩ፤ በካርታ ያወዳድሩ።",
  how2: "ያነጋግሩ", how2t: "ለአከራዩ መልእክት ይላኩ እና ቤቱን ለማየት ቀጠሮ ይያዙ።",
  how3: "ይስማሙ", how3t: "ቤቱን ይመልከቱ፤ ከዚያም የጽሑፍ የኪራይ ውል ይፈርሙ።",
  why: "ለምን RentSpace",
  why1: "መመዝገብ ነጻ ነው", why1t: "ንብረት ማስተዋወቅ በአሁኑ ጊዜ ክፍያ የለውም።",
  why2: "የግል መልእክት", why2t: "የኢሜይል አድራሻዎ ለሌሎች አይታይም።",
  why3: "ችግር ያሳውቁ", why3t: "ማስታወቂያ ሪፖርት ካደረጉ አስተዳዳሪ ሊደብቀው ይችላል።",
  ctaTitle: "የሚያከራዩት ንብረት አለዎት?", ctaText: "ፎቶ ያክሉ፣ ወርሃዊ ኪራይዎን በብር ያስቀምጡ እና ጥያቄዎችን ይቀበሉ።",
  faq: "ተደጋጋሚ ጥያቄዎች",
  q1: "RentSpace ክፍያ ይቀበላል?", a1: "ገና አይደለም። በRentSpace ስም ገንዘብ እሰበስባለሁ ለሚል ሰው አይላኩ።",
  q2: "ማስታወቂያዎቹ የተረጋገጡ ናቸው?", a2: "ገና አይደለም። ከመክፈልዎ በፊት ቤቱን ይመልከቱ፤ አከራዩንም ያረጋግጡ።",
  q3: "ነጻ ነው?", a3: "መፈለግ፣ መልእክት መላክ እና መመዝገብ በአሁኑ ጊዜ ነጻ ነው።",
  about: "ስለ እኛ", howNav: "እንዴት ይሠራል", contact: "ያግኙን", help: "እርዳታ", faqNav: "ጥያቄዎች", safety: "ደህንነት", guidelines: "የኪራይ መመሪያ", privacy: "ግላዊነት", terms: "ውሎች",
  company: "ድርጅት", support: "ድጋፍ", footerText: "ቦታዎን ያግኙ። ቤትዎ ይሰማዎት።",
  perMonth: "በወር", beds: "መኝታ", baths: "መታጠቢያ", details: "ዝርዝር",
};
export const DICT = { en, am };
export type Locale = keyof typeof DICT;
export const typeLabel = (t: Text, type: string) =>
  ({ Room: t.rooms, Apartment: t.apartments, House: t.houses, "Shared room": t.sharedRooms, Studio: t.studios, Commercial: t.commercial })[type] ?? type;
