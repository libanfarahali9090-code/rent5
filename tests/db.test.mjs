// Runs every migration in an in-memory Postgres and checks who can do what.
import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const db = new PGlite();
// Minimal stand-ins for the parts Supabase provides
await db.exec(`create role anon; create role authenticated; create role service_role;
create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('x.uid', true), '')::uuid$$;
create schema storage; create table storage.buckets(id text, name text, public bool, file_size_limit int, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql as $$select string_to_array(n, '/')$$;
grant usage on schema public, auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;`);

const [L, R, X, A] = [1, 2, 3, 4].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
const dir = new URL("../supabase/migrations/", import.meta.url);
const [first, ...rest] = fs.readdirSync(dir).sort();
await db.exec(fs.readFileSync(new URL(first, dir), "utf8"));
// People who signed up before the later migrations, one of them an admin
for (const u of [L, A]) await db.query(`insert into auth.users values($1, '{"name":"U"}')`, [u]);
await db.exec(`update profiles set is_admin = true where id = '${A}'`);
for (const f of rest) await db.exec(fs.readFileSync(new URL(f, dir), "utf8"));
for (const u of [R, X]) await db.query(`insert into auth.users values($1, '{"name":"U"}')`, [u]);

/** Runs SQL as a signed-in user (or a visitor) and returns the number of rows, or "DENIED" */
async function as(user, sql) {
  await db.exec(`reset role; set x.uid = '${user ?? ""}'; set role ${user ? "authenticated" : "anon"}`);
  try {
    const r = await db.query(sql);
    return r.rows.length || r.affectedRows || 0;
  } catch (e) {
    if (process.env.V) console.log(e.message);
    return "DENIED";
  }
}
const check = (name, user, sql, want) => test(name, async () => assert.equal(await as(user, sql), want));
const add = (title, extra = "") => `insert into listings(title,type,city,area,price,size${extra ? ",photos" : ""}) values('${title}','Apartment','Addis Ababa','Bole',25000,60${extra})`;
const photo = (owner) => `,'{https://abc.supabase.co/storage/v1/object/public/photos/${owner}/a1.jpg}'`;
const msg = (to, body) => `insert into messages(listing_id,renter_id,body) values(1,'${to}','${body}')`;
const count = (sql) => `select * from (${sql}) q`;

await check("landlord lists with own photo", L, add("Flat one", photo(L)), 1);
const review = (ok, why = "") => `select review_listing(1, ${ok}, '${why}', (select updated_at::text from listings where id = 1))`;
const status = (s) => `update listings set status = '${s}' where id = 1`;
const visible = (want, name) => check(name, null, "select * from listings", want);
await visible(0, "a draft is private");
await check("owner cannot publish without review", L, status("published"), "DENIED");
await check("published flag cannot be set", L, "update listings set published = true", "DENIED");
await check("cannot insert as already live", L, `insert into listings(title,type,city,area,price,size,status) values('Sneaky','Room','Adama','x',5000,10,'published')`, "DENIED");
await check("owner submits", L, status("pending"), 1);
await check("tenant cannot review", R, review(true), "DENIED");
await check("rejecting needs a reason", A, review(false), "DENIED");
await check("admin rejects", A, review(false, "Photos are unclear"), 1);
await check("owner reads the reason", L, "select * from listing_reviews", 1);
await check("others cannot read reviews", R, "select * from listing_reviews", 0);
await check("owner sends again", L, status("pending"), 1);
await check("a stale review is refused", A, "select review_listing(1, true, '', '2020-01-01')", "DENIED");
await check("admin approves", A, review(true), 1);
await visible(1, "visitor sees it");
await check("owner pauses", L, status("paused"), 1);
await visible(0, "paused is private");
await check("owner resumes without review", L, status("published"), 1);
await check("price change stays live", L, "update listings set price = 26000", 1);
await visible(1, "still visible after price change");
await check("rewriting the listing needs review", L, "update listings set description = 'new text'", 1);
await visible(0, "edited listing is hidden until reviewed");
await check("and cannot be resumed", L, status("published"), "DENIED");
await check("admin approves the edit", A, review(true), 1);
await check("visitor cannot list", null, add("Flat two"), "DENIED");
await check("someone else's photo is refused", L, add("Flat three", photo(R)), "DENIED");
await check("outside photo is refused", L, "update listings set photos = '{https://evil.example/x.jpg}'", "DENIED");
await check("large birr rent is allowed", L, "update listings set price = 500000", 1);
await check("public profile fields readable", null, "select id, name from profiles", 4);
await check("admin flag hidden", null, "select is_admin from profiles", "DENIED");
await check("new listing owner became landlord", L, `select * from user_roles where role = 'landlord'`, 1);
await check("new user got tenant role", R, "select * from user_roles", 1);
await check("cannot make yourself admin", R, `insert into user_roles values('${R}','admin')`, "DENIED");
await check("existing admin kept the role", A, count("select 1 where is_admin()"), 1);
await check("tenant is not admin", R, count("select 1 where is_admin()"), 0);
await check("booking is switched off", R, "insert into bookings(listing_id,move_in,move_out,reason) values(1,'2027-02-01','2027-06-01','study')", "DENIED");
await check("tenant messages landlord", R, msg(R, "hi"), 1);
await check("landlord replies", L, msg(R, "hello"), 1);
await check("landlord cannot cold-message", L, msg(X, "spam"), "DENIED");
const unread = "select * from notifications where link like '/messages/%' and not read";
await check("landlord is notified once", L, unread, 1);
await check("tenant is notified of the reply", R, unread, 1);
await check("others see no notifications", X, "select * from notifications", 0);
await check("notifications cannot be faked", R, `insert into notifications(user_id,body,link) values('${L}','x','https://evil.example')`, "DENIED");
await check("notification text cannot be changed", L, "update notifications set body = 'x'", "DENIED");
await check("owner was told of both decisions and the edit approval", L, "select * from notifications where link = '/listings/1'", 3);
await check("stranger cannot read messages", X, "select * from messages", 0);
await check("message time cannot be chosen", R, `insert into messages(listing_id,renter_id,body,created_at) values(1,'${R}','old','2020-01-01')`, "DENIED");
test("message rate limit", async () => {
  const results = [];
  for (let i = 0; i < 21; i++) results.push(await as(R, msg(R, "m" + i)));
  assert.equal(results.filter((r) => r === 1).length, 19); // one was already sent this minute
});
await check("tenant cannot add a neighbourhood", R, "insert into locations(city,area) values('Adama','Centre')", "DENIED");
await check("admin adds a neighbourhood", A, "insert into locations(city,area) values('Adama','Centre')", 1);
await check("admin disables it", A, "update locations set active = false where city = 'Adama'", 1);
await check("visitors do not see disabled ones", null, "select * from locations where city = 'Adama'", 0);
await check("tenant reports", R, "insert into reports(listing_id,reason) values(1,'looks wrong')", 1);
await check("tenant cannot read reports", R, "select * from reports", 0);
await check("tenant cannot dismiss", R, "delete from reports", 0);
await check("tenant cannot hide", R, "select set_blocked(1, true)", "DENIED");
await check("owner cannot unhide directly", L, "update listings set blocked = false", "DENIED");
await check("admin reads reports", A, "select * from reports", 1);
await check("admin dismisses", A, "delete from reports", 1);
await check("admin hides", A, "select set_blocked(1, true)", 1);
await check("hidden from visitors", null, "select * from listings", 0);
await check("daily listing limit: nine more", L, `insert into listings(title,type,city,area,price,size) select 'Flat '||g,'Room','Adama','x',5000,10 from generate_series(1,9) g`, 9);
await check("eleventh is refused", L, add("Flat eleven"), "DENIED");

// Management system (0005)
await check("tenant cannot change settings", R, "select save_setting('contact_phone','+251900000000')", "DENIED");
await check("admin changes a setting", A, "select save_setting('contact_phone','+251900000000')", 1);
await check("visitors read settings", null, "select * from site_settings", 1);
await check("settings cannot be written directly", R, "insert into site_settings values('announcement','x')", "DENIED");
await check("admin unhides for the next checks", A, "select set_blocked(1, false)", 1);
const theirs = `select * from listings where owner_id = '${L}'`;
await check("home is visible before blocking", null, theirs, 1);
await check("tenant cannot block people", R, `select suspend_user('${L}', true, '')`, "DENIED");
await check("admin cannot be blocked", A, `select suspend_user('${A}', true, '')`, "DENIED");
await check("admin blocks a user", A, `select suspend_user('${L}', true, 'spam')`, 1);
await check("their homes are hidden", null, theirs, 0);
await check("blocked user cannot edit", L, "update listings set price = 26000 where id = 1", "DENIED");
await check("blocked user cannot report", L, "insert into reports(listing_id,reason) values(1,'testing')", "DENIED");
await check("blocked user cannot unblock themselves", L, "delete from suspensions", "DENIED");
await check("admin unblocks", A, `select suspend_user('${L}', false, '')`, 1);
await check("homes come back", null, theirs, 1);
await check("tenant cannot give roles", R, `select set_role('${R}', 'admin', true)`, "DENIED");
await check("admin gives support", A, `select set_role('${X}', 'support', true)`, 1);
await check("support cannot give roles", X, `select set_role('${X}', 'admin', true)`, "DENIED");
await check("admin keeps their own role", A, `select set_role('${A}', 'admin', false)`, "DENIED");
await check("tenant cannot announce", R, "select broadcast('Hello all', '/')", "DENIED");
await check("announcements stay on this site", A, "select broadcast('Hello all', '//evil.example')", "DENIED");
await check("admin announces", A, "select broadcast('Hello all', '/properties')", 1);
await check("people receive it", X, "select * from notifications where body = 'Hello all'", 1);
await check("tenant cannot feature", R, "select set_featured(1, true)", "DENIED");
await check("admin features a live home", A, "select set_featured(1, true)", 1);
await check("visitors see featured", null, "select * from featured", 1);
await check("tenant cannot read the log", R, "select * from admin_log", 0);
await check("tenant cannot write the log", R, "select log_action('x','y')", "DENIED");
test("admin actions are recorded", async () => assert.ok((await as(A, "select * from admin_log")) >= 6));

// Control centre features
const [V, W] = [8, 9].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
test("set up members for support and verification checks", async () => {
  await db.exec("reset role; set x.uid = ''");
  for (const u of [V, W]) await db.query(`insert into auth.users values($1, '{"name":"N"}')`, [u]);
  await db.exec(`delete from suspensions; update listings set blocked = false, status = 'published', approved_at = now() where id = 1`);
});
await check("member asks for help", V, "insert into tickets(kind,subject,body) values('question','Help me','I am stuck')", 1);
await check("others cannot read it", W, "select * from tickets", 0);
await check("member cannot close or answer it", V, "update tickets set reply = 'x'", "DENIED");
await check("member cannot use the staff reply", W, "select answer_ticket((select max(id) from tickets), 'hello')", "DENIED");
await check("admin answers", A, "select answer_ticket((select max(id) from tickets), 'Here is how')", 1);
await check("member is told", V, "select * from notifications where link = '/support'", 1);
const rv = "insert into reviews(listing_id,rating,body) values(1,4,'Good visit')";
await check("no review without a conversation", V, rv, "DENIED");
await check("tenant who got a reply can review", R, rv, 1);
await check("only once", R, rv, "DENIED");
await check("owner cannot review own home", L, rv, "DENIED");
await check("owner cannot hide a review", L, "select hide_review((select max(id) from reviews), true)", "DENIED");
await check("admin hides it", A, "select hide_review((select max(id) from reviews), true)", 1);
await check("hidden from visitors", null, "select * from reviews", 0);
await check("author cannot delete to repost a hidden one", R, "delete from reviews", 0);
await check("member sends an identity photo", V, `insert into verifications(path) values('${V}/a.jpg')`, 1);
await check("cannot point at someone else's file", W, `insert into verifications(path) values('${V}/a.jpg')`, "DENIED");
await check("cannot approve oneself", W, `insert into verifications(path,status) values('${W}/a.jpg','approved')`, "DENIED");
await check("others cannot see the request", W, "select * from verifications", 0);
await check("member cannot review it", V, "select review_verification((select max(id) from verifications), true, '')", "DENIED");
await check("admin approves identity", A, "select review_verification((select max(id) from verifications), true, '')", 1);
await check("badge is public", null, `select 1 where is_verified('${V}')`, 1);
await check("private files are invisible to others", W, "select * from storage.objects where bucket_id = 'ids'", "DENIED");
await check("member cannot see enquiry activity", R, "select * from enquiry_stats()", "DENIED");
await check("admin sees activity", A, "select * from enquiry_stats()", 1);
await check("admin blocks a member", A, `select suspend_user('${W}', true, 'spam')`, 1);
await check("a blocked member cannot send identity photos", W, `insert into verifications(path) values('${W}/b.jpg')`, "DENIED");
await check("but can still ask for help", W, "insert into tickets(kind,subject,body) values('complaint','Why blocked','Please look')", 1);

// Payments (0007)
const buy = "select * from start_payment('featured', 1)";
await check("start clean", A, "select set_featured(1, false)", 1);
await check("nothing to pay before a price is set", L, buy, "DENIED");
await check("admin sets the featured price", A, "select save_setting('featured_price','500')", 1);
await check("a price must be a number", A, "select save_setting('featured_price','free')", "DENIED");
await check("only the owner can pay to feature", R, buy, "DENIED");
await check("owner starts a payment", L, buy, 1);
await check("others cannot see it", R, "select * from payments", 0);
await check("payer cannot mark it paid", L, "update payments set status = 'paid'", "DENIED");
await check("payer cannot confirm it themselves", L, "select complete_payment((select tx_ref from payments limit 1), 500, 'ETB')", "DENIED");
const confirm = async (amount, currency = "ETB") => {
  await db.exec("reset role");
  return (await db.query(`select complete_payment((select tx_ref from payments order by id limit 1), ${amount}, '${currency}') as ok`)).rows[0].ok;
};
test("too little money is refused", async () => assert.equal(await confirm(499), false));
test("another currency is refused", async () => assert.equal(await confirm(500, "USD"), false));
test("full payment is accepted, once", async () => {
  assert.equal(await confirm(500), true);
  assert.equal(await confirm(500), true);
  const { rows } = await db.query("select round(extract(epoch from expires_at - now()) / 86400) as days from featured where listing_id = 1");
  assert.equal(Number(rows[0].days), 30);
});
await check("admin sets a plan price", A, "select save_setting('plan_price','300')", 1);
await check("no plan, no new listing", L, add("Needs a plan"), "DENIED");
await check("admin can still list", A, add("Admin home"), 1);
await check("buy a plan", L, "select * from start_payment('plan', null)", 1);
test("paying gives the plan", async () => {
  await db.exec("reset role");
  await db.query("select complete_payment((select tx_ref from payments where kind = 'plan'), 300, 'ETB')");
  assert.equal((await db.query(`select * from plans where user_id = '${L}' and until > now()`)).rows.length, 1);
});
await check("empty price switches the plan off", A, "select save_setting('plan_price','')", 1);

// Deposits, agent earnings and promo banners (0008)
const deposit = (tenant) => `select record_deposit(1, '${tenant}', 5000)`;
const last = "(select max(id) from deposits)";
await check("only the owner records a deposit", R, deposit(R), "DENIED");
await check("not for someone who never wrote", L, deposit(W), "DENIED");
await check("owner records a deposit", L, deposit(R), 1);
await check("only one open deposit", L, deposit(R), "DENIED");
await check("others cannot see it", W, "select * from deposits", 0);
await check("nobody edits it directly", L, "update deposits set status = 'held'", "DENIED");
await check("owner cannot confirm for the tenant", L, `select answer_deposit(${last}, true, '')`, "DENIED");
await check("cannot return before it is confirmed", L, `select return_deposit(${last}, 5000, '')`, "DENIED");
await check("tenant confirms", R, `select answer_deposit(${last}, true, '')`, 1);
await check("cannot return more than paid", L, `select return_deposit(${last}, 6000, '')`, "DENIED");
await check("keeping part needs a reason", L, `select return_deposit(${last}, 4000, '')`, "DENIED");
await check("owner returns part", L, `select return_deposit(${last}, 4000, 'Broken window')`, 1);
await check("tenant disputes", R, `select answer_deposit(${last}, false, 'Window was already broken')`, 1);
await check("tenant cannot decide it", R, `select settle_dispute(${last}, 'Pay me')`, "DENIED");
await check("admin decides", A, `select settle_dispute(${last}, 'Return the full amount')`, 1);
await check("a new deposit is possible after settling", L, deposit(R), 1);
const share = (who) => `select add_share('${who}', 1, 700, 'Brought a tenant')`;
await check("only agents earn", A, share(V), "DENIED");
await check("admin makes an agent", A, `select set_role('${V}', 'agency', true)`, 1);
await check("member cannot add earnings", V, share(V), "DENIED");
await check("admin adds earnings", A, share(V), 1);
await check("agent sees them", V, "select * from agent_shares", 1);
await check("others do not", R, "select * from agent_shares", 0);
await check("agent cannot mark paid", V, "select close_share((select max(id) from agent_shares), true, 'x123')", "DENIED");
await check("paid needs a reference", A, "select close_share((select max(id) from agent_shares), true, '')", "DENIED");
await check("admin marks paid", A, "select close_share((select max(id) from agent_shares), true, 'FT123')", 1);
await check("only once", A, "select close_share((select max(id) from agent_shares), false, '')", "DENIED");
const promo = (link, from = "current_date - 1", to = "current_date + 5") => `insert into promos(title,link,starts,ends) values('Holiday offer','${link}',${from},${to})`;
await check("member cannot add a banner", R, promo("/properties"), "DENIED");
await check("admin adds a banner", A, promo("/properties"), 1);
await check("unsafe links are refused", A, promo("//evil.example"), "DENIED");
await check("script links are refused", A, promo("javascript:alert(1)"), "DENIED");
await check("admin schedules one for later", A, promo("/about", "current_date + 10", "current_date + 20"), 1);
await check("visitors see only running banners", null, "select * from promos", 1);
await check("admin sees all", A, "select * from promos", 2);
await check("member cannot delete", R, "delete from promos", 0);

// Idempotency keys (0009)
const k = "11111111-1111-1111-1111-111111111111";
test("a key is taken once, per person, and can be given back", async () => {
  const claim = async (u) => {
    await db.exec(`reset role; set x.uid = '${u}'; set role authenticated`);
    return (await db.query(`select claim_key('${k}') as ok`)).rows[0].ok;
  };
  assert.equal(await claim(R), true);
  assert.equal(await claim(R), false);
  await as(L, `select release_key('${k}')`);
  assert.equal(await claim(R), false, "someone else cannot free it");
  await as(R, `select release_key('${k}')`);
  assert.equal(await claim(R), true);
});
await check("keys cannot be read", R, "select * from request_keys", "DENIED");
await check("visitors cannot claim", null, `select claim_key('${k}')`, "DENIED");
