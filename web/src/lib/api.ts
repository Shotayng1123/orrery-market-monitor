// Monitor API client. One Edge Function, one query parameter `action`, bearer token on every call.
import { keepClear } from "./keep";
import { landed, netFail, netOk } from "./net";
import { held } from "./hold";
const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "") ?? "";
export const apiConfigured = BASE.length > 0;

const KEY = "om_token";
export function getToken(): string | null {
  try { return localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY); } catch { return null; }
}
export function setToken(token: string, remember: boolean): void {
  try {
    (remember ? localStorage : sessionStorage).setItem(KEY, token);
    (remember ? sessionStorage : localStorage).removeItem(KEY);
  } catch { /* storage blocked: the session still works in memory via the caller */ }
}
/** Whether the sign-in is to be remembered on this browser (the box on the sign-in screen): the token is then in the
 *  browser's own storage; without it the sign-in lives in this tab and ends with it. */
export function remembered(): boolean {
  try { return localStorage.getItem(KEY) != null; } catch { return false; }
}
const leaving = new Set<() => void>();
/** What a part of the page holds in memory for the signed-in account is dropped when that sign-in ends. */
export const onSignInEnd = (f: () => void): void => { leaving.add(f); };
export function clearToken(): void {
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  void keepClear();   // the data kept for opening without a connection belongs to the account that signed out
  leaving.forEach((f) => { try { f(); } catch { /* one part's fault is not another's */ } });
}
// What this browser holds for the account besides its token and its kept answers: a form's unsent draft and an order
// ticket as typed (the tab's storage), and which page of its own the account last opened (the browser's). Each is written by the screen that
// uses it; they are named here so that SIGN OUT removes them whatever screens this visit has opened. An expired
// sign-in (a 401) removes neither: the same person signs in again and finds the form as it was, and the screen that
// reads a draft drops one that is another account's (components/pf/NewPortfolio.tsx, components/pf/Ticket.tsx).
const OWN_IN_TAB = ["om_pf_draft", "om_pf_ticket"], OWN_IN_BROWSER = ["om_pf_last"];
/** SIGN OUT, pressed: the sign-in ends and nothing the account typed or opened here stays for the next person. */
export function signOutHere(): void {
  clearToken();
  try { for (const k of OWN_IN_TAB) sessionStorage.removeItem(k); for (const k of OWN_IN_BROWSER) localStorage.removeItem(k); } catch { /* storage blocked: nothing was kept */ }
}
/** The ID inside the token (the payload is readable; the signature is what the server checks). */
export function tokenId(token: string | null): string | null {
  if (!token) return null;
  try { const body = token.split(".")[0]; return (JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as { id?: string }).id ?? null; } catch { return null; }
}

/** The server's words when its database could not be read (supabase/functions/_shared/paging.ts DB_UNREAD, DB-R1): the
 *  same words here, so a screen can say so instead of calling it a slow connection (DB-R2b; sim/logic.test.ts holds the
 *  two the same). */
export const DB_UNREAD = "the Monitor's database could not be read";
/** And when a write to it failed (DB_UNWRITTEN there, DB-W1, 20 Dec 2026; until then the database's own message): the
 *  account forms show the server's words as they are, and the watchlist's star keeps these in its line (lib/watch.ts). */
export const DB_UNWRITTEN = "the Monitor's database could not be written to";
/** `body`: the server's whole answer to a refused request, where it sent more than its sentence (the paper
 *  portfolio's form: which fields it refuses). */
export class ApiError extends Error { constructor(public status: number, message: string, public body?: unknown) { super(message); } }

type Params = Record<string, string | number | boolean | undefined>;
function url(action: string, params?: Params): string {
  const q = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined) q.set(k, String(v));
  return `${BASE}?${q.toString()}`;
}

export async function api<T>(action: string, params?: Params, init?: RequestInit): Promise<T> {
  if (!apiConfigured) throw new ApiError(0, "The Monitor API is not configured (VITE_API_URL).");
  const token = getToken();
  const headers = new Headers(init?.headers);
  headers.set("accept", "application/json");
  if (token) headers.set("authorization", `Bearer ${token}`);
  // While the opening plays, whatever comes back (an answer, a refusal, no connection) is kept in hand and
  // acted on once it is over: nothing is drawn underneath meanwhile (lib/hold.ts).
  const later = async (): Promise<void> => { const wait = held(); if (wait) await wait; };
  let r: Response;
  try { r = await fetch(url(action, params), { ...init, headers }); }
  catch { await later(); netFail(); throw new ApiError(0, "No connection to the Monitor's server"); }
  const arrived = Date.now();   // when the server answered: a hold while the opening plays does not move it (NC-1)
  // NET-3 (21 Dec 2026): an answer cut off while it was read (the connection lost in the middle of it) is no answer, as
  // one that never came: held while the opening plays, the connection counted as failing (so its return is a BACK_EVENT
  // that asks the screen again), and the same error. Until then the browser's own error went straight to the screen, in
  // the middle of the opening, and the bar never heard of it. It is not the bar's last answer either (NC-1: nothing of it
  // could be read; and netOk would call the connection back at once each time, with a route whose answers are always cut
  // off). Such a route is then as one whose requests never get through (the review of NET-3): its screen asks again at
  // the next answer of another (BACK_EVENT), so about once a refresh, and the bar says "No connection." after it.
  // post() below does the same since NET-4 (no answer, or one cut off, is netFail and these words; nothing of it is held,
  // as post() is not asked while the opening plays, and nothing asks it again: its caller says so to the reader).
  // authInfo() reads its answer whole before it counts it (netOk), and raises no bar where it has none (see there)
  let text = "";
  if (r.status !== 401) {
    try { text = await r.text(); }
    catch { await later(); netFail(); throw new ApiError(0, "No connection to the Monitor's server"); }
  }
  await later();
  netOk(arrived);
  // a 401 for a sign-in that has been replaced since this was sent is not the sign-in now in place, and does not clear it
  // (the review of NET-4: a password change whose answer was the connection's return set App's health, asked at once at
  // that return, before the new token was stored, going with the old one, and its 401 signed the reader out right after
  // the change). Replaced by a new token of the same account (a password change), it is asked again with it; by another
  // account's sign-in (another tab), it is not asked for that account (the re-check of NET-4: a star's change made for
  // one account was written in the other's list)
  if (r.status === 401) {
    const now = getToken();
    if (token && now && now !== token) {
      if (tokenId(now) === tokenId(token)) return api<T>(action, params, init);
      throw new ApiError(401, "Signed out");
    }
    clearToken(); window.dispatchEvent(new Event("om:unauth")); throw new ApiError(401, "Signed out");
  }
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { throw new ApiError(r.status, `Bad response (${r.status})`); }
  if (!r.ok) throw new ApiError(r.status, (body as { error?: string } | null)?.error ?? `HTTP ${r.status}`, body);
  if (text) landed(arrived);   // a payload landed: the header's UPD (lib/net.ts; FOLLOW-3's review)
  return body as T;
}

type Result = { ok: true } | { ok: false; error: string };
// NET-4 (21 Dec 2026): the sign-in's, the sign-up's and the account box's requests (post) count the connection as api()
// does: an answer is the server's once it has been read whole (netOk, NC-1's time: its arrival), and one that never came
// or was cut off while it was read is no answer (netFail, so the bar says so and its return is a BACK_EVENT), said in the
// page's words. Until then the server had answered as soon as the head came: a sign-in whose answer was cut off said
// "Sign-in failed (200)" and the bar heard nothing, and one that got no answer at all said the browser's own words
// ("Failed to fetch", "Load failed") and the bar heard nothing either
const NO_ANSWER = "No connection to the Monitor's server";
async function post(action: string, body: unknown, auth = false): Promise<{ status: number; j: Record<string, unknown> }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const token = auth ? getToken() : null;
  if (token) headers.authorization = `Bearer ${token}`;
  let r: Response;
  try { r = await fetch(url(action), { method: "POST", headers, body: JSON.stringify(body) }); }
  catch { netFail(); throw new ApiError(0, NO_ANSWER); }
  const arrived = Date.now();
  let text: string;
  try { text = await r.text(); } catch { netFail(); throw new ApiError(0, NO_ANSWER); }
  netOk(arrived);   // the server answered (the sign-in, the accounts box): its time is the bar's with no connection (NC-1)
  let j: Record<string, unknown> = {};
  try { const v: unknown = text ? JSON.parse(text) : {}; if (v && typeof v === "object") j = v as Record<string, unknown>; } catch { /* not JSON: an empty answer, as before */ }
  return { status: r.status, j };
}
const failed = (status: number, j: Record<string, unknown>, what: string): string => (typeof j.error === "string" ? j.error : status === 429 ? "Too many attempts; wait ten minutes" : `${what} failed (${status})`);

/** Sign in with the account's email and its own password. */
export async function login(email: string, password: string, remember: boolean): Promise<Result> {
  if (!apiConfigured) return { ok: false, error: "The Monitor API is not configured yet (VITE_API_URL)." };
  try {
    const { status, j } = await post("login", { email, password, remember });
    if (status !== 200 || typeof j.token !== "string") return { ok: false, error: failed(status, j, "Sign-in") };
    setToken(j.token, remember);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** How a new account is opened on this server: with a verification email, or (no email sender set up, or a
 *  server from before 18 Nov 2026, which answers this question with "unauthorised") by the manager's approval. */
export interface AuthInfo { signup: "email" | "approval"; codeMin: number; resendSec: number }
const BY_APPROVAL: AuthInfo = { signup: "approval", codeMin: 15, resendSec: 60 };
export async function authInfo(): Promise<AuthInfo> {
  if (!apiConfigured) return BY_APPROVAL;
  // NET-4: the answer is counted (netOk) once it has been read whole; one cut off while it was read is not an answer. No
  // answer raises no bar here, as before: the sign-in screen asks this once, and nothing would ask it again to take the
  // bar down (the review of NET-4: a lost question left "No connection." standing after the connection was back). The
  // sign-up then offers the manager's approval for the visit, as it did
  let r: Response, text: string;
  try { r = await fetch(url("auth_info"), { headers: { accept: "application/json" } }); } catch { return BY_APPROVAL; }
  const arrived = Date.now();
  try { text = await r.text(); } catch { return BY_APPROVAL; }
  netOk(arrived);
  if (!r.ok) return BY_APPROVAL;
  try {
    const j = JSON.parse(text) as Partial<AuthInfo>;
    const n = (v: unknown, d: number) => (typeof v === "number" && v > 0 ? v : d);
    return { signup: j.signup === "email" ? "email" : "approval", codeMin: n(j.codeMin, 15), resendSec: n(j.resendSec, 60) };
  } catch { return BY_APPROVAL; }
}

/** Create an account the older way (email + password); it can sign in once the manager has approved it. */
export async function signup(email: string, password: string): Promise<Result> {
  if (!apiConfigured) return { ok: false, error: "The Monitor API is not configured yet (VITE_API_URL)." };
  try {
    const { status, j } = await post("signup", { email, password });
    return status === 200 ? { ok: true } : { ok: false, error: failed(status, j, "Sign-up") };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** A new account, step 1: ask for the verification email. `sentAgo` is set when the server did not send because
 *  it had sent one moments ago: that email is still the one to use. */
export async function signupStart(email: string): Promise<{ ok: true; sentAgo?: number } | { ok: false; error: string }> {
  if (!apiConfigured) return { ok: false, error: "The Monitor API is not configured yet (VITE_API_URL)." };
  try {
    const { status, j } = await post("signup_start", { email });
    if (status === 200) return { ok: true };
    if (status === 429 && j.why === "gap" && typeof j.waitSec === "number" && typeof j.resendSec === "number") return { ok: true, sentAgo: Math.max(0, j.resendSec - j.waitSec) };
    return { ok: false, error: failed(status, j, "Sending the email") };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** A new account, step 2: the button in the email was pressed (it carries the code) or the code was typed. Says
 *  whether the address is verified; the code stays good for step 3. */
export async function signupVerify(email: string, code: string): Promise<Result> {
  if (!apiConfigured) return { ok: false, error: "The Monitor API is not configured yet (VITE_API_URL)." };
  try {
    const { status, j } = await post("signup_verify", { email, code });
    return status === 200 ? { ok: true } : { ok: false, error: failed(status, j, "Verifying the address") };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** A new account, step 3: the verified address (its code again) and the person's password. On success they are
 *  signed in. */
export async function signupFinish(email: string, code: string, password: string, remember: boolean): Promise<Result> {
  try {
    const { status, j } = await post("signup_finish", { email, code, password, remember });
    if (status !== 200 || typeof j.token !== "string") return { ok: false, error: failed(status, j, "Creating the account") };
    setToken(j.token, remember);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** Replace the signed-in person's password. Older sessions end; this browser gets a fresh token. */
export async function changePassword(current: string, next: string): Promise<Result> {
  try {
    let remember = false;
    try { remember = localStorage.getItem(KEY) != null; } catch { /* ignore */ }
    const { status, j } = await post("change_password", { current, next, remember }, true);
    if (status !== 200 || typeof j.token !== "string") return { ok: false, error: failed(status, j, "Password change") };
    setToken(j.token, remember);
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** `paperPreview`: the server's word that this account is in the paper book's preview list (lib/paper.ts); a server of
 *  before 23 Nov 2026 sends none. */
export interface Me { email: string; role: "manager" | "user"; mustChange: boolean; paperPreview?: boolean }
export interface AccountRow { email: string; role: "manager" | "user"; status: "pending" | "active" | "disabled"; mustChange: boolean; createdAt: string; lastSeen: string | null; logins: number; watch: number; verifiedAt?: string | null }
/** The manager's list. `signup` and `mail` are missing from a server older than 18 Nov 2026. */
export interface AdminUsers { rows: AccountRow[]; signup?: "email" | "approval"; mail?: { ready: boolean; from: string | null; via: string | null; problem: string | null } }

/** Manager only: approve, enable, disable, or reset a password (the reply carries the temporary password once). */
export async function adminSet(email: string, op: "approve" | "enable" | "disable" | "reset"): Promise<{ ok: true; tempPassword?: string } | { ok: false; error: string }> {
  try {
    const { status, j } = await post("admin_set", { email, op }, true);
    if (status !== 200) return { ok: false, error: failed(status, j, "Change") };
    return { ok: true, tempPassword: typeof j.tempPassword === "string" ? j.tempPassword : undefined };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}

/** Manager only: send one email to the manager's own address through the sender the server has, to see it work.
 *  "welcome" sends the welcome email a new account gets, to see it as its reader does. */
export async function mailTest(what: "test" | "welcome" = "test"): Promise<{ ok: true; to: string } | { ok: false; error: string }> {
  try {
    const { status, j } = await post("mail_test", what === "welcome" ? { what } : {}, true);
    if (status !== 200) return { ok: false, error: failed(status, j, "The test email") };
    return { ok: true, to: typeof j.to === "string" ? j.to : "your address" };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "Network error" }; }
}
