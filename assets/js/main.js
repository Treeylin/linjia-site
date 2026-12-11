(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- hero terrain: animated contour field that bends around the cursor ---------- */
  (function terrain() {
    var cv = $("#terrain"); if (!cv) return;
    var ctx = cv.getContext("2d"), W, H, dpr, cols, rows, cell = 22, field, t = 0;
    var mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    var P = []; for (var i = 0; i < 512; i++) P[i] = Math.random() * Math.PI * 2;
    function noise(x, y, z) {
      // smooth layered sines; cheap and organic enough for contours
      return Math.sin(x * 1.7 + z + P[1]) * Math.cos(y * 1.3 - z * .7 + P[2]) * .55 +
             Math.sin((x + y) * 2.9 - z * 1.3 + P[3]) * .25 +
             Math.cos(x * 4.1 - y * 3.3 + z * .9 + P[4]) * .12 +
             Math.sin(y * 1.1 + P[5]) * .35;
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = W < 600 ? 18 : 22;
      cols = Math.ceil(W / cell) + 2; rows = Math.ceil(H / cell) + 2;
      field = new Float32Array(cols * rows);
    }
    var levels = []; for (var l = -1.2; l <= 1.25; l += .14) levels.push(l);
    function frame() {
      t += reduce ? 0 : .0035;
      mouse.x += (mouse.tx - mouse.x) * .08; mouse.y += (mouse.ty - mouse.y) * .08;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var px = c * cell, py = r * cell;
        var v = noise(px / 520, py / 420, t);
        var dx = px - mouse.x, dy = py - mouse.y;
        v += Math.exp(-(dx * dx + dy * dy) / 26000) * .9; // a hill under the cursor
        field[r * cols + c] = v;
      }
      ctx.clearRect(0, 0, W, H);
      for (var k = 0; k < levels.length; k++) {
        var lv = levels[k], major = k % 4 === 0;
        ctx.beginPath();
        for (r = 0; r < rows - 1; r++) for (c = 0; c < cols - 1; c++) {
          var a = field[r * cols + c], b = field[r * cols + c + 1], d = field[(r + 1) * cols + c], e = field[(r + 1) * cols + c + 1];
          var idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (e > lv ? 2 : 0) | (d > lv ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          var x = c * cell, y = r * cell;
          var top = [x + cell * (lv - a) / (b - a), y], right = [x + cell, y + cell * (lv - b) / (e - b)],
              bot = [x + cell * (lv - d) / (e - d), y + cell], left = [x, y + cell * (lv - a) / (d - a)];
          var segs = {1:[left,bot],2:[bot,right],3:[left,right],4:[top,right],5:[left,top,bot,right],6:[top,bot],7:[left,top],8:[left,top],9:[top,bot],10:[top,right,left,bot],11:[top,right],12:[left,right],13:[bot,right],14:[left,bot]}[idx];
          for (var s = 0; s < segs.length; s += 2) { ctx.moveTo(segs[s][0], segs[s][1]); ctx.lineTo(segs[s + 1][0], segs[s + 1][1]); }
        }
        ctx.strokeStyle = major ? "rgba(143,184,255,.26)" : "rgba(170,195,255,.08)";
        ctx.lineWidth = major ? 1.1 : .8;
        ctx.stroke();
      }
      if (!reduce && running) raf = requestAnimationFrame(frame);
    }
    var raf, running = true;
    size(); frame();
    addEventListener("resize", function () { size(); if (reduce) frame(); });
    var hero = cv.parentElement;
    hero.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; });
    hero.addEventListener("pointerleave", function () { mouse.tx = mouse.ty = -9999; });
    if ("IntersectionObserver" in window) {
      var heroIo = new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running) { running = true; if (!reduce) raf = requestAnimationFrame(frame); }
        if (!vis) { running = false; cancelAnimationFrame(raf); }
      });
      heroIo.observe(hero);
    }
  })();

  /* ---------- reveal + counters + misc on-view ---------- */
  function countUp(el) {
    var to = parseFloat(el.getAttribute("data-to")); if (isNaN(to) || reduce) return;
    var dec = (String(to).split(".")[1] || "").length, t0 = null;
    function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1400); p = 1 - Math.pow(1 - p, 3); el.textContent = (to * p).toFixed(dec); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; el.classList.add("in"); io.unobserve(el);
        $$(".count", el).forEach(countUp);
        if (el.classList.contains("tenmin")) el.classList.add("in");
        $$(".race", el).forEach(function (r) { r.classList.add("go"); });
        if ($("#provinces", el)) lightProvinces();
        if ($(".gauge", el)) gauge();
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    reveals.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 60 + "ms"; io.observe(el); });
    setTimeout(function () { reveals.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in"); }); }, 60);
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
    $$(".race").forEach(function (r) { r.classList.add("go"); });
  }

  /* ---------- provinces + gauge ---------- */
  var prov = $("#provinces");
  if (prov) { prov.innerHTML = new Array(32).join("<i></i>"); if (reduce) prov.classList.add("go"); }
  var provDone = false;
  function lightProvinces() {
    if (provDone) return; provDone = true;
    $$("i", prov).forEach(function (d, i) { setTimeout(function () { d.classList.add("on"); }, i * 40); });
  }
  var gaugeDone = false;
  function gauge() {
    if (gaugeDone) return; gaugeDone = true;
    var fg = $(".gauge__fg"), val = $("#gaugeVal");
    fg.style.transition = "none"; fg.style.strokeDashoffset = 100 - 70.34; void fg.getBoundingClientRect();
    fg.style.transition = ""; val.textContent = "70.34";
    setTimeout(function () {
      fg.style.strokeDashoffset = 100 - 91.23;
      var t0 = null; (function s(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1800); p = 1 - Math.pow(1 - p, 3); val.textContent = (70.34 + (91.23 - 70.34) * p).toFixed(2); if (p < 1) requestAnimationFrame(s); })(performance.now());
    }, 400);
  }

  /* ---------- nav: hide on scroll down, current section, progress ---------- */
  var nav = $(".nav"), bar = $("#progressBar"), lastY = 0, ticking = false, jumpUntil = 0;
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) jumpUntil = Date.now() + 1400; });
  addEventListener("wheel", function () { jumpUntil = 0; }, { passive: true });
  addEventListener("touchmove", function () { jumpUntil = 0; }, { passive: true });
  function onScroll() {
    var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
    root.style.setProperty("--sy", y);
    if (Date.now() > jumpUntil) nav.classList.toggle("is-hidden", y > lastY && y > 320 && menu.hidden);
    else nav.classList.toggle("is-hidden", false);
    lastY = y; ticking = false;
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  var links = $$(".nav__links a");
  if ("IntersectionObserver" in window) {
    var secIo = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id; if (["faber", "telecom", "trail"].indexOf(id) > -1) id = "work";
        links.forEach(function (a) { a.classList.toggle("is-cur", a.getAttribute("href") === "#" + id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["work", "faber", "telecom", "trail", "career", "more", "library", "contact"].forEach(function (id) { var el = document.getElementById(id); if (el) secIo.observe(el); });
  }

  /* ---------- mobile menu ---------- */
  var menuBtn = $("#menuBtn"), menu = $("#sheetMenu");
  function setMenu(open) { menu.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单"); document.body.style.overflow = open ? "hidden" : ""; }
  menuBtn.addEventListener("click", function () { setMenu(menu.hidden); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) setMenu(false); });

  /* ---------- custom cursor + magnetic ---------- */
  if (fine && !reduce) {
    root.classList.add("has-cursor");
    var cur = $("#cursor"), lab = $("#cursorLabel"), cx = 0, cy = 0, tx = 0, ty = 0;
    addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; });
    (function loop() { cx += (tx - cx) * .25; cy += (ty - cy) * .25; cur.style.transform = "translate(" + cx + "px," + cy + "px)"; requestAnimationFrame(loop); })();
    function hideLabel() { cur.classList.toggle("is-label", false); }
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest && e.target.closest("[data-cursor]");
      if (t && !document.querySelector("dialog[open]")) { lab.textContent = t.getAttribute("data-cursor"); cur.classList.add("is-label"); } else hideLabel();
    });
    document.documentElement.addEventListener("pointerleave", hideLabel);
    document.addEventListener("pointerdown", hideLabel);
    $$(".magnetic").forEach(function (b) {
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * .25 + "px," + (e.clientY - r.top - r.height / 2) * .35 + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
    $$("[data-tilt]").forEach(function (c) {
      c.addEventListener("pointermove", function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty("--ry", (x - .5) * 4 + "deg"); c.style.setProperty("--rx", (.5 - y) * 4 + "deg"); c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%"); });
      c.addEventListener("pointerleave", function () { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------- faber sticky story ---------- */
  var steps = $$(".story__step"), scenes = $$("#faberStage .scene"), dots = $$("#faberDots i");
  var curStep = -1;
  function setStep(n) {
    if (n === curStep) return; curStep = n;
    steps.forEach(function (s, i) { s.classList.toggle("is-active", i === n); });
    scenes.forEach(function (s, i) { s.classList.toggle("is-on", i === n); });
    dots.forEach(function (d, i) { d.classList.toggle("on", i <= n); });
  }
  setStep(0);
  // A step takes over only when its title (not its padded box) has scrolled up to the switch line.
  var heads = steps.map(function (s) { return $("h3", s); }), stTick = false;
  function pickStep() {
    stTick = false;
    var line = innerHeight * (innerWidth <= 900 ? .62 : .5), n = 0;
    heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < line) n = i; });
    setStep(n);
  }
  addEventListener("scroll", function () { if (!stTick) { stTick = true; requestAnimationFrame(pickStep); } }, { passive: true });
  addEventListener("resize", pickStep);
  pickStep();

  /* ---------- telecom goals ---------- */
  var goals = [
    { h: "让业务人员少做重复活", p: "报告、话务小结和坐席辅助，把原本靠人工整理的工作交给系统。", s: [["报告生成", "从约半天缩短到 5 分钟内"], ["话务小结", "通话结束自动生成"], ["坐席辅助", "通话中给坐席提示"]] },
    { h: "让客户自助更顺", p: "用智能语音导航等能力改善自助服务体验。", s: [["智能语音导航", "识别准确率 70.34% → 91.23%"]] },
    { h: "集团和省侧用同一套底座", p: "推动集团与省侧复用数据与算力能力，各省不再各建一套。", s: [["数据能力复用", "集团与省侧共用"], ["算力能力复用", "集团与省侧共用"], ["覆盖", "31 个省、10 万余名业务人员"]] }
  ];
  var gTabs = $$(".goals__tabs [data-goal]"), gPanel = $("#goalPanel");
  function renderGoal(i) {
    gTabs.forEach(function (t, k) { t.setAttribute("aria-selected", String(k === i)); });
    var g = goals[i];
    gPanel.innerHTML = '<div><h3>' + esc(g.h) + '</h3><p>' + esc(g.p) + '</p></div><div class="goals__scenes">' +
      g.s.map(function (x) { return "<div><b>" + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></div>"; }).join("") + "</div>";
  }
  gTabs.forEach(function (t, k) {
    t.addEventListener("click", function () { renderGoal(k); });
    t.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var n = (k + (e.key === "ArrowRight" ? 1 : 2)) % 3; gTabs[n].focus(); renderGoal(n); } });
  });
  var goalCur = 0;
  gTabs.forEach(function (t, k) { t.addEventListener("click", function () { goalCur = k; }); });
  function lockGoalHeight() {
    gPanel.style.setProperty("--gh", "0px"); var mx = 0;
    for (var i = goals.length - 1; i >= 0; i--) { renderGoal(i); mx = Math.max(mx, gPanel.offsetHeight); }
    gPanel.style.setProperty("--gh", mx + "px");
    renderGoal(goalCur);
  }
  lockGoalHeight();
  var rzT; addEventListener("resize", function () { clearTimeout(rzT); rzT = setTimeout(lockGoalHeight, 200); });

  /* ---------- career accordion ---------- */
  $$(".job__row").forEach(function (b) {
    b.addEventListener("click", function () { var li = b.parentElement, open = !li.classList.contains("open"); li.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); });
  });
  var firstJob = $(".job"); if (firstJob) { firstJob.classList.add("open"); $(".job__row", firstJob).setAttribute("aria-expanded", "true"); }

  /* ---------- drag-to-scroll rail ---------- */
  var rail = $("#dirRail");
  if (rail && fine) {
    var down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener("pointerdown", function (e) { down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add("drag"); });
    addEventListener("pointerup", function () { down = false; rail.classList.remove("drag"); });
    rail.addEventListener("pointermove", function (e) { if (!down) return; var d = e.clientX - sx; if (Math.abs(d) > 4) moved = true; rail.scrollLeft = sl - d; });
    rail.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  if (rail) {
    var rp = $("#railPrev"), rn = $("#railNext");
    function railStep(d) { var c = rail.firstElementChild; var w = c ? c.getBoundingClientRect().width + 16 : 300; rail.scrollBy({ left: d * w, behavior: reduce ? "auto" : "smooth" }); }
    function railState() {
      var scrollable = rail.scrollWidth > rail.clientWidth + 4;
      rp.parentElement.hidden = !scrollable;
      if (scrollable) rail.setAttribute("data-cursor", "拖动"); else rail.removeAttribute("data-cursor");
      rp.disabled = rail.scrollLeft < 4; rn.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    }
    rp.addEventListener("click", function () { railStep(-1); }); rn.addEventListener("click", function () { railStep(1); });
    rail.setAttribute("tabindex", "0");
    rail.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); railStep(1); } if (e.key === "ArrowLeft") { e.preventDefault(); railStep(-1); } });
    rail.addEventListener("scroll", railState, { passive: true }); addEventListener("resize", railState); railState();
  }

  /* ---------- image zoom ---------- */
  var zoom = $("#zoom"), zImg = $("#zoomImg"), zCap = $("#zoomCap"), zList = $$("[data-zoom]"), zi = 0;
  function showZoom(i) {
    zi = (i + zList.length) % zList.length; var img = zList[zi];
    zImg.style.opacity = 0; zImg.onload = function () { zImg.style.transition = "opacity .35s"; zImg.style.opacity = 1; };
    zImg.src = img.src; zImg.alt = img.alt;
    zCap.textContent = (zi + 1) + " / " + zList.length + " · " + img.alt;
    if (!zoom.open) { zoom.showModal(); document.body.style.overflow = "hidden"; }
  }
  zList.forEach(function (img, i) { (img.closest("figure") || img).addEventListener("click", function () { showZoom(i); }); });
  $("#zoomClose").addEventListener("click", function () { zoom.close(); });
  $("#zoomPrev").addEventListener("click", function () { showZoom(zi - 1); });
  $("#zoomNext").addEventListener("click", function () { showZoom(zi + 1); });
  zoom.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") showZoom(zi + 1); if (e.key === "ArrowLeft") showZoom(zi - 1); });
  zoom.addEventListener("click", function (e) { if (e.target === zoom || e.target === zImg) zoom.close(); });
  zoom.addEventListener("close", function () { if (!document.getElementById("viewer").open) document.body.style.overflow = ""; });

  /* ---------- works library + viewer ---------- */
  var works = (window.WORKS || []).slice();
  var lib = $("#lib"), filter = "all";
  var TYPE = { html: "交互原型", link: "链接", image: "图片" };
  function renderLib() {
    lib.innerHTML = works.filter(function (w) {
      return filter === "all" || w.type === filter;
    }).map(function (w) {
      var cover = w.cover ? '<img src="' + esc(w.cover) + '" alt="" loading="lazy">' : '<span class="work__ph">' + esc((w.title || "").slice(0, 1)) + "</span>";
      if (w.type === "html") {
        return '<a class="work" href="' + esc(w.src) + '" target="_blank" rel="noopener"><div class="work__cover">' + cover + '<span class="work__badge">' + TYPE[w.type] + '</span></div><div class="work__b"><b>' + esc(w.title) + '</b><span>' + esc(w.desc || "") + '</span><em>查看原型 ↗</em></div></a>';
      }
      return '<button type="button" class="work" data-open-work="' + esc(w.id) + '" data-cursor="查看"><div class="work__cover">' + cover + '<span class="work__badge">' + TYPE[w.type] + '</span></div><div class="work__b"><b>' + esc(w.title) + "</b><span>" + esc(w.desc || "") + "</span><em>在页面内打开 →</em></div></button>";
    }).join("");
  }
  renderLib();
  $$("#libFilter button").forEach(function (b) {
    b.addEventListener("click", function () {
      filter = b.getAttribute("data-f");
      $$("#libFilter button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      renderLib();
    });
  });

  var viewer = $("#viewer"), vBody = $("#viewerBody"), vTitle = $("#viewerTitle"), vType = $("#viewerType"), vOpen = $("#viewerOpen"), vNote = $("#viewerNote");
  function setSize(s) {
    vBody.classList.toggle("phone", s === "phone");
    $$("#viewerSize button").forEach(function (b) { var on = b.getAttribute("data-size") === s; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  }
  function openWork(id, push) {
    var w = works.find(function (item) { return item.id === id; });
    if (!w) return;
    if (w.type === "html") { location.replace(w.src); return; }
    vTitle.textContent = w.title; vType.textContent = TYPE[w.type];
    vOpen.href = w.src;
    vBody.innerHTML = "";
    if (w.type === "image") {
      var im = document.createElement("img"); im.src = w.src; im.alt = w.title; vBody.appendChild(im);
      $("#viewerSize").hidden = true;
    } else {
      var f = document.createElement("iframe");
      f.src = w.src; f.title = w.title; f.loading = "eager";
      f.setAttribute("allow", "fullscreen");
      vBody.appendChild(f);
      $("#viewerSize").hidden = false;
    }
    setSize(w.size || "full");
    vNote.textContent = w.note || (w.type === "link" ? "部分网站不允许被嵌入，如果上方是空白，点右上角 ↗ 在新窗口打开。" : "");
    if (!viewer.open) { viewer.showModal(); document.body.style.overflow = "hidden"; }
    if (push !== false && location.hash !== "#w-" + id) history.replaceState(null, "", "#w-" + id);
  }
  function closeViewer() { if (viewer.open) viewer.close(); }
  viewer.addEventListener("close", function () { vBody.innerHTML = ""; document.body.style.overflow = ""; if (/^#w-/.test(location.hash)) history.replaceState(null, "", "#library"); });
  $("#viewerClose").addEventListener("click", closeViewer);
  $$("#viewerSize button").forEach(function (b) { b.addEventListener("click", function () { setSize(b.getAttribute("data-size")); }); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-open-work]");
    if (t) { e.preventDefault(); openWork(t.getAttribute("data-open-work")); }
  });
  function fromHash() { var m = /^#w-([\w-]+)$/.exec(location.hash); if (m) openWork(m[1], false); }
  addEventListener("hashchange", fromHash); fromHash();
})();
