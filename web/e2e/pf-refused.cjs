// PF-R (22 Dec 2026): the paper book's reads that the server refuses over data on screen, each checked so it fails on main
// before PF-R and passes with it (section 10, FOLLOW-1's: on main before FOLLOW-1, 72bcf88; section 11, FOLLOW-2's: on main before FOLLOW-2, 8181770). A refused re-read of the book (pf_get), the list of books (pf_list) or the form's facts
// (pf_form), with a fresh answer on screen and no kept copy, said nothing: no line on the page and no part in the bar, so the
// page kept figures the server had not refreshed (a note saved and the book's re-read refused showed the notes as before
// it); for those, since STALE-1, only a kept copy the server then refused said so. ORDERS' list (pf_orders) had its "Not
// updated" line over a fresh answer since STALE-1, but no part in the bar (PF-R's review). Now the bar gives the
// refusal's reason with the answer's time, as a panel's (useApi's DB-R2b), and the book and the list of books say "Not
// updated: … It is as of its last read." / "… The list is as of its last read." with RETRY, as ORDERS' list did (1, 2, 3, 4:
// PF-R1). A refused paper read waited for RETRY or its own turn, five refreshes: it now asks again at each of the app's
// refreshes (none while it is on its way), and where another part the server refused is answered (refusalOver), as a panel
// does, and, as a panel, not at the connection's return, which says nothing of a refusal (NET-2b) (5, 6: PF-R2). And one order's read that answers it cancelled is its state in WORKING ORDERS too, as a cancel's answer is:
// a cancel whose answer was lost, then a read of the list refused, left the order WORKING with a live CANCEL beside its
// drawer saying CANCELLED, and on a phone back from its page; where no order's page is open, the lost cancel's line ("This
// page shows the order's state once the server answers") is kept at the next refresh after the server serves the list
// again, where the list waited five refreshes (7: PF-R3, the second with PF-R2). The book's line over a fresh answer, coming
// over WORKING ORDERS, starts their hold as the book's other lines do (8: PF-R1; the review of PF-R, 22 Dec 2026: the page
// drew the line with ORDERS told nothing of it, and every check above still passed). A deleted book's 404 takes the list's
// kept copy only where it has the book's row (the form's goes, as on main): the list's answer at the book's turn, already without it, that lands before the 404 stays,
// where it went too and ALL PORTFOLIOS said "could not be read" offline until the list's next turn (10: FOLLOW-1, 23 Dec
// 2026; on main too). And a list's answer read before the deletion, the book's row in it, that lands after the 404 is not
// kept: it was, and drew the deleted book offline until the list's next turn (11: FOLLOW-2, 23 Dec 2026; on main too).
// Run from web/:  node e2e/run.cjs pf-refused   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes } = require("./harness.cjs");
const LIVE = "http://localhost:5181/orrery-market-monitor/";
const PF = require("./pf-net5.json");
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const DB_UNREAD = "the Monitor's database could not be read", NO_SUCH = "No such paper portfolio in your account.";
const H = { "access-control-allow-origin": "*" };
const send = (r, status, body) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(body) }).catch(() => {});
const DESK = ["desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, ""], PHONE = ["phone", { ...devices["iPhone 13"] }, "?phone=new"];
// a time as the page writes one ("22 Dec 07:51 SGT"), the bar's database sentence with it, and a moment so written
const STAMP = "\\d{1,2} [A-Z][a-z]{2} \\d\\d:\\d\\d SGT";
const DB_BAR = new RegExp(`^The Monitor's database could not be read\\. Data from ${STAMP}\\.$`);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], p2 = (n) => String(n).padStart(2, "0");
const sgt = (ms) => { const d = new Date(ms + 8 * 3600e3); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())} SGT`; };
const stampOf = (s) => (s ?? "").match(new RegExp(STAMP))?.[0] ?? null;
// the bar dates the answer on screen: a minute from `from` to `to` (the read asked, and its answer drawn)
const datedIn = (bar, from, to) => { const ok = new Set([sgt(to)]); for (let t = from; t < to; t += 30e3) ok.add(sgt(t)); return ok.has(stampOf(bar)); };
const q2 = (s) => (s == null ? "none" : `"${s}"`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms, step = 100) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(step); } return !!(await f()); };
const go = (p, h) => p.evaluate((h) => { location.hash = h; }, h);
const fresh = async (b, opts) => {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p);
  return { ctx, p, errs };
};
// the paper book's stand-in: how each read is answered now, `st.get` (the book), `st.lst` (the list of books), `st.form` (the
// form's facts), `st.list` (ORDERS' list) and `st.one` (one order): "ok", "500" (the database's words), "404" (no such book:
// FOLLOW-1), or [ms, either] after a wait; `st.off`: no request answered; `st.asked`: the reads asked, by action (health's
// among them, which harness.cjs answers), `st.at`: when each was last answered, and `st.seq`: each answer, in order; the orders `st.ids` (newest first), working until cancelled; a
// cancel is made, then its answer lost where `st.lose` says so (`st.afterLose` then runs); a note is taken, `st.afterNote`
// then runs
const base = PF.pf_orders.orders[0];
const ord = (id, at) => ({ ...base, id, symbol: ["7203.T", "6758.T", "9984.T"][(id - 1) % 3], state: at ? "cancelled" : "working", cancelledAt: at ?? null });
const KEY = { pf_get: "get", pf_list: "lst", pf_form: "form", pf_orders: "list" };
const book = async (p, st) => {
  Object.assign(st, { asked: {}, at: {}, cancels: [], done: {}, ids: st.ids ?? [1] });
  const after = async (w) => { if (Array.isArray(w)) { await sleep(w[0]); return w[1]; } return w; };
  await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()), a = u.searchParams.get("action"), get = r.request().method() === "GET";
    if (get) st.asked[a] = (st.asked[a] ?? 0) + 1;
    if (st.off) return r.abort("internetdisconnected").catch(() => {});   // (a route's answer is given whatever the context's offline says)
    const answer = async (w, body) => { const how = await after(w); (st.seq = st.seq ?? []).push(`${a} ${how === "500" || how === "404" ? how : 200}`);
      if (how === "500") return send(r, 500, { error: DB_UNREAD }); if (how === "404") return send(r, 404, { error: NO_SUCH }); st.at[a] = Date.now(); return send(r, 200, body); };
    if (KEY[a] && get) return answer(st[KEY[a]] ?? "ok", a === "pf_orders" ? { ...PF.pf_orders, orders: st.ids.map((i) => ord(i, st.done[i])) } : a === "pf_list" && st.lstBody ? st.lstBody : PF[a]);   // (`st.lstBody`: the list's own answer, PF-R's re-check)
    if (a === "pf_order" && get) { const id = Number(u.searchParams.get("order"));
      return answer(st.one ?? "ok", { ...PF.pf_order, order: ord(id, st.done[id]), events: [...PF.pf_order.events, ...(st.done[id] ? [{ kind: "cancelled", by: "account", at: st.done[id] }] : [])] }); }
    if (a === "pf_note_add") { st.afterNote?.(); return send(r, 200, {}); }
    if (a === "pf_order_cancel") { let id = null; try { id = Number(JSON.parse(r.request().postData() || "{}").order); } catch {} st.cancels.push(id);
      if (!st.done[id]) st.done[id] = new Date().toISOString();
      if (st.lose) { st.lose = false; st.afterLose?.(); return r.abort("connectionreset").catch(() => {}); }   // (made, its answer lost)
      return send(r, 200, { order: ord(id, st.done[id]) }); }
    return r.fallback(); });
};
const look = (p) => p.evaluate(() => { const t = (s) => document.querySelector(s)?.textContent.replace(/\s+/g, " ").trim() ?? null;
  return { stale: t("#pf-stale"), kept: t("#pf-kept"), retry: !!document.querySelector("#pf-stale button.pf-link"), oStale: t("#pf-orders-stale"), formErr: t("#pf-form-error"), readErr: t("#pf-read-error"), bar: t("#netbar"),
    offline: [...document.querySelectorAll("p")].filter((e) => /^\s*Offline\b/.test(e.textContent)).length };
});
// the app's refresh, as at its minute (App.tsx: the connection's "online" asks for one at once): `n` of them, each waited for
const refresh = async (p, st, n = 1) => { for (let i = 0; i < n; i++) { const h = st.asked.health ?? 0; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await until(() => (st.asked.health ?? 0) > h, 3000, 20); await sleep(250); } };
const BOOK_FRESH = /^Not updated: this portfolio could not be read again \(the Monitor's database could not be read\)\. It is as of its last read\. RETRY$/;
const LIST_FRESH = /^Not updated: your paper portfolios could not be read again \(the Monitor's database could not be read\)\. The list is as of its last read\. RETRY$/;
const ORDERS_FRESH = /^Not updated: your orders could not be read again \(the Monitor's database could not be read\)\. The list is as of its last read\. RETRY$/;
const BOOK_KEPT = new RegExp(`^Not updated: this portfolio could not be read again \\(the Monitor's database could not be read\\)\\. It is what this device last read, as of ${STAMP}\\. RETRY$`);
// where a point is on screen, and what a press there lands on (as e2e/stale-review.cjs)
const centre = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }, sel);
const underAt = (p, at) => p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return "nothing"; const c = e.closest(".pf-cancel"); if (c) return `order ${c.getAttribute("data-cancel")}'s CANCEL, ${c.disabled ? "held" : "live"}`; const o = e.closest("[data-order]"); return o ? `order ${o.getAttribute("data-order")}'s row` : e.tagName.toLowerCase(); }, [at.x, at.y]);
const cancelSel = (layout, id) => (layout === "desktop" ? `#pf-working tr[data-order='${id}'] .pf-cancel` : `#pf-working .pfp-order[data-order='${id}'] .pf-cancel`);

(async () => { const b = await chromium.launch();
  // 1 (PF-R1) the book's page read, a note saved, and the book's re-read refused: "Not updated" over it, and the bar
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[1 the book's page: a note saved, the book's re-read refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = {}; await book(p, st);
    const t0 = Date.now(); await p.goto(LIVE + q + `#portfolio/${PF.id}`, { waitUntil: "networkidle" });
    const read = await p.waitForSelector("#pf-overview", { timeout: 10000 }).then(() => true, () => false); const t1 = Date.now(); await sleep(600);
    const l0 = await look(p);
    st.afterNote = () => { st.get = "500"; st.lst = "500"; };
    await p.fill("#pf-note-box", "Cut the hedge ratio to 0.5"); await p.click("#pf-note-save");
    const said = await until(async () => (await look(p)).stale != null && DB_BAR.test((await look(p)).bar ?? ""), 6000); const l1 = await look(p);
    ck(`the book read (${read}; no line ${l0.stale == null && l0.kept == null}, no bar ${l0.bar == null}), a note saved and the book's re-read refused (500): ${q2(l1.stale)}${l1.retry ? "" : " (no RETRY)"}, no "Offline" line (${l1.offline}), and the bar ${q2(l1.bar)}, dated as the book's answer (${sgt(t0)} to ${sgt(t1)})`,
      read && l0.stale == null && l0.kept == null && l0.bar == null && said && BOOK_FRESH.test(l1.stale ?? "") && l1.retry && l1.kept == null && l1.offline === 0 && DB_BAR.test(l1.bar ?? "") && datedIn(l1.bar, t0, t1) && errs.length === 0, { l0, l1, errs });
    await ctx.close();
  }

  // 2 (PF-R1) the list of books read, then its re-read at its turn (the fifth refresh) refused
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[2 the list of books: its re-read at its turn refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = {}; await book(p, st);
    const t0 = Date.now(); await p.goto(LIVE + q + "#portfolio/all", { waitUntil: "networkidle" });
    const read = await until(async () => (await p.$("#pf-list")) != null, 10000); const t1 = Date.now(), rows0 = await p.$$eval("#pf-list [data-book]", (e) => e.length);
    st.lst = "500"; const n0 = st.asked.pf_list ?? 0;
    await refresh(p, st, 5);
    const said = await until(async () => (await look(p)).stale != null, 4000); await sleep(300); const l1 = await look(p), rows1 = await p.$$eval("#pf-list [data-book]", (e) => e.length);
    // (on a phone the line stands where the title does, 12 px under what is above it, at the book line's 13.5 px: PF-R's review)
    const geo = await p.evaluate(() => { const e = document.querySelector("#pf-stale"), h = document.querySelector(".mp-ttl h1"); if (!e || !h) return null; const cs = getComputedStyle(e);
      return { left: Math.round(e.getBoundingClientRect().left), titleLeft: Math.round(h.getBoundingClientRect().left), mt: cs.marginTop, font: cs.fontSize }; });
    const placed = layout === "desktop" || (!!geo && geo.left === geo.titleLeft && geo.mt === "12px" && geo.font === "13.5px");
    ck(`the list of ${rows0} books read (${read}), five refreshes on its re-read refused (500; asked ${(st.asked.pf_list ?? 0) - n0} time(s)): its ${rows1} rows under ${q2(l1.stale)}${l1.retry ? "" : " (no RETRY)"}, and the bar ${q2(l1.bar)}, dated as the list's answer (${sgt(t0)} to ${sgt(t1)})${layout === "desktop" ? "" : `; the line at ${geo?.left} px (the title at ${geo?.titleLeft}), ${geo?.mt} above it, ${geo?.font}`}`,
      read && rows0 === 3 && (st.asked.pf_list ?? 0) - n0 === 1 && said && rows1 === rows0 && LIST_FRESH.test(l1.stale ?? "") && l1.retry && l1.kept == null && DB_BAR.test(l1.bar ?? "") && datedIn(l1.bar, t0, t1) && placed && errs.length === 0, { l1, rows1, geo, errs });
    await ctx.close();
  }

  // 3 (PF-R1) NEW PAPER PORTFOLIO: the form's facts read, then their re-read at its turn refused: the form stays, the bar says so
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[3 the new portfolio's form: its facts' re-read at its turn refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = {}; await book(p, st);
    const t0 = Date.now(); await p.goto(LIVE + q + "#portfolio/new", { waitUntil: "networkidle" });
    const read = await until(async () => (await p.$("#pf-name")) != null, 10000); const t1 = Date.now();
    st.form = "500"; const n0 = st.asked.pf_form ?? 0;
    await refresh(p, st, 5);
    const said = await until(async () => DB_BAR.test((await look(p)).bar ?? ""), 4000); const l1 = await look(p), form = (await p.$("#pf-name")) != null;
    ck(`the form read (${read}), five refreshes on its facts' re-read refused (500; asked ${(st.asked.pf_form ?? 0) - n0} time(s)): the form still drawn (${form}; ${q2(l1.formErr)}), and the bar ${q2(l1.bar)}, dated as the facts' answer (${sgt(t0)} to ${sgt(t1)})`,
      read && (st.asked.pf_form ?? 0) - n0 === 1 && said && form && l1.formErr == null && DB_BAR.test(l1.bar ?? "") && datedIn(l1.bar, t0, t1) && errs.length === 0, { l1, errs });
    await ctx.close();
  }

  // 4 (PF-R1) ORDERS: a cancel answered and the list's re-read refused: its "Not updated" line, and now the bar too
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[4 ORDERS: a cancel answered, the list's re-read refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    const t0 = Date.now(); await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); const t1 = Date.now(); await sleep(800);
    st.list = "500"; await p.click(cancelSel(layout, 2));
    const said = await until(async () => (await look(p)).oStale != null, 6000); await sleep(300); const l1 = await look(p);
    ck(`orders 2 and 1 read (${shown}), CANCEL of order 2 answered and the list's re-read refused (500): ${q2(l1.oStale)}, and the bar ${q2(l1.bar)}, dated as the list's answer (${sgt(t0)} to ${sgt(t1)})`,
      shown && said && ORDERS_FRESH.test(l1.oStale ?? "") && DB_BAR.test(l1.bar ?? "") && datedIn(l1.bar, t0, t1) && st.cancels.join() === "2" && errs.length === 0, { l1, errs });
    await ctx.close();
  }

  // 5 (PF-R2) a refused read asks again at the app's next refresh, once while it is on its way: the book kept on this device,
  // read again with the connection back and refused, then the server serving again
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[5 the book's refused read, asked again at the next refresh, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = {}; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}`, { waitUntil: "networkidle" });
    const read = await p.waitForSelector("#pf-overview", { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    // the connection lost, the page opened again: what this device last read, under "Offline"
    st.off = true; await ctx.setOffline(true);
    await go(p, "#news"); await sleep(600); await go(p, `#portfolio/${PF.id}`);
    const k = await until(async () => (await look(p)).kept != null, 8000);
    // the connection back (the page asks again at its "online"), and the server refuses the book's read
    st.get = "500"; st.lst = "500"; st.off = false; await ctx.setOffline(false);
    const refused = await until(async () => BOOK_KEPT.test((await look(p)).stale ?? "") && DB_BAR.test((await look(p)).bar ?? ""), 6000); await sleep(400);
    // the server serves again, the book's answer 1.5 s away: one refresh, and another 0.4 s on while that read is on its way
    st.get = [1500, "ok"]; st.lst = "ok"; const n0 = st.asked.pf_get ?? 0;
    await refresh(p, st, 1); await sleep(150); const n1 = (st.asked.pf_get ?? 0) - n0;
    await refresh(p, st, 1); const n2 = (st.asked.pf_get ?? 0) - n0;
    const gone = await until(async () => { const l = await look(p); return l.stale == null && l.bar == null; }, 4000); const l1 = await look(p), n3 = (st.asked.pf_get ?? 0) - n0;
    ck(`the book read (${read}), drawn again with no connection (${k}), the connection back and its read refused (${refused}); the server serving again: the next refresh asks for the book ${n1} time(s), a refresh while that read is on its way ${n2 - n1}, and once it is answered the line and the bar go (${gone}: ${q2(l1.stale)}, bar ${q2(l1.bar)}; asked ${n3} time(s) in all)`,
      read && k && refused && n1 === 1 && n2 === 1 && n3 === 1 && gone && errs.length === 0, { n1, n2, n3, l1, errs });
    await ctx.close();
  }

  // 5 (PF-R2, NET-2b's rule kept) a refused read is not asked again at the connection's return, which says nothing of a
  // refusal: a cancel's answer lost (no answer) and ORDERS' list then answered is such a return, with no refresh; the next
  // refresh asks for it
  { const [layout, opts, q] = DESK;
    console.log(`\n[5 the book's refused read, not asked again at the connection's return, asked at the next refresh, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    st.off = true; await ctx.setOffline(true);
    await go(p, "#news"); await sleep(600); await go(p, `#portfolio/${PF.id}/orders`);
    const k = await until(async () => (await look(p)).kept != null, 8000);
    st.get = "500"; st.lst = "500"; st.off = false; await ctx.setOffline(false);
    const refused = await until(async () => BOOK_KEPT.test((await look(p)).stale ?? ""), 6000); await sleep(1500);   // (past the hold the line starts)
    // the server serves the book again; CANCEL of order 2 made, its answer lost; ORDERS' list read again and answered
    st.get = "ok"; st.lst = "ok"; st.lose = true; const n0 = st.asked.pf_get ?? 0, h0 = st.asked.health ?? 0, a0 = st.at.pf_orders ?? 0;
    await p.click(cancelSel(layout, 2));
    const back = await until(() => (st.at.pf_orders ?? 0) > a0, 4000); await sleep(1200);
    const n1 = (st.asked.pf_get ?? 0) - n0, h1 = (st.asked.health ?? 0) - h0, l1 = await look(p);
    await refresh(p, st, 1);
    const gone = await until(async () => { const l = await look(p); return l.stale == null && l.bar == null; }, 4000); const n2 = (st.asked.pf_get ?? 0) - n0, l2 = await look(p);
    ck(`the book read (${shown}), drawn again with no connection (${k}), the connection back and its read refused (${refused}); the server serving again, a cancel's answer lost and ORDERS' list answered after it (${back}), a return of the connection with no refresh (${h1} health read(s)): the book asked again ${n1} time(s), its line ${l1.stale ? "still drawn" : "gone"}; then the next refresh asks for it (${n2 - n1}) and the line and the bar go (${gone}: ${q2(l2.stale)}, bar ${q2(l2.bar)})`,
      shown && k && refused && back && h1 === 0 && n1 === 0 && BOOK_KEPT.test(l1.stale ?? "") && n2 === 1 && gone && errs.length === 0, { n1, n2, h1, l1, l2, errs });
    await ctx.close(); }

  // 6 (PF-R2) a refused read asks again where another part the server refused is answered: the book's and ORDERS' list
  // refused, the server serving again, and ORDERS' RETRY pressed: the book is asked again with no refresh
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[6 the book's refused read, asked again as ORDERS' refused list is answered, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [1] }; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel(layout, 1)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    st.off = true; await ctx.setOffline(true);
    await go(p, "#news"); await sleep(600); await go(p, `#portfolio/${PF.id}/orders`);
    const k = await until(async () => (await look(p)).kept != null, 8000);
    st.get = "500"; st.lst = "500"; st.list = "500"; st.off = false; await ctx.setOffline(false);
    const refused = await until(async () => { const l = await look(p); return BOOK_KEPT.test(l.stale ?? "") && l.oStale != null; }, 6000); await sleep(1500);
    st.get = "ok"; st.lst = "ok"; st.list = "ok"; const n0 = st.asked.pf_get ?? 0, h0 = st.asked.health ?? 0;
    await p.click("#pf-orders-stale .pf-link");
    const gone = await until(async () => { const l = await look(p); return l.stale == null && l.oStale == null && l.bar == null; }, 4000); const l1 = await look(p);
    const n1 = (st.asked.pf_get ?? 0) - n0, h1 = (st.asked.health ?? 0) - h0;
    ck(`the book and ORDERS' list read (${shown}), drawn again with no connection (${k}), the connection back and both refused (${refused}); the server serving again and ORDERS' RETRY pressed: the book asked again ${n1} time(s) with no refresh (${h1} health read(s)), and both lines and the bar go (${gone}: ${q2(l1.stale)}, ${q2(l1.oStale)}, bar ${q2(l1.bar)})`,
      shown && k && refused && n1 === 1 && h1 === 0 && gone && errs.length === 0, { n1, h1, l1, errs });
    await ctx.close();
  }

  // 7 (PF-R3) a cancel made by the server, its answer lost, the list's re-read refused, and the order's own read answering it
  // cancelled: the order leaves WORKING ORDERS as its own read says (a computer's drawer beside the lists; a phone back from
  // the order's page)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[7 a cancel's answer lost, the list's read refused, the order's own read CANCELLED, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#pf-working [data-order]")].map((e) => `${e.getAttribute("data-order")}${e.querySelector(".pf-cancel:not([disabled])") ? " live" : ""}`).join(", "));
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders/2`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector("#pf-o-cancel:not([disabled])", { timeout: 10000 }).then(() => true, () => false); await sleep(1300);
    st.lose = true; st.afterLose = () => { st.list = "500"; st.one = "ok"; };
    await p.click("#pf-o-cancel");
    const one = await until(() => p.evaluate(() => /CANCELLED/.test(document.body.innerText) && !document.querySelector("#pf-o-cancel")), 6000); await sleep(400);
    const stale = (await look(p)).oStale;
    if (layout !== "desktop") { await p.click("#pf-o-back"); await until(async () => (await p.$("#pf-working, .pfp-none")) != null, 4000); }
    await sleep(1500);   // (past the hold a row leaving starts)
    const w = await rows(), log = await p.evaluate((desk) => [...document.querySelectorAll(desk ? "#pf-log tr[data-order]" : "#pf-log .pfp-order")].map((e) => `${e.getAttribute("data-order")} ${/CANCELLED|Cancelled/.test(e.textContent) ? "cancelled" : "working"}`).join(", "), layout === "desktop");
    ck(`orders 2 and 1 working, ${layout === "desktop" ? "order 2's drawer open" : "order 2's page"}; CANCEL there made by the server and its answer lost, the list's re-read refused (${q2(stale)}) and the order's own read answering CANCELLED (${one}): ${layout === "desktop" ? "beside the drawer" : "back on the lists"}, WORKING ORDERS ${w ? `holds ${w}` : "holds nothing"}, the order log ${log}; cancels sent ${st.cancels.join(", ")}`,
      shown && one && ORDERS_FRESH.test(stale ?? "") && w === "1 live" && log === "2 cancelled, 1 working" && st.cancels.join() === "2" && errs.length === 0, { w, log, stale, errs });
    await ctx.close();
  }
  // 7 (PF-R3 with PF-R2) the lists alone, no order's own read: the lost cancel's line ("This page shows the order's state once
  // the server answers") is kept at the app's next refresh after the server serves the list again, where the list waited
  // for RETRY or its own turn, five refreshes
  { const [layout, opts, q] = DESK;
    console.log(`\n[7 a cancel's answer lost, the list's read refused, then served at the next refresh, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#pf-working [data-order]")].map((e) => e.getAttribute("data-order")).join(", "));
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(1300);
    st.lose = true; st.afterLose = () => { st.list = "500"; };
    await p.click(cancelSel(layout, 2));
    const lost = await until(async () => (await look(p)).oStale != null && /^No answer from the server: the cancel may not have been made\./.test((await p.textContent("#pf-orders-msg").catch(() => "")) ?? ""), 6000); await sleep(1500);
    const w0 = await rows();
    st.list = "ok"; const o0 = st.asked.pf_orders ?? 0;
    await refresh(p, st, 1);
    const read = await until(async () => (await rows()) === "1" && (await look(p)).oStale == null, 4000); const w1 = await rows(), l1 = await look(p);
    ck(`orders 2 and 1 working (${shown}), CANCEL of order 2 made by the server, its answer lost and the list's re-read refused (${lost}): WORKING ORDERS ${w0}; the server serving the list again, the app's next refresh reads it (${(st.asked.pf_orders ?? 0) - o0} time(s)): WORKING ORDERS ${w1 || "empty"}, "Not updated" ${l1.oStale == null ? "gone" : "still drawn"}, the bar ${q2(l1.bar)}`,
      shown && lost && w0 === "2, 1" && (st.asked.pf_orders ?? 0) - o0 === 1 && read && w1 === "1" && l1.oStale == null && l1.bar == null && st.cancels.join() === "2" && errs.length === 0, { w0, w1, l1, errs });
    await ctx.close(); }

  // 8 (PF-R1) WORKING ORDERS' hold (1.2 s) starts too when the book's line over a fresh answer comes over the lists, as for
  // the book's other lines: the book's re-read at its turn refused 1.5 s after it is asked, ORDERS' list asked with it and
  // answered at once; a press meant for order 2's CANCEL just as the line comes cancels no order
  { const [layout, opts, q] = DESK;
    console.log(`\n[8 WORKING ORDERS: the book's line over a fresh answer, coming under a press, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [3, 2, 1] }; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(1200);
    await p.$eval(cancelSel(layout, 2), (e) => e.scrollIntoView({ block: "center" })); await sleep(300);
    const at = await centre(p, cancelSel(layout, 2)), u0 = await underAt(p, at);
    st.get = [1500, "500"]; const g0 = st.asked.pf_get ?? 0, o0 = st.asked.pf_orders ?? 0;
    for (let i = 0; i < 8 && (st.asked.pf_get ?? 0) === g0; i++) await refresh(p, st, 1);
    const turn = (st.asked.pf_get ?? 0) - g0, listed = (st.asked.pf_orders ?? 0) - o0;
    const line = await until(async () => (await p.$("#pf-stale")) != null, 4000, 20), u1 = await underAt(p, at), s1 = (await look(p)).stale;
    await sleep(100); await p.mouse.click(at.x, at.y); await sleep(1300);
    ck(`orders 3, 2 and 1 working under the book read fresh (${u0} under the press); at the book's turn (asked ${turn} time(s), ORDERS' list ${listed}, answered at once) its re-read refused 1.5 s on: ${line ? `${q2(s1)} comes over the lists and puts ${u1} under the press` : "no line comes"}; a press there 0.1 s later cancels no order (cancels sent: ${st.cancels.join(", ") || "none"})`,
      shown && u0 === "order 2's CANCEL, live" && turn === 1 && listed === 1 && line && BOOK_FRESH.test(s1 ?? "") && !/ live$/.test(u1) && st.cancels.length === 0 && errs.length === 0, { u0, u1, s1, turn, listed, cancels: st.cancels, errs });
    await ctx.close(); }
  // 9 (PF-R1, its re-check) an account with no book: the list's empty answer read, then its re-read at its turn refused: its
  // line over the starts, with RETRY, the starts still drawn, and the bar (it had the bar's part and no line, no RETRY); on a
  // phone where the title stands
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[9 no book: the list's empty answer, its re-read at its turn refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { lstBody: { ...PF.pf_list, rows: [], open: 0 } }; await book(p, st);
    const t0 = Date.now(); await p.goto(LIVE + q + "#portfolio/all", { waitUntil: "networkidle" });
    const read = await until(async () => (await p.$("#pf-cards")) != null, 10000); const t1 = Date.now();
    st.lst = "500"; const n0 = st.asked.pf_list ?? 0;
    await refresh(p, st, 5);
    const said = await until(async () => (await look(p)).stale != null, 4000); await sleep(300); const l1 = await look(p);
    // (over the starts: the line's foot above the cards' head, and before them in the page; its final check, where only the
    // cards being there was asked)
    const geo = await p.evaluate(() => { const e = document.querySelector("#pf-stale"), h = document.querySelector(".mp-ttl h1"), c = document.querySelector("#pf-cards"); if (!e || !c) return null;
      return { left: Math.round(e.getBoundingClientRect().left), titleLeft: h ? Math.round(h.getBoundingClientRect().left) : null, over: e.getBoundingClientRect().bottom <= c.getBoundingClientRect().top && !!(e.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
    const cards = !!geo && geo.over;
    ck(`no book, the list's empty answer read (${read}), five refreshes on its re-read refused (asked ${(st.asked.pf_list ?? 0) - n0} time(s)): ${q2(l1.stale)}${l1.retry ? "" : " (no RETRY)"} over the starts (${cards}), and the bar ${q2(l1.bar)}${layout === "desktop" ? "" : `; the line at ${geo?.left} px (the title at ${geo?.titleLeft})`}`,
      read && (st.asked.pf_list ?? 0) - n0 === 1 && said && LIST_FRESH.test(l1.stale ?? "") && l1.retry && cards && DB_BAR.test(l1.bar ?? "") && datedIn(l1.bar, t0, t1) && (layout === "desktop" || (!!geo && geo.left === geo.titleLeft)) && errs.length === 0, { l1, geo, errs });
    await ctx.close();
  }

  // 10 (FOLLOW-1, 23 Dec 2026; on main too) a book deleted elsewhere: at its turn the book's read and the list's are asked
  // together, and the list's answer, already without it, lands before the book's 404 (400 ms on). The 404 took the list's
  // fresh copy too, as it took every copy that might name the book: offline, ALL PORTFOLIOS then said "could not be read"
  // until the list's next turn, five refreshes on. Now the list's copy goes only where it has the book's row: the list drawn
  // as this device last read it, without the book
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[10 a deleted book: the list's answer without it, landing before the book's 404, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = {}; await book(p, st);
    await p.goto(LIVE + q + "#portfolio/all", { waitUntil: "networkidle" });
    const read = await until(async () => (await p.$$eval("#pf-list [data-book]", (e) => e.length)) === 3, 10000);
    await go(p, `#portfolio/${PF.id}`); const opened = await p.waitForSelector("#pf-overview", { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    st.lstBody = { ...PF.pf_list, rows: PF.pf_list.rows.filter((x) => x.id !== PF.id), open: PF.pf_list.open - 1 }; st.get = [400, "404"]; st.seq = [];
    const g0 = st.asked.pf_get ?? 0; for (let i = 0; i < 8 && (st.asked.pf_get ?? 0) === g0; i++) await refresh(p, st, 1);
    const gone = await until(async () => (await p.$("#pf-nosuch")) != null, 4000); await sleep(600); const seq = st.seq.filter((x) => /^pf_(list|get) /.test(x)).join(", ");
    st.off = true; await ctx.setOffline(true);
    await p.click("#pf-nosuch a"); await until(async () => { const l = await look(p); return l.kept != null || l.readErr != null; }, 8000); await sleep(400);
    const l1 = await look(p), rows = await p.$$eval("#pf-list [data-book]", (e) => e.map((x) => x.getAttribute("data-book")));
    ck(`the list of 3 books read (${read}) and the book opened (${opened}); deleted elsewhere, at its turn the answers came ${seq || "none"}: ${gone ? "\"No such paper portfolio\"" : "no 404 drawn"}; offline, ALL PORTFOLIOS then shows ${rows.length} book(s)${rows.includes(PF.id) ? " (the deleted one among them)" : ""} under ${q2(l1.kept ?? l1.readErr)}`,
      read && opened && seq === "pf_list 200, pf_get 404" && gone && rows.length === 2 && !rows.includes(PF.id) && /^Offline: what this device last read, as of /.test(l1.kept ?? "") && l1.readErr == null && errs.length === 0, { seq, l1, rows, errs });
    await ctx.close();
  }

  // 11 (FOLLOW-2, 23 Dec 2026; on main too: FOLLOW-1's second closing check) the same, the list's answer read by the server
  // before the deletion, the book's row still in it, landing after the book's 404 (the 404 at 200 ms, the list at 1.2 s).
  // The 404 forgets the book once (PF-R2) and judged only the list kept before it: the one landing after was kept with the
  // deleted book's row until the list's next turn, five refreshes on, and offline ALL PORTFOLIOS drew the deleted book.
  // Now a list that lands with the row of a book this page has seen gone is not kept: offline, ALL PORTFOLIOS has no list
  // of this device's to draw (the one read before went with the 404) and says so
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[11 a deleted book: the list's answer with it, read before the deletion, landing after the book's 404, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = {}; await book(p, st);
    await p.goto(LIVE + q + "#portfolio/all", { waitUntil: "networkidle" });
    const read = await until(async () => (await p.$$eval("#pf-list [data-book]", (e) => e.length)) === 3, 10000);
    await go(p, `#portfolio/${PF.id}`); const opened = await p.waitForSelector("#pf-overview", { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    st.get = [200, "404"]; st.lst = [1200, "ok"]; st.seq = [];   // (the list as the server read it before the deletion: the stand-in's three books, the deleted one's row among them)
    const g0 = st.asked.pf_get ?? 0; for (let i = 0; i < 8 && (st.asked.pf_get ?? 0) === g0; i++) await refresh(p, st, 1);
    const gone = await until(async () => (await p.$("#pf-nosuch")) != null, 4000); await until(async () => st.seq.some((x) => x.startsWith("pf_list ")), 4000); await sleep(600);
    const seq = st.seq.filter((x) => /^pf_(list|get) /.test(x)).join(", ");
    st.off = true; await ctx.setOffline(true);
    await p.click("#pf-nosuch a"); await until(async () => { const l = await look(p); return l.kept != null || l.readErr != null; }, 8000); await sleep(400);
    const l1 = await look(p), rows = await p.$$eval("#pf-list [data-book]", (e) => e.map((x) => x.getAttribute("data-book")));
    ck(`the list of 3 books read (${read}) and the book opened (${opened}); deleted elsewhere, at its turn the answers came ${seq || "none"}, the list's with the book's row: ${gone ? "\"No such paper portfolio\"" : "no 404 drawn"}; offline, ALL PORTFOLIOS then shows ${rows.length} book(s)${rows.includes(PF.id) ? " (the deleted one among them)" : ""} under ${q2(l1.kept ?? l1.readErr)}`,
      read && opened && seq === "pf_get 404, pf_list 200" && gone && rows.length === 0 && /^Your paper portfolios could not be read: /.test(l1.readErr ?? "") && l1.kept == null && errs.length === 0, { seq, l1, rows, errs });
    await ctx.close();
  }

  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})();
