export const TYPES = ["Room", "Apartment", "House", "Shared room", "Studio", "Commercial"] as const;
export const AMENITIES = ["Furnished", "Wi-Fi", "Water", "Electricity", "Kitchen", "Parking", "Security", "Balcony", "Garden", "Pets allowed", "Heating", "AC"] as const;

/** Online booking stays off until the legal rules for contracts and advance payments are confirmed */
export const BOOKING_ENABLED = false;

export const CATEGORIES = [
  { slug: "rooms", type: "Room", image: "room" },
  { slug: "apartments", type: "Apartment", image: "apartment" },
  { slug: "houses", type: "House", image: "house" },
  { slug: "shared-rooms", type: "Shared room", image: "shared" },
  { slug: "studios", type: "Studio", image: "studio" },
  { slug: "commercial", type: "Commercial", image: "commercial" },
] as const;

// Cities live here (each has a page and a map centre). Neighbourhoods are in the locations table.
export const CITIES: { slug: string; name: string; am: string; center: [number, number]; areas: string[] }[] = [
  { slug: "addis-ababa", name: "Addis Ababa", am: "አዲስ አበባ", center: [38.7578, 9.0054], areas: ["Bole", "Kazanchis", "Sarbet", "CMC", "Ayat", "Old Airport", "Piassa", "Megenagna"] },
  { slug: "bishoftu", name: "Bishoftu", am: "ቢሾፍቱ", center: [38.9785, 8.7523], areas: [] },
  { slug: "adama", name: "Adama", am: "አዳማ", center: [39.2675, 8.5414], areas: [] },
  { slug: "hawassa", name: "Hawassa", am: "ሀዋሳ", center: [38.4763, 7.0504], areas: [] },
  { slug: "dire-dawa", name: "Dire Dawa", am: "ድሬዳዋ", center: [41.8661, 9.5931], areas: [] },
  { slug: "bahir-dar", name: "Bahir Dar", am: "ባሕር ዳር", center: [37.3909, 11.5742], areas: [] },
  { slug: "mekelle", name: "Mekelle", am: "መቀሌ", center: [39.4753, 13.4967], areas: [] },
  { slug: "gondar", name: "Gondar", am: "ጎንደር", center: [37.4667, 12.6000], areas: [] },
  { slug: "jimma", name: "Jimma", am: "ጅማ", center: [36.8344, 7.6738], areas: [] },
  { slug: "shashamane", name: "Shashamane", am: "ሻሸመኔ", center: [38.5986, 7.2000], areas: [] },
  { slug: "dessie", name: "Dessie", am: "ደሴ", center: [39.6333, 11.1333], areas: [] },
  { slug: "harar", name: "Harar", am: "ሐረር", center: [42.1184, 9.3126], areas: [] },
  { slug: "debre-markos", name: "Debre Markos", am: "ደብረ ማርቆስ", center: [37.7283, 10.3500], areas: [] },
];
export const CENTER: [number, number] = CITIES[0].center; // lng, lat

export const money = (n: number, locale: string = "en") =>
  locale === "am" ? `${n.toLocaleString("en")} ብር` : `ETB ${n.toLocaleString("en")}`;

export type Listing = {
  id: number; owner_id: string; title: string; type: string; city: string; area: string;
  price: number; beds: number; baths: number; size: number; description: string;
  amenities: string[]; photos: string[]; lat: number | null; lng: number | null;
  reference_index: string; registry_number: string; published: boolean; blocked: boolean;
  status: string; details: Record<string, string | number | boolean>; rejection_reason: string; updated_at: string;
};
export type Booking = {
  id: number; listing_id: number; renter_id: string; move_in: string; move_out: string;
  reason: string; status: "requested" | "approved" | "declined" | "cancelled";
  listings: { title: string; owner_id: string; area: string; city: string; photos: string[] } | null; profiles: { name: string } | null;
};
export type Message = {
  id: number; listing_id: number; renter_id: string; sender_id: string; body: string; created_at: string;
  listings?: { title: string } | null; profiles?: { name: string } | null;
};
