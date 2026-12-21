import { useNet, type NotFresh } from "../lib/net";
import { useUpdate } from "../lib/update";
import { fmtStamp } from "../lib/time";
import { lateText, useFeedStopped } from "../lib/feed";
import { useWatchNotice } from "../lib/watch";

/** The connection bar's sentence by why the data in view is not fresh (lib/net.ts): since DB-R2b (16 Dec 2026) it says
 *  that the server's database could not be read, or that the server answered with an error, where until then it called
 *  every one of these a slow connection (the stall of 11 Dec 2026). */
export const NOT_FRESH_WORDS: Record<NotFresh, string> = { db: "The Monitor's database could not be read.", server: "The Monitor's server answered with an error.", slow: "Slow connection." };
/** The connection bar's sentence when this device is offline or the page's last request got no answer: the server cannot
 *  be reached, or a part of it did not answer (Help's "The connection bar" quotes these words). */
export const NO_CONNECTION_WORDS = "No connection.";

/** The bars at the foot of every screen, sign-in included (above the tab bar on a phone):
 *  - the connection: shown when this device is offline or the page's last request got no answer, when a panel is
 *    showing what it last received instead of a fresh answer (lib/useApi.ts, lib/keep.ts), or when the server refused
 *    a panel's refresh with an error and the panel keeps what it had (DB-R2b), with the time of that data;
 *  - the price feed: shown when no price has arrived for the markets that are open (lib/feed.ts), with the time
 *    of the last one, so that nobody reads an old screen as a live one;
 *  - "Not saved: …" for six seconds when the server did not save a watchlist star's change, with why, or "Your
 *    watchlist could not be read" when a star pressed to read it again finds it still cannot be (lib/watch.ts; WS-1,
 *    20 Dec 2026). A new line each time, so the same words said again are announced again;
 *  - "A new version is ready" when a newer build than this page has been published (lib/update.ts). Update loads
 *    it and keeps the tab the reader was on. */
export function FootBars() {
  const net = useNet(), upd = useUpdate(), feed = useFeedStopped(), unsaved = useWatchNotice();
  // with no connection and nothing kept in view, when the server last answered this page (NC-1): the screens show what
  // they had then
  const conn = net.offline || net.keptAt != null, lastAt = net.offline && net.keptAt == null ? net.lastAt : null;
  if (!conn && !upd.id && !feed && !unsaved) return null;
  return (
    <div id="footbars">
      {conn && (
        <div id="netbar" role="status" className={net.offline ? "off" : net.why === "slow" || net.why == null ? "slow" : "db"}>
          <i aria-hidden="true" />
          <span>{net.offline ? NO_CONNECTION_WORDS : NOT_FRESH_WORDS[net.why ?? "slow"]}{net.keptAt != null ? ` Data from ${fmtStamp(net.keptAt)}.` : lastAt != null ? ` Last answer at ${fmtStamp(lastAt)}.` : ""}</span>
        </div>
      )}
      {unsaved && (
        <div id="watchbar" role="alert" key={unsaved.n}>
          <i aria-hidden="true" />
          <span>{unsaved.text}</span>
        </div>
      )}
      {feed && !net.offline && (
        <div id="feedbar" role="alert">
          <i aria-hidden="true" />
          <span><b>No new prices since {fmtStamp(feed.since)}</b> ({lateText(feed.lateMin)} behind). The source has stopped sending them; the figures on screen are as of then.</span>
        </div>
      )}
      {upd.id && (
        <div id="updbar" role="status">
          <span>A new version is ready.</span>
          <button type="button" onClick={upd.apply}>Update</button>
        </div>
      )}
    </div>
  );
}
