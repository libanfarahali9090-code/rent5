// Runs every migration in an in-memory Postgres and checks who can do what.
import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const db = new PGlite();
// Minimal stand-ins for the parts Supabase provides
await db.exec(`create role anon; create role authenticated;
create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('x.uid', true), '')::uuid$$;
create schema storage; create table storage.buckets(id text, name text, public bool, file_size_limit int, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text); alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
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

// Control centre features
const [V, W] = [5, 6].map((n) => `00000000-0000-0000-0000-00000000000${n}`);
test("set up members for control centre checks", async () => {
  await db.exec("reset role; set x.uid = ''");
  for (const u of [V, W]) await db.query(`insert into auth.users values($1, '{"name":"N"}')`, [u]);
  await db.exec(`update listings set blocked = false, status = 'published', approved_at = now() where id = 1`);
});
await check("member cannot feature", R, "select set_featured(1, true)", "DENIED");
await check("owner cannot set featured directly", L, "update listings set featured = true", "DENIED");
await check("admin features a live home", A, "select set_featured(1, true)", 1);
await check("member cannot read the audit log", R, "select * from audit_log", 0);
await check("admin reads the audit log", A, "select * from audit_log where action = 'Featured listing'", 1);
await check("audit log cannot be written", A, "insert into audit_log(action) values('x')", "DENIED");
await check("log function is not callable", R, "select log_action('x','y')", "DENIED");
await check("member cannot change website text", R, "insert into site_settings values('announce_en','hacked')", "DENIED");
await check("admin changes website text", A, "insert into site_settings values('announce_en','Hello')", 1);
await check("visitors read it", null, "select * from site_settings", 1);
await check("member cannot broadcast", R, "select broadcast('Hello all', '/', 'all')", "DENIED");
await check("outside links are refused", A, "select broadcast('Hello all', '//evil.example', 'all')", "DENIED");
await check("admin broadcasts", A, "select broadcast('Hello all', '/properties', 'all')", 1);
await check("member receives it", V, "select * from notifications where body = 'Hello all'", 1);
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
await check("member cannot make themselves admin", V, `insert into user_roles(user_id,role) values('${V}','admin')`, "DENIED");
await check("admin adds support", A, `insert into user_roles(user_id,role) values('${W}','support')`, 1);
await check("admin cannot remove own admin role", A, `delete from user_roles where user_id = '${A}' and role = 'admin'`, "DENIED");
await check("admin removes support", A, `delete from user_roles where user_id = '${W}' and role = 'support'`, 1);
