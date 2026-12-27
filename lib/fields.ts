/** Extra questions for each kind of property. Saved in listings.details. */
export type Field = { key: string; label: string; kind: "number" | "select" | "check" | "text" | "date"; options?: string[]; max?: number };

const floor: Field = { key: "floor", label: "Floor", kind: "number", max: 100 };
const kitchen: Field = { key: "kitchen", label: "Kitchen", kind: "select", options: ["Private", "Shared", "None"] };
const bathroom: Field = { key: "bathroom", label: "Bathroom", kind: "select", options: ["Private", "Shared"] };
const occupants: Field = { key: "occupants", label: "People living there now", kind: "number", max: 50 };
const rules: Field = { key: "rules", label: "House rules", kind: "text" };

const BY_TYPE: Record<string, Field[]> = {
  Room: [bathroom, kitchen, occupants, { key: "utilities", label: "Utilities included in rent", kind: "check" }, rules],
  Apartment: [{ key: "living_rooms", label: "Living rooms", kind: "number", max: 20 }, floor],
  House: [
    { key: "house_type", label: "House type", kind: "select", options: ["Villa", "Compound house", "Service quarter", "Townhouse"] },
    { key: "floors", label: "Number of floors", kind: "number", max: 20 },
    { key: "compound", label: "Private compound", kind: "check" },
  ],
  "Shared room": [{ key: "room_beds", label: "Beds in the room", kind: "number", max: 30 }, occupants, bathroom, kitchen, rules],
  Studio: [bathroom, kitchen, floor],
  Commercial: [
    { key: "use", label: "Commercial type", kind: "select", options: ["Office", "Shop", "Warehouse", "Restaurant", "Other"] },
    { key: "rooms", label: "Rooms", kind: "number", max: 200 }, floor,
    { key: "restrictions", label: "Usage restrictions", kind: "text" },
  ],
};
const COMMON: Field[] = [
  { key: "available_from", label: "Available from", kind: "date" },
  { key: "min_months", label: "Minimum stay (months)", kind: "number", max: 120 },
  { key: "deposit", label: "Deposit (ETB)", kind: "number", max: 100000000 },
];
export const fieldsFor = (type: string): Field[] => [...(BY_TYPE[type] ?? []), ...COMMON];

export type Details = Record<string, string | number | boolean>;

/** Keeps only the known questions for this type, with sensible values */
export function cleanDetails(type: string, get: (name: string) => string): Details {
  const out: Details = {};
  for (const f of fieldsFor(type)) {
    const raw = get(`d_${f.key}`).trim();
    if (!raw) continue;
    if (f.kind === "check") out[f.key] = true;
    else if (f.kind === "number") {
      const n = Number(raw);
      if (Number.isInteger(n) && n >= 0 && n <= (f.max ?? 1000)) out[f.key] = n;
    } else if (f.kind === "select") {
      if (f.options!.includes(raw)) out[f.key] = raw;
    } else if (f.kind === "date") {
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) out[f.key] = raw;
    } else out[f.key] = raw.slice(0, 500);
  }
  return out;
}
