export const STATUS: Record<string, [label: string, style: string]> = {
  draft: ["Draft", "requested"], pending: ["Waiting for review", "requested"], published: ["Live", "approved"],
  rejected: ["Not approved", "declined"], paused: ["Paused", "cancelled"], unavailable: ["Unavailable", "cancelled"],
  archived: ["Archived", "cancelled"],
};
export function State({ h }: { h: { status: string; blocked: boolean } }) {
  const [label, style] = h.blocked ? ["Hidden by admin", "hidden"] : (STATUS[h.status] ?? STATUS.draft);
  return <span className={`status ${style}`}>{label}</span>;
}
