// TWSE's listed companies (IDX-4a-2, 8 Dec 2026; supabase/migrations/20261208000001_idx_twse.sql), on PGlite with the
// migration file itself: the list's id joins the check on `constituents`, the two new schedules are set at once and by
// the installer, which is the newest definition before it with the two lines added (so its count is that one's + 2),
// and the file applies twice. PGlite has no pg_cron and no Vault: the schemas `cron` (its job table, schedule and
// unschedule, which replaces a job of the same name as pg_cron does) and `vault` (secrets, create_secret, update_secret)
// are stand-ins with the names and arguments the installer uses. `constituents` is made with the check of before
// (20261107000013_flow_shorts_more_indices.sql). No live database is touched. From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations");
const FILE = "20261208000001_idx_twse.sql", BEFORE = "20261118000002_note_on_time.sql";
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail) : "")); } };
const read = (f) => { try { return fs.readFileSync(path.join(MIG, f), "utf8"); } catch { return ""; } };
// the installer's definition in a file: from "create or replace function monitor_install_cron" to its closing "$$;"
const installer = (sql) => { const i = sql.search(/create or replace function monitor_install_cron\(/); if (i < 0) return ""; const j = sql.indexOf("end $$;", i); return j < 0 ? "" : sql.slice(i, j + "end $$;".length); };
const lines = (fn) => [...fn.matchAll(/perform cron\.schedule\('([^']+)',\s*'([^']+)',\s*\$c\$(.*?)\$c\$\);/g)].map((m) => [m[1], m[2], m[3]]);
(async () => {
  const sql = read(FILE), migs = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
  // the newest definition of the installer before this file
  const defs = migs.filter((f) => f < FILE && installer(read(f)) !== ""), newest = defs.at(-1) ?? "";
  const oldFn = installer(read(newest)), newFn = installer(sql);
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema cron;
    create table cron.job (jobid bigserial primary key, jobname text unique, schedule text not null, command text not null);
    create function cron.schedule(job_name text, schedule text, command text) returns bigint language plpgsql as $f$
      declare i bigint; begin
        insert into cron.job (jobname, schedule, command) values (job_name, schedule, command)
        on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid into i;
        return i; end $f$;
    create function cron.unschedule(job_name text) returns boolean language plpgsql as $f$ begin delete from cron.job where jobname = job_name; return found; end $f$;
    create schema vault;
    create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text);
    create function vault.create_secret(new_secret text, new_name text) returns uuid language sql as $f$ insert into vault.secrets (name, secret) values (new_name, new_secret) returning id $f$;
    create function vault.update_secret(secret_id uuid, new_secret text) returns void language sql as $f$ update vault.secrets set secret = new_secret where id = secret_id $f$;
    create table constituents (idx text not null, symbol text not null, name text not null, sector text, weight double precision, as_of date, sector_local text, gics_sector text, gics_industry text, gics_source text, name_en text, primary key (idx, symbol));
    alter table constituents add constraint constituents_idx_check check (idx in ('SP500','NK225','NDX','TOPIX','KOSPI200','HSI','SSE180'));`);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const tries = async (q) => { try { await db.exec(q); return true; } catch (e) { return String(e.message).slice(0, 120); } };

  console.log("\n[the database of before: the installer of " + (newest || "–") + "]");
  let before = null; try { await db.exec(oldFn); before = (await one("select monitor_install_cron('standin-secret', 'https://standin.invalid/functions/v1') as r")).r; } catch (e) { before = String(e.message); }
  const nBefore = Number(/^(\d+) schedules installed$/.exec(before ?? "")?.[1] ?? NaN);
  ck(`the newest installer before this file (${newest || "none"}) installs ${before} on the stand-in, as many as its lines (${lines(oldFn).length}); no schedule of TWSE's`,
    newest === BEFORE && nBefore === lines(oldFn).length && nBefore === 45 && (await one("select count(*)::int as n from cron.job where jobname like '%twse%'")).n === 0, { newest, before });
  const blocked = await tries("insert into constituents (idx, symbol, name) values ('TWSE', '2330.TW', '台積電')");
  ck(`before the file a row of the list TWSE is refused by the check (${typeof blocked === "string" ? "refused" : "taken"})`, typeof blocked === "string" && /constituents_idx_check/.test(blocked), blocked);

  console.log("\n[" + FILE + "]");
  let twice = true; try { await db.exec(sql); await db.exec(sql); } catch (e) { twice = e.message; }
  ck(`the file (${sql.length} characters) applies, and applies again without an error`, sql !== "" && twice === true, twice);
  const seven = ["SP500", "NK225", "NDX", "TOPIX", "KOSPI200", "HSI", "SSE180", "TWSE"], took = [];
  for (const [i, idx] of seven.entries()) took.push(await tries(`insert into constituents (idx, symbol, name) values ('${idx}', 'S${i}', 'stand-in')`));
  const xxx = await tries("insert into constituents (idx, symbol, name) values ('XXX', 'S9', 'stand-in')"), nul = await tries("insert into constituents (idx, symbol, name) values (null, 'S10', 'stand-in')");
  ck(`the check takes idx 'TWSE' and the seven lists of before (${took.filter((x) => x === true).length} of ${seven.length}), and refuses 'XXX' (${typeof xxx === "string" ? "refused" : "taken"}) and no idx`,
    took.every((x) => x === true) && typeof xxx === "string" && /constituents_idx_check/.test(xxx) && typeof nul === "string", { took, xxx });
  const atOnce = (await db.query("select jobname, schedule, command from cron.job where jobname like '%twse%' order by jobname")).rows;
  ck(`the file sets the two schedules at once (${atOnce.map((r) => `${r.jobname} "${r.schedule}"`).join(", ")}), with ${(await one("select count(*)::int as n from cron.job where jobname like 'monitor-%'")).n} in all after the installer of before`,
    JSON.stringify(atOnce.map((r) => [r.jobname, r.schedule, r.command])) === JSON.stringify([["monitor-flow-twse", "11,31,51 1-5 * * 1-5", "select monitor_call('daily', 'job=flow&idx=TWSE')"], ["monitor-sectors-twse", "10 1 * * *", "select monitor_call('daily', 'job=sectors&idx=TWSE&limit=400')"]])
      && (await one("select count(*)::int as n from cron.job where jobname like 'monitor-%'")).n === nBefore + 2, atOnce);
  // the installer: the newest definition with the two lines added, nothing else changed
  const o = lines(oldFn).map((l) => JSON.stringify(l)), n = lines(newFn).map((l) => JSON.stringify(l));
  const added = n.filter((l) => !o.includes(l)), lost = o.filter((l) => !n.includes(l));
  const rest = (fn) => fn.replace(/^\s*perform cron\.schedule\(.*$/gm, "").replace(/--.*$/gm, "").replace(/\s+/g, " ");   // its comments aside
  const direct = [...sql.matchAll(/^select cron\.schedule\('([^']+)',\s*'([^']+)',\s*\$c\$(.*?)\$c\$\);$/gm)].map((m) => JSON.stringify([m[1], m[2], m[3]]));
  ck(`the installer is ${newest}'s with the two lines added (${n.length} lines = ${o.length} + ${added.length}; ${lost.length} lost; the rest of its code the same: ${rest(oldFn) === rest(newFn)}), and the lines set at once are its own (${direct.length})`,
    n.length === o.length + 2 && added.length === 2 && lost.length === 0 && rest(oldFn) === rest(newFn) && JSON.stringify(direct) === JSON.stringify(added), { added, lost, direct });
  let after = null; try { after = (await one("select monitor_install_cron('standin-secret-2', 'https://standin.invalid/functions/v1') as r")).r; } catch (e) { after = String(e.message); }
  const again = (await one("select monitor_install_cron('standin-secret-2', 'https://standin.invalid/functions/v1') as r")).r;
  const nAfter = Number(/^(\d+) schedules installed$/.exec(after ?? "")?.[1] ?? NaN), secrets = (await db.query("select name, secret from vault.secrets order by name")).rows;
  ck(`the installer now installs ${after} (the newest of before's ${nBefore} + 2), and again ${again}; the two secrets set, not doubled (${secrets.map((r) => r.name).join(", ")})`,
    nAfter === nBefore + 2 && nAfter === 47 && again === after && secrets.length === 2 && secrets.find((r) => r.name === "cron_secret")?.secret === "standin-secret-2", { after, again, secrets: secrets.map((r) => r.name) });

  console.log("\n[where the file stands, and what supabase/README.md says]");
  const readme = fs.readFileSync(path.join(ROOT, "supabase", "README.md"), "utf8");
  // since IDX-2σa (10 Dec 2026) a file sorts after it, which adds columns only: this file's installer is still the newest
  const later = migs.filter((f) => f > FILE);
  ck(`no file after it redefines the installer (${later.join(", ") || "none after it"}: ${later.filter((f) => installer(read(f)) !== "").length} that do), so the server's checks read its installer as the newest`,
    JSON.stringify(later) === JSON.stringify(["20261210000001_member_sigma.sql"]) && later.every((f) => installer(read(f)) === "" && !/cron\.schedule/.test(read(f))), later);
  ck("supabase/README.md names both new schedules with their times and asks (`11,31,51 1-5 * * 1-5`, `job=flow&idx=TWSE`; `10 1 * * *`, `job=sectors&idx=TWSE&limit=400`) and the installer's 47",
    readme.includes("`monitor-flow-twse` (`11,31,51 1-5 * * 1-5`, `job=flow&idx=TWSE`)") && readme.includes("`monitor-sectors-twse` (`10 1 * * *`, `job=sectors&idx=TWSE&limit=400`)") && /sets 47 schedules/.test(readme));

  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("✗ the checks stopped: " + String(e && e.message).slice(0, 300)); process.exit(1); });
