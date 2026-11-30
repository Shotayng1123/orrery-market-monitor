// Whether a page opens at its top (B's B-28, 20 Nov 2026): the rule alone. lib/nav.ts applies it to the browser's
// history and keeps where Back returns; it imports React for a list's kept state, and the logic checks
// (sim/logic.test.ts) run on GitHub where only jobs/ is installed, with none of the page's packages. On 21 Nov 2026
// they read this rule from lib/nav.ts and stopped there with "Cannot find module 'react'". So the rule lives here,
// in a file that imports nothing. Pure: sim/logic.test.ts checks it.

export interface NavRoute { view: string; sub: string }

/** A page of the paper portfolio's tab: its address without the section of Settings it opens at
 *  ("<id>/settings/limits" is the page "<id>/settings", which places itself at that section). */
export const portfolioPage = (sub: string): string => sub.replace(/^([^/]+\/settings)\/.*$/, "$1");

/** Whether a new page opens at its top: a name's page (another name than the one on screen), an index's page on
 *  EQUITIES opened from another tab, or another page of the paper portfolio's tab (a book from the list, Settings from
 *  Overview, the next step of the form). The tabs themselves are not in this rule: on a phone another tab opens at its
 *  top (opensAnotherTab below), on a wider window the tabs keep what they do. A piece of RESEARCH places itself. */
export function opensAtTop(from: NavRoute | null, to: NavRoute): boolean {
  if (to.view === "asset") return !!to.sub && !(from?.view === "asset" && from.sub === to.sub);
  if (to.view === "equities") return !!to.sub && !!from && from.view !== "equities";
  if (to.view === "portfolio") return from?.view === "portfolio" ? portfolioPage(from.sub) !== portfolioPage(to.sub) : !!to.sub;
  return false;
}

/** The tabs: what the bar, the header and the keys 1 to 7 open. A name's page (#asset/…) is not one. */
const TABS = ["market", "news", "research", "equities", "rates", "watch", "portfolio"];

/** Whether a new page is a tab other than the one on screen (NAV-TOP, 30 Nov 2026). On a phone such a page opens at
 *  its top whatever set its address (lib/nav.ts): the bar took a tab there itself, but a key 1 to 7, a tapped
 *  notification that sets #news or #market, a name's page's own "‹ Back" as its window's first entry or a script left
 *  the new tab at the place of the page just left. The same tab entered again is not another tab: an index chosen on
 *  EQUITIES keeps the place, a section of the paper portfolio's Settings places itself, and inside RESEARCH the view
 *  places the page. */
export function opensAnotherTab(from: NavRoute | null, to: NavRoute): boolean { return TABS.includes(to.view) && from?.view !== to.view; }
