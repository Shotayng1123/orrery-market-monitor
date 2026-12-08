// robots.txt read by RFC 9309, for the server's jobs (IDX-4a-2, 8 Dec 2026): the daily read of TWSE's listed companies
// (constituents.ts fetchTwse) asks TWSE Open Data's robots.txt first and obeys it (the owner: "every other probe and
// job keeps robots.txt first"). The functions below are a COPY of jobs/probes/ix_terms.ts's (robotsRules, its matcher,
// robotsAllows, robotsFate), text for text, so the probes and the job read a file by one rule. The probe file imports
// nothing (its checks hold it so, and ix_sox and ix_giw read its text), so the job cannot import it, nor it this file:
// sim/logic.test.ts [TW] holds each function here equal to the probe's and runs the probes' robots cases on both. Edit
// the probe's, then copy it here. No network here; nothing is imported. TOKEN is every reader's group: the job names
// each group it obeys (constituents.ts TWSE_TOKENS), so the default is never used there.
const TOKEN = "*";

export interface Robots { own: boolean; rules: Array<{ allow: boolean; path: string }>; delay: number | null }
export function robotsRules(txt: string, token: string = TOKEN): Robots {
  type G = { agents: string[]; rules: Array<{ allow: boolean; path: string }>; delay: number | null };
  const groups: G[] = [];
  // inAgents: the group being read is still in its User-agent lines (a User-agent line now adds a name to it)
  let cur: G | null = null, inAgents = false;
  for (const raw of txt.split(/\r\n|\r|\n/)) {
    const hash = raw.indexOf("#"), line = hash < 0 ? raw : raw.slice(0, hash), colon = line.indexOf(":");
    if (colon < 0) continue;
    const name = line.slice(0, colon).trim();
    if (!/^[A-Za-z-]+$/.test(name)) continue;
    const key = name.toLowerCase(), val = line.slice(colon + 1).trim();
    if (key === "user-agent") {
      if (cur === null || !inAgents) { cur = { agents: [], rules: [], delay: null }; groups.push(cur); }
      cur.agents.push(val.toLowerCase().split("/")[0].trim()); inAgents = true; continue;
    }
    if (cur === null) continue;
    if (key === "allow" || key === "disallow") { cur.rules.push({ allow: key === "allow", path: val }); inAgents = false; }
    else if (key === "crawl-delay") { const d = Number(val); if (Number.isFinite(d) && d >= 0) cur.delay = Math.max(cur.delay ?? 0, d); }
  }
  const own = groups.filter((g) => g.agents.includes(token.toLowerCase())), use = own.length > 0 ? own : groups.filter((g) => g.agents.includes("*"));
  return { own: own.length > 0, rules: use.flatMap((g) => g.rules), delay: use.reduce<number | null>((d, g) => (g.delay === null ? d : Math.max(d ?? 0, g.delay)), null) };
}
const matches = (pattern: string, path: string): boolean => {
  const end = pattern.endsWith("$"), body = end ? pattern.slice(0, -1) : pattern;
  return new RegExp(`^${body.split("*").map((x) => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}${end ? "$" : ""}`).test(path);
};
/** Whether the rules allow a path: the longest matching rule decides, an Allow on a tie; no rule, allowed. */
export function robotsAllows(rules: Robots["rules"], path: string): boolean {
  let best: { allow: boolean; len: number } | null = null;
  for (const r of rules) {
    if (r.path === "" || !matches(r.path, path)) continue;
    if (best === null || r.path.length > best.len || (r.path.length === best.len && r.allow)) best = { allow: r.allow, len: r.path.length };
  }
  return best === null ? true : best.allow;
}
/** RFC 9309 §2.3.1: a 2xx is the file; a 4xx but 429 is no file, so every path is allowed; any other answer (a 3xx not
 *  followed, a 429, a 5xx) and no answer (null) are complete disallow. */
export type RobotsFate = "file" | "none" | "disallow";
export const robotsFate = (status: number | null): RobotsFate => (status !== null && status >= 200 && status < 300 ? "file" : status !== null && status >= 400 && status < 500 && status !== 429 ? "none" : "disallow");
