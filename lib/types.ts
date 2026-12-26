export const TYPES = ["Room", "Apartment", "House", "Shared room", "Studio", "Commercial"] as const;
export const AMENITIES = ["Wi-Fi", "AC", "Heating", "Kitchen", "Parking", "Garden", "Balcony", "Pets allowed"] as const;
export const CITY = "Valencia";
export const CENTER: [number, number] = [-0.3763, 39.4699]; // lng, lat
export const eur = (n: number) => "€" + n.toLocaleString("en");

export type Listing = {
  id: number; owner_id: string; title: string; type: string; city: string; area: string;
  price: number; beds: number; baths: number; size: number; description: string;
  amenities: string[]; photos: string[]; lat: number | null; lng: number | null;
  reference_index: string; registry_number: string; published: boolean; blocked: boolean;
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
