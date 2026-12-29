export type Deposit = {
  id: number; listing_id: number | null; home: string; landlord_id: string; tenant_id: string; amount: number; returned: number | null;
  status: string; deduction: string; dispute: string; decision: string; created_at: string;
  landlord: { name: string } | null; tenant: { name: string } | null;
};
export const DEPOSIT_COLUMNS = "*, landlord:profiles!deposits_landlord_id_fkey(name), tenant:profiles!deposits_tenant_id_fkey(name)";
export const DEPOSIT_STATUS: Record<string, string> = {
  waiting: "Waiting for tenant", held: "Held by landlord", returned: "Return to be confirmed", disputed: "In dispute", settled: "Closed",
};
