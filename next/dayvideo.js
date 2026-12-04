/* Today's video (direction D): each day's lesson opens with its short video in a modal over the grayed page.
   - Opens on arrival once per day in this browser, until the learner has watched it to the end. It stays closed when
     the page is opened at a deep link (a #section), so search and Ask results land where they point. It never opens by
     itself inside a frame (a preview), when the browser keeps no storage (it would open on every visit), or when the
     window is too short to show the whole player with its Start the lesson button (Charles, Dec 3: the preview got
     stuck on the video and the lesson could not be scrolled). The poster and the floating button still open it.
   - Autoplay is one site-wide setting ("fde-d:autoplay", on by default), shared by every lesson and activity page.
     Browsers block sound until the visitor has interacted with the site, so when playing with sound is refused the
     video plays muted and a "Turn sound on" button appears over it.
   - Clicking the gray page, Esc, the close button or "Start the lesson" closes it and pauses the video. The poster in
     the first step, the floating "Today's video" button and the v key open it again.
   - A native <dialog> opened with showModal(): focus stays inside, Esc closes, focus returns where it was. */
(function () {
  "use strict";
  var dlg = document.getElementById("dv");
  if (!dlg || !dlg.showModal) return;
  var vid = document.getElementById("dv-video");
  var unmute = document.getElementById("dv-unmute");
  var auto = document.getElementById("dv-auto");
  var fab = document.getElementById("dv-fab");
  var id = dlg.getAttribute("data-video") || "day";
  var KEY_AUTO = "fde-d:autoplay", KEY_DONE = "fde-d:video-done:" + id, KEY_SEEN = "fde-d:video-shown:" + id;

  function get(store, k) { try { return window[store].getItem(k); } catch (e) { return null; } }
  function put(store, k, v) { try { window[store].setItem(k, v); } catch (e) { /* private window: the page still works */ } }
  function autoOn() { return get("localStorage", KEY_AUTO) !== "off"; }

  // volume starts at 40% so nobody is shouted at; a level the learner picks is kept for every video on the site
  var KEY_VOL = "fde-d:volume";
  var vol = parseFloat(get("localStorage", KEY_VOL));
  vid.volume = vol >= 0 && vol <= 1 ? vol : 0.4;
  vid.addEventListener("volumechange", function () { put("localStorage", KEY_VOL, String(Math.round(vid.volume * 100) / 100)); });

  auto.checked = autoOn();
  auto.addEventListener("change", function () { put("localStorage", KEY_AUTO, auto.checked ? "on" : "off"); });

  function start() {
    unmute.hidden = true;
    vid.muted = false;
    var p = vid.play();
    if (p && p.catch) p.catch(function () {
      // sound was refused before any interaction: play muted and offer the sound
      vid.muted = true;
      unmute.hidden = false;
      var q = vid.play();
      if (q && q.catch) q.catch(function () { unmute.hidden = true; });
    });
  }
  function open(byHand) {
    if (dlg.open) return;
    dlg.showModal();
    put("localStorage", KEY_SEEN, "1");
    if (byHand || autoOn()) start();
  }
  function close() { if (dlg.open) dlg.close(); }
  dlg.addEventListener("close", function () { vid.pause(); unmute.hidden = true; });
  unmute.addEventListener("click", function () { vid.muted = false; unmute.hidden = true; if (vid.paused) vid.play(); });
  vid.addEventListener("volumechange", function () { if (!vid.muted) unmute.hidden = true; });
  vid.addEventListener("ended", function () {
    put("localStorage", KEY_DONE, "1");
    fab.querySelector(".dv-fab-t").textContent = "Watch again";
  });
  // the gray page around the video closes it
  dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-dv-close]")) close();
    else if (e.target.closest("[data-dv-open]")) open(true);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "v" || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault(); open(true);
  });
  if (get("localStorage", KEY_DONE)) fab.querySelector(".dv-fab-t").textContent = "Watch again";
  fab.hidden = false;

  var deepLink = location.hash && location.hash.length > 1;
  var framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  var stored = false;
  try { localStorage.setItem("fde-d:probe", "1"); localStorage.removeItem("fde-d:probe"); stored = true; } catch (e) { /* no storage */ }
  var fits = window.innerHeight >= 560;
  if (!deepLink && !framed && stored && fits && !get("localStorage", KEY_DONE) && !get("localStorage", KEY_SEEN)) open(false);
})();
