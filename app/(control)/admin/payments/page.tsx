import PageHead from "@/components/PageHead";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Payments and marketing" };

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHead title="Needs setup" group="Finance" note="These cannot work yet, so no figures are shown." />
      <div className="box stack">
        <h2>Money: transactions, deposits, refunds, commissions, payouts, subscriptions and discounts</h2>
        <p>Nothing can take or send money yet. You first need:</p>
        <ul><li>A registered business with its licence and tax number (TIN)</li><li>A merchant account with an Ethiopian payment provider, such as Chapa or Telebirr</li><li>Rules for deposits, refunds and commission, checked by a lawyer</li></ul>
      </div>
      <div className="box stack">
        <h2>Marketing campaigns</h2>
        <p>Emails or SMS need a sending service and members’ permission. Until then you can use Notifications to reach members on the site.</p>
      </div>
    </>
  );
}
