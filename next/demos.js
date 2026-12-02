/* demos.js: the lesson's small in-reading demos, drawn in the new design.
   Declared in the lesson markup, exactly as weeks/w01/d1.html declares them:
     <div class="ix-temp"></div>                               temperature slider over five next-token candidates
     <div class="ix-spot" data-snippet data-q data-a></div>     spot the problem, then reveal the answer
   The candidate scores and labels match assets/js/interactive.js, so both lessons show the same numbers.
   Without JavaScript the boxes stay empty and the prose around them still reads whole. */
(function () {
  "use strict";
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function temp(el, n) {
    var logits = [3.2, 2.4, 1.9, 1.2, 0.6];
    var labels = ["approve", "review", "deny", "escalate", "defer"];
    var id = "demo-temp-" + n;
    el.classList.add("demo");
    el.innerHTML =
      '<p class="demo-k">Try it <span>Temperature, and how the next token is picked</span></p>' +
      '<div class="demo-row"><label for="' + id + '">Temperature</label>' +
      '<input id="' + id + '" class="demo-range" type="range" min="0" max="100" value="20" aria-describedby="' + id + '-v">' +
      '<output class="demo-val num" id="' + id + '-v" for="' + id + '"></output></div>' +
      '<p class="demo-desc" aria-live="polite"></p>' +
      '<ul class="demo-bars" aria-label="Chance of each next token"></ul>';
    var range = el.querySelector("input"), out = el.querySelector("output"), desc = el.querySelector(".demo-desc"), bars = el.querySelector(".demo-bars");
    function upd() {
      var t = range.value / 100, T = Math.max(0.05, t);
      var ex = logits.map(function (z) { return Math.exp(z / T); });
      var sum = ex.reduce(function (a, b) { return a + b; }, 0);
      out.textContent = t.toFixed(2);
      desc.textContent = t < 0.3 ? "Near-deterministic: it almost always picks the top token. Right for extraction, code and classification."
        : t < 0.8 ? "Balanced: the top token still leads, but others get picked." : "Varied: less likely tokens get picked often, so answers repeat less.";
      bars.innerHTML = ex.map(function (e, i) {
        var p = e / sum * 100;
        return '<li><span class="demo-l">' + labels[i] + '</span><span class="demo-bar"><i style="width:' + p.toFixed(1) + '%"></i></span><span class="demo-p num">' + p.toFixed(0) + "%</span></li>";
      }).join("");
    }
    range.addEventListener("input", upd);
    upd();
  }

  function spot(el, n) {
    var id = "demo-spot-" + n;
    el.classList.add("demo");
    // data-q and data-a are the lesson's own trusted markup (bold and code); the snippet is shown as text
    el.innerHTML =
      '<p class="demo-k">Spot the problem</p>' +
      '<pre class="demo-snip">' + esc(el.getAttribute("data-snippet") || "") + "</pre>" +
      '<p class="demo-q">' + (el.getAttribute("data-q") || "What's the problem here?") + "</p>" +
      '<button type="button" class="btn btn-outline" aria-expanded="false" aria-controls="' + id + '">Reveal the problem</button>' +
      '<div class="demo-a" id="' + id + '" hidden>' + (el.getAttribute("data-a") || "") + "</div>";
    var btn = el.querySelector("button"), ans = el.querySelector(".demo-a");
    btn.addEventListener("click", function () {
      var open = ans.hidden;
      ans.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Hide the answer" : "Reveal the problem";
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll(".ix-temp"), temp);
  Array.prototype.forEach.call(document.querySelectorAll(".ix-spot"), spot);
})();
