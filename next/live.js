/* The one file through which next/ resource pages send anything to the program's service.
   The address comes only from window.FDE_RUN_URL (../assets/js/roster.js), never from a page,
   and only the paths listed in PATHS can be reached. The learner's code travels in the body,
   never in the address, exactly as on the current site. */
(function () {
  "use strict";
  var RUN = String(window.FDE_RUN_URL || "").replace(/\/$/, "");
  var PATHS = ["/track"];

  function ident() {
    try { return window.FDE_getIdentity ? window.FDE_getIdentity() : JSON.parse(localStorage.getItem("fde_identity") || "null"); } catch (e) { return null; }
  }
  function code() { var i = ident(); return i && i.code ? String(i.code) : ""; }

  function post(path, body) {
    if (!RUN) return Promise.reject(new Error("offline"));
    if (PATHS.indexOf(path) < 0) return Promise.reject(new Error("unknown path"));
    return fetch(RUN + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        return (r.headers.get("content-type") || "").indexOf("json") > -1 ? r.json() : r.text();
      });
  }

  window.FDE_LIVE = { ready: function () { return !!RUN; }, code: code, post: post };
})();
