/* AI Stack — interactive behaviour. Plain JavaScript, no libraries, works from file:// */
(() => {
  "use strict";

  /* ================= Helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => Math.round(a + Math.random() * (b - a));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };

  const icon = (name, cls = "ic") =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  /* Logo tile for a tool ({logo|icon, name}) or a logo slug */
  const logo = (tool, size = "") => {
    if (typeof tool === "string") tool = { logo: tool, name: (LOGOS[tool] || {}).title || tool };
    const sz = size ? ` logo--${size}` : "";
    if (tool.logo) {
      const meta = LOGOS[tool.logo] || {};
      const full = meta.badge || meta.tile ? " logo--full" : "";
      return `<span class="logo${sz}${full}" title="${esc(tool.name)}"><img src="assets/logos/${tool.logo}.svg" alt="${esc(tool.name)} logo" loading="lazy" decoding="async" /></span>`;
    }
    return `<span class="logo logo--icon${sz}" title="${esc(tool.name)}">${icon(tool.icon || "blocks")}</span>`;
  };

  const hydrateIcons = (root = document) => {
    $$("[data-icon]", root).forEach((el) => {
      if (el.dataset.iconDone) return;
      el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon));
      el.dataset.iconDone = "1";
    });
  };

  let toastTimer;
  const toast = (msg) => {
    const t = $("#toast");
    // A modal <dialog> sits in the browser's top layer; move the toast inside it so it stays visible
    const dlg = $("#modal");
    const host = dlg && dlg.open ? dlg : document.body;
    if (t.parentElement !== host) host.appendChild(t);
    t.textContent = msg;
    t.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-show"), 2600);
  };

  const ALL_CATS = [...CATEGORIES, ...AI_CATEGORIES];
  const catById = Object.fromEntries(ALL_CATS.map((c) => [c.id, c]));
  const tagClass = (tag) => "tag--" + String(tag).split(/[\s·/]/)[0].replace(/[^A-Za-z0-9-]/g, "");

  /* ================= Theme ================= */
  const themeBtn = $("#themeToggle");
  const applyTheme = (t) => {
    document.documentElement.dataset.theme = t;
    themeBtn.innerHTML = icon(t === "dark" ? "sun" : "moon");
    store.set("aistack.theme", t);
  };
  applyTheme(store.get("aistack.theme", "dark"));
  themeBtn.addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  /* ================= My Stack (state) ================= */
  const stack = new Set(store.get("aistack.mystack", []));
  const keyOf = (catId, name) => `${catId}|${name}`;
  const findTool = (key) => {
    const [catId, name] = key.split("|");
    const cat = catById[catId];
    const tool = cat && cat.tools.find((t) => t.name === name);
    return tool ? { cat, tool } : null;
  };
  const addBtn = (catId, name, withLabel = false) => {
    const key = keyOf(catId, name);
    const on = stack.has(key);
    return `<button class="btn btn--small${on ? " is-added" : ""}" data-add="${esc(key)}"${withLabel ? ' data-label="1"' : ""} aria-pressed="${on}" aria-label="${on ? "Remove" : "Add"} ${esc(name)} ${on ? "from" : "to"} My Stack" title="${on ? "Remove from" : "Add to"} My Stack">${icon(on ? "check" : "plus")}${withLabel ? `<span>${on ? "Added" : "Add"}</span>` : ""}</button>`;
  };
  // Update buttons in place (keeps keyboard focus on the button you pressed)
  const refreshAddButtons = () => {
    $$("[data-add]").forEach((b) => {
      const key = b.dataset.add;
      const on = stack.has(key);
      const name = key.split("|").slice(1).join("|");
      const withLabel = b.dataset.label === "1";
      b.classList.toggle("is-added", on);
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", `${on ? "Remove" : "Add"} ${name} ${on ? "from" : "to"} My Stack`);
      b.title = `${on ? "Remove from" : "Add to"} My Stack`;
      b.innerHTML = icon(on ? "check" : "plus") + (withLabel ? `<span>${on ? "Added" : "Add"}</span>` : "");
    });
  };
  const saveStack = (bump = true) => {
    store.set("aistack.mystack", [...stack]);
    $("#fabCount").textContent = stack.size;
    if (bump) {
      const fab = $("#fab");
      fab.classList.remove("is-bump");
      void fab.offsetWidth;
      fab.classList.add("is-bump");
    }
    refreshAddButtons();
    renderDrawer();
  };
  const toggleTool = (key) => {
    const found = findTool(key);
    if (!found) return;
    if (stack.has(key)) {
      stack.delete(key);
      toast(`Removed ${found.tool.name} from My Stack`);
    } else {
      stack.add(key);
      toast(`Added ${found.tool.name} to My Stack`);
    }
    saveStack();
  };

  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add], [data-remove]");
    if (add) { toggleTool(add.dataset.add || add.dataset.remove); return; }
    const open = e.target.closest("[data-open]");
    if (open) openModal(open.dataset.open);
  });

  /* ================= Hero ================= */
  const renderTower = (list) => {
    $("#tower").innerHTML = list.map(
      (c, i) => `<button class="tower__layer" style="--c:${c.color};animation-delay:${i * 50}ms" data-open="${c.id}" aria-label="Open ${esc(c.name)}">
        <span class="tower__icon">${icon(c.icon)}</span>
        <span class="tower__name">${esc(c.name)}</span>
        <span class="logo-row">${c.tools.filter((t) => t.logo).slice(0, 3).map((t) => logo(t)).join("")}</span>
      </button>`
    ).join("");
  };
  renderTower(CATEGORIES);
  $("#towerSwitch").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tower]");
    if (!b) return;
    $$("#towerSwitch [data-tower]").forEach((x) => x.setAttribute("aria-selected", x === b));
    renderTower(b.dataset.tower === "ai" ? AI_CATEGORIES : CATEGORIES);
  });

  const marqueeLogos = [];
  const seen = new Set();
  ALL_CATS.forEach((c) => c.tools.forEach((t) => {
    if (t.logo && !seen.has(t.logo)) { seen.add(t.logo); marqueeLogos.push(t); }
  }));
  const marqueeHTML = marqueeLogos.map((t) => `<span class="marquee__item">${logo(t)}${esc(t.name)}</span>`).join("");
  $("#marquee").innerHTML = marqueeHTML + marqueeHTML;
  $("#marquee").style.animationDuration = Math.round(marqueeLogos.length * 1.3) + "s";

  // tools & logos stat = every logo the site uses
  $("#statLogos").dataset.count = Object.keys(LOGOS).length;
  $("#statAi").dataset.count = AI_CATEGORIES.length;
  $("#statBase").dataset.count = CATEGORIES.length;
  // every lab tab, plus the Git lab and the database chooser
  $("#statLabs").dataset.count = $$("#labs [data-panel], #ai-labs [data-ailab-panel], #devops-labs [data-ops-panel]").length + 2;

  const countUp = (el) => {
    const target = +el.dataset.count;
    if (reduceMotion) { el.textContent = target; return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1200);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ================= Stack grid ================= */
  let activeGroup = "all";
  let query = "";
  const groupCount = (g) => (g === "all" ? CATEGORIES.length : CATEGORIES.filter((c) => c.group === g).length);
  $("#groupFilter").innerHTML = GROUPS.map(
    (g) => `<button class="chip${g.id === "all" ? " is-active" : ""}" data-group="${g.id}" role="tab" aria-selected="${g.id === "all"}">${esc(g.label)} <span class="count">${groupCount(g.id)}</span></button>`
  ).join("");
  $("#groupFilter").addEventListener("click", (e) => {
    const b = e.target.closest("[data-group]");
    if (!b) return;
    activeGroup = b.dataset.group;
    $$("#groupFilter .chip").forEach((c) => { c.classList.toggle("is-active", c === b); c.setAttribute("aria-selected", c === b); });
    renderCards();
  });
  $("#search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderCards(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault();
      $("#search").focus();
      $("#stack").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  });

  const matches = (c) => {
    if (!query) return true;
    const hay = [c.name, c.short, c.tagline, c.description, ...c.concepts, ...c.tools.map((t) => t.name + " " + (t.tag || ""))].join(" ").toLowerCase();
    return hay.includes(query);
  };
  function renderCards() {
    const list = CATEGORIES.filter((c) => (activeGroup === "all" || c.group === activeGroup) && matches(c));
    $("#cards").innerHTML = list.map((c, i) => {
      const logos = c.tools.filter((t) => t.logo);
      const shown = logos.slice(0, 5);
      const n = CATEGORIES.indexOf(c) + 1;
      return `<button class="card" style="--c:${c.color};animation-delay:${i * 40}ms" data-open="${c.id}" aria-label="Open ${esc(c.name)}">
        <div class="card__top"><span class="card__icon">${icon(c.icon)}</span><span class="card__num">${String(n).padStart(2, "0")}</span></div>
        <h3>${esc(c.name)}</h3>
        <span class="card__short">${esc(c.short)}</span>
        <p>${esc(c.tagline)}</p>
        <div class="card__foot">
          <span class="logo-row">${shown.map((t) => logo(t)).join("")}${logos.length > shown.length ? `<span class="more">+${logos.length - shown.length}</span>` : ""}</span>
          <span class="card__more">Explore ${icon("arrow-right")}</span>
        </div>
      </button>`;
    }).join("");
    $("#emptyState").hidden = list.length > 0;
  }
  renderCards();

  /* ================= Modal ================= */
  const modal = $("#modal");
  function openModal(id) {
    const c = catById[id];
    if (!c) return;
    const list = AI_CATEGORIES.includes(c) ? AI_CATEGORIES : CATEGORIES;
    const idx = list.indexOf(c);
    const prev = list[(idx - 1 + list.length) % list.length];
    const next = list[(idx + 1) % list.length];
    $("#modalBody").innerHTML = `
      <div class="m__hero" style="--c:${c.color}">
        <button class="icon-btn m__close" data-close aria-label="Close">${icon("x")}</button>
        <div class="m__top">
          <span class="m__icon">${icon(c.icon)}</span>
          <div><h2 id="modalTitle">${esc(c.name)}</h2><p>${esc(c.tagline)}</p></div>
        </div>
      </div>
      <div class="m__body">
        <p>${esc(c.description)}</p>
        <div class="aitip">${icon(c.tipLabel ? "lightbulb" : "sparkles")}<div><b>${esc(c.tipLabel || "In the AI era")}</b>${esc(c.aiTip)}</div></div>
        <div><p class="m__label">Key concepts</p><div class="m__concepts">${c.concepts.map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>
        <div><p class="m__label">Recommended tools · add them to My Stack</p>
          <div class="m__tools">${c.tools.map((t, i) => `
            <div class="trow" style="animation-delay:${i * 50}ms">${logo(t)}
              <div class="trow__txt"><h4>${esc(t.name)} ${t.tag ? `<span class="tag ${tagClass(t.tag)}">${esc(t.tag)}</span>` : ""}</h4><p>${esc(t.bestFor)}</p></div>
              ${addBtn(c.id, t.name)}
            </div>`).join("")}
          </div>
        </div>
        <div class="m__foot">
          ${c.lab ? `<button class="btn btn--primary" data-lab="${c.lab}" data-tab="${c.labTab || ""}">${icon("flask-conical")} Try it in the lab</button>` : "<span></span>"}
          <div class="m__nav">
            <button class="btn btn--small btn--ghost" data-open="${prev.id}">${icon("chevron-left")} ${esc(prev.name)}</button>
            <button class="btn btn--small btn--ghost" data-open="${next.id}">${esc(next.name)} ${icon("chevron-right")}</button>
          </div>
        </div>
      </div>`;
    $("#modalBody").scrollTop = 0;
    if (!modal.open) modal.showModal();
  }
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest("[data-close]")) modal.close();
    const lab = e.target.closest("[data-lab]");
    if (lab) {
      modal.close();
      if (lab.dataset.tab) ({ "ai-labs": selectAiLab, "devops-labs": selectOps }[lab.dataset.lab] || selectLab)(lab.dataset.tab);
      $("#" + lab.dataset.lab).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  });

  /* ================= Architecture flow ================= */
  let scenario = "normal";
  let flowRunning = false;
  $("#flow").innerHTML = FLOW.map((n, i) =>
    (i ? `<span class="flow__link" data-link="${i}" aria-hidden="true"></span>` : "") +
    `<button class="flow__node" data-node="${n.id}" ${n.cat ? `data-open="${n.cat}"` : ""} aria-label="${esc(n.name)}: ${esc(n.sub)}">
      ${logo(n.logo ? { logo: n.logo, name: n.sub } : { icon: n.icon, name: n.name })}
      <b>${esc(n.name)}</b><small>${esc(n.sub)}</small>
    </button>`
  ).join("");
  $("#flowSide").innerHTML = FLOW_SIDE.map((s) => `<button class="flow-side__item" data-side="${s.id}" data-open="${s.cat}">${logo({ logo: s.logo, name: s.name })}${esc(s.name)}</button>`).join("");
  $$('.flow__node:not([data-open])').forEach((n) => n.addEventListener("click", () =>
    toast(n.dataset.node === "user" ? "The user: a browser or mobile app sending requests" : "Your application code: business logic, APIs and calls to AI models")));

  $("#scenarioChips").innerHTML = Object.entries(SCENARIOS).map(([k, s]) => `<button class="chip${k === scenario ? " is-active" : ""}" data-scn="${k}">${esc(s.label)}</button>`).join("");
  $("#scenarioChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-scn]");
    if (!b || flowRunning) return;
    scenario = b.dataset.scn;
    $$("#scenarioChips .chip").forEach((c) => c.classList.toggle("is-active", c === b));
  });

  const flowLog = (time, who, text, cls = "") => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="t">${esc(time)}</span><span class="who">${esc(who)}</span><span class="${cls}">${esc(text)}</span>`;
    $("#flowLog").appendChild(li);
    $("#flowLog").scrollTop = 1e6;
  };
  $("#runFlow").addEventListener("click", async () => {
    if (flowRunning) return;
    flowRunning = true;
    $("#runFlow").disabled = true;
    $$("#scenarioChips .chip").forEach((c) => (c.disabled = true));
    const nodes = $$(".flow__node");
    nodes.forEach((n) => n.classList.remove("is-active", "is-ok", "is-bad", "is-skipped"));
    $$(".flow__link").forEach((l) => l.classList.remove("is-active"));
    $$(".flow-side__item").forEach((s) => s.classList.remove("is-active"));
    $("#flowLog").innerHTML = "";
    $("#flowTotal").textContent = "";
    const pace = reduceMotion ? 150 : 1;
    let total = 0, prev = -1, last = null;
    for (const [nodeId, text, ms, status, side] of SCENARIOS[scenario].steps) {
      const idx = FLOW.findIndex((n) => n.id === nodeId);
      if (prev >= 0 && idx > prev) {
        for (let k = prev + 1; k <= idx; k++) {
          const l = $(`[data-link="${k}"]`);
          l.classList.remove("is-active"); void l.offsetWidth; l.classList.add("is-active");
        }
        await sleep(450 / pace);
      }
      nodes.forEach((n) => n.classList.remove("is-active"));
      nodes[idx].classList.add("is-active");
      if (side) $(`[data-side="${side}"]`).classList.add("is-active");
      total += ms;
      flowLog(`+${total}ms`, FLOW[idx].name, text, status || "");
      prev = idx;
      last = { idx, status };
      await sleep(850 / pace);
    }
    nodes.forEach((n) => n.classList.remove("is-active"));
    if (last.status === "bad") {
      nodes[last.idx].classList.add("is-bad");
      nodes.forEach((n, i) => { if (i > last.idx) n.classList.add("is-skipped"); });
      flowLog("blocked", "Result", "The request was stopped before it reached your app server and database. That's this layer doing its job.", "bad");
    } else {
      nodes[last.idx].classList.add("is-ok");
      nodes[0].classList.add("is-ok");
      flowLog(`${total}ms`, "Result", `Response delivered to the user in ${total} ms`, "ok");
    }
    $("#flowTotal").textContent = `${total} ms total`;
    flowRunning = false;
    $("#runFlow").disabled = false;
    $$("#scenarioChips .chip").forEach((c) => (c.disabled = false));
  });

  /* ================= Git lab ================= */
  const REMOTE_URL = "https://github.com/you/ai-stack-demo.git";
  const START_FILES = ["index.html", "app.js", "README.md"];
  const NEW_FILES = ["styles.css", "api/users.js", "utils/cache.js", ".gitignore", "tests/app.test.js"];
  const TEAM_COMMITS = [
    ["Add login API", "api/auth.js", "Priya"],
    ["Fix typo in README", "README.md", "Rahul"],
    ["Add Redis caching", "utils/redis.js", "Sara"],
    ["Add Stripe checkout", "api/payments.js", "Arjun"],
  ];
  let G;
  const gitReset = () => {
    G = { inited: false, remote: false, files: Object.fromEntries(START_FILES.map((f) => [f, "untracked"])), staged: new Set(), local: [], remoteCommits: [], done: new Set(), teamIdx: 0, lastEdit: null, history: [], hIdx: 0, celebrated: false };
    $("#gitOut").innerHTML = "";
    out("Welcome to the Git lab! 👋", "info");
    out("Your project folder has 3 files that Git doesn't track yet.", "info");
    out("Type help, or click a command below. Start with: git init", "info");
    renderGit();
  };
  const hash = () => Math.random().toString(16).slice(2, 9).padEnd(7, "0");
  const out = (text, cls = "") => {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.textContent = text;
    $("#gitOut").appendChild(d);
    $("#gitOut").scrollTop = 1e6;
  };
  const pulse = (zone) => {
    const z = $(`[data-zone="${zone}"]`);
    if (!z) return;
    z.classList.remove("is-pulse"); void z.offsetWidth; z.classList.add("is-pulse");
  };
  const STEPS = ["init", "add", "commit", "push", "pull"];
  const markDone = (s) => {
    if (G.done.has(s)) return;
    G.done.add(s);
    if (!G.celebrated && STEPS.every((x) => G.done.has(x))) {
      G.celebrated = true;
      setTimeout(() => toast("🎉 You've mastered the 5 Git basics!"), 400);
    }
  };

  function renderGit() {
    $("#gitChecklist").innerHTML = STEPS.map((s) => `<li class="${G.done.has(s) ? "is-done" : ""}"><span class="tick">${icon("check")}</span>git ${s}</li>`).join("");
    const work = Object.entries(G.files).filter(([f, s]) => s !== "clean" && !G.staged.has(f));
    const clean = Object.entries(G.files).filter(([, s]) => s === "clean");
    const fileChip = (f, s) => `<div class="file file--${s}" title="${s}">${icon(s === "staged" ? "circle-check" : "file")}<span>${esc(f)}</span></div>`;
    const commitEl = (c) => `<div class="commit${c.team ? " is-team" : ""}"><div><b>${c.hash}</b><span>${esc(c.msg)}</span></div></div>`;
    const commitList = (list) => {
      const recent = list.slice(-4).reverse();
      return recent.map(commitEl).join("") + (list.length > 4 ? `<p class="zone__empty">+ ${list.length - 4} older commit(s)</p>` : "");
    };
    $("#gitZones").innerHTML = `
      <div class="zone" data-zone="work">
        <div class="zone__head"><span class="zi">${icon("hard-drive")}</span>Working folder</div>
        <div class="zone__via">your files on disk</div>
        ${work.map(([f, s]) => fileChip(f, s)).join("")}
        ${clean.map(([f]) => fileChip(f, "clean")).join("")}
        ${!work.length && !clean.length ? '<p class="zone__empty">empty</p>' : ""}
      </div>
      <div class="zone" data-zone="stage">
        <div class="zone__head"><span class="zi">${icon("layers")}</span>Staging area</div>
        <div class="zone__via">← git add</div>
        ${!G.inited ? '<p class="zone__empty">run git init first</p>' : G.staged.size ? [...G.staged].map((f) => fileChip(f, "staged")).join("") : '<p class="zone__empty">nothing staged</p>'}
      </div>
      <div class="zone" data-zone="local">
        <div class="zone__head"><img class="logo--sm" src="assets/logos/git.svg" alt="" width="22" height="22" />Local repo</div>
        <div class="zone__via">← git commit</div>
        ${!G.inited ? '<p class="zone__empty">no .git folder yet</p>' : G.local.length ? commitList(G.local) : '<p class="zone__empty">no commits yet</p>'}
      </div>
      <div class="zone" data-zone="remote">
        <div class="zone__head">${logo({ logo: "github", name: "GitHub" }, "sm")}GitHub</div>
        <div class="zone__via">← git push · git pull →</div>
        ${!G.remote ? '<p class="zone__empty">no remote connected</p>' : G.remoteCommits.length ? commitList(G.remoteCommits) : '<p class="zone__empty">empty repository</p>'}
      </div>`;
    const nextMsg = G.local.length ? (G.lastEdit ? `Update ${G.lastEdit}` : "Update files") : "Initial commit";
    const cmds = ["git init", "git status", "git add .", `git commit -m "${nextMsg}"`, `git remote add origin ${REMOTE_URL}`, "git push -u origin main", "git pull", "git log --oneline"];
    $("#gitButtons").innerHTML = cmds.map((c) => `<button class="chip" data-cmd="${esc(c)}">${esc(c.length > 34 ? c.slice(0, 31) + "…" : c)}</button>`).join("");
  }

  const NOT_REPO = () => { out("fatal: not a git repository (or any of the parent directories): .git", "err"); out("hint: run git init first", "info"); };
  const changed = () => Object.entries(G.files).filter(([f, s]) => s !== "clean" && !G.staged.has(f)).map(([f]) => f);

  function runGit(raw) {
    const line = raw.trim();
    if (!line) return;
    out(line, "cmd");
    G.history.push(line);
    G.hIdx = G.history.length;
    const [cmd, sub, ...args] = line.split(/\s+/);
    if (cmd === "clear") { $("#gitOut").innerHTML = ""; return; }
    if (cmd === "help") {
      out("Commands you can try:", "hl");
      ["git init                 start tracking this folder", "git status               see what changed", "git add . | git add <f>  stage files for the next commit", 'git commit -m "message"  save a snapshot', `git remote add origin <url>  connect to GitHub`, "git push                 upload commits to GitHub", "git pull                 download your team's commits", "git log --oneline        list commits", "ls · clear"].forEach((l) => out("  " + l, "info"));
      return;
    }
    if (cmd === "ls") { out(Object.keys(G.files).join("   ")); return; }
    if (cmd !== "git") { out(`zsh: command not found: ${cmd}`, "err"); out("hint: type help to see what you can try", "info"); return; }

    switch (sub) {
      case undefined: out("usage: git <command>. Try: git init", "info"); break;
      case "init":
        if (G.inited) out("Reinitialized existing Git repository in ~/ai-stack-demo/.git/");
        else { G.inited = true; out("Initialized empty Git repository in ~/ai-stack-demo/.git/", "ok"); markDone("init"); pulse("local"); }
        break;
      case "status": {
        if (!G.inited) return NOT_REPO();
        out("On branch main");
        const st = [...G.staged];
        const mod = changed().filter((f) => G.files[f] === "modified");
        const untr = changed().filter((f) => G.files[f] === "untracked");
        if (st.length) { out("Changes to be committed:"); st.forEach((f) => out(`        ${G.files[f] === "untracked" ? "new file" : "modified"}:   ${f}`, "ok")); }
        if (mod.length) { out('Changes not staged for commit:  (use "git add")'); mod.forEach((f) => out(`        modified:   ${f}`, "err")); }
        if (untr.length) { out('Untracked files:  (use "git add" to include them)'); untr.forEach((f) => out(`        ${f}`, "err")); }
        if (!st.length && !mod.length && !untr.length) out("nothing to commit, working tree clean");
        const ahead = G.local.filter((c) => !G.remoteCommits.some((r) => r.hash === c.hash)).length;
        if (G.remote && ahead) out(`Your branch is ahead of 'origin/main' by ${ahead} commit(s). (use "git push")`, "hl");
        break;
      }
      case "add": {
        if (!G.inited) return NOT_REPO();
        if (!args.length) { out("Nothing specified, nothing added. Try: git add .", "info"); break; }
        const target = args[0] || ".";
        const list = target === "." || target === "-A" || target === "--all" ? changed() : changed().filter((f) => f === target);
        if (target !== "." && target !== "-A" && target !== "--all" && !G.files[target]) { out(`fatal: pathspec '${target}' did not match any files`, "err"); break; }
        if (!list.length) { out("(nothing new to add)", "info"); break; }
        list.forEach((f) => G.staged.add(f));
        out(`staged ${list.length} file(s): ${list.join(", ")}`, "ok");
        markDone("add"); pulse("stage");
        break;
      }
      case "commit": {
        if (!G.inited) return NOT_REPO();
        const m = line.match(/-m\s+(["'])(.+?)\1|-m\s+(\S.*)$/);
        const msg = m ? (m[2] || m[3]).trim() : "";
        if (!msg) { out('error: add a message, e.g. git commit -m "Initial commit"', "err"); break; }
        if (!G.staged.size) {
          out(changed().length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : "nothing to commit, working tree clean", changed().length ? "err" : "");
          break;
        }
        const c = { hash: hash(), msg, files: [...G.staged] };
        G.local.push(c);
        c.files.forEach((f) => (G.files[f] = "clean"));
        out(`[main ${c.hash}] ${msg}`, "ok");
        out(` ${c.files.length} file(s) changed`);
        G.staged.clear();
        G.lastEdit = null;
        markDone("commit"); pulse("local");
        break;
      }
      case "remote": {
        if (!G.inited) return NOT_REPO();
        if (args[0] === "add" && args[1] && args[2]) {
          if (G.remote) { out("error: remote origin already exists.", "err"); break; }
          G.remote = true;
          out(`✓ remote 'origin' → ${args[2]}`, "ok"); pulse("remote");
        } else if (args[0] === "-v") {
          G.remote ? (out(`origin  ${REMOTE_URL} (fetch)`), out(`origin  ${REMOTE_URL} (push)`)) : out("(no remotes)", "info");
        } else out(`usage: git remote add origin ${REMOTE_URL}`, "info");
        break;
      }
      case "push": {
        if (!G.inited) return NOT_REPO();
        if (!G.remote) { out("fatal: No configured push destination.", "err"); out(`hint: connect GitHub first: git remote add origin ${REMOTE_URL}`, "info"); break; }
        if (!G.local.length) { out("error: src refspec main does not match any (make a commit first)", "err"); break; }
        const behind = G.remoteCommits.filter((r) => !G.local.some((c) => c.hash === r.hash));
        if (behind.length) {
          out(" ! [rejected]        main -> main (fetch first)", "err");
          out("hint: GitHub has commits you don't have locally. Run git pull first, then push again.", "info");
          break;
        }
        const ahead = G.local.filter((c) => !G.remoteCommits.some((r) => r.hash === c.hash));
        if (!ahead.length) { out("Everything up-to-date"); markDone("push"); break; }
        G.remoteCommits.push(...ahead);
        out(`To ${REMOTE_URL}`);
        out(`   ${ahead[0].hash}..${ahead[ahead.length - 1].hash}  main -> main  (${ahead.length} commit(s) uploaded)`, "ok");
        markDone("push"); pulse("remote");
        break;
      }
      case "pull": {
        if (!G.inited) return NOT_REPO();
        if (!G.remote) { out("fatal: No remote repository specified.", "err"); out(`hint: git remote add origin ${REMOTE_URL}`, "info"); break; }
        const missing = G.remoteCommits.filter((r) => !G.local.some((c) => c.hash === r.hash));
        if (!missing.length) { out("Already up to date."); markDone("pull"); break; }
        const hadLocalOnly = G.local.some((c) => !G.remoteCommits.some((r) => r.hash === c.hash));
        G.local.push(...missing);
        missing.forEach((c) => c.files.forEach((f) => (G.files[f] = "clean")));
        out(`From ${REMOTE_URL}`);
        missing.forEach((c) => out(` ${c.files.join(", ")}  ← ${c.msg}`, "ok"));
        if (hadLocalOnly) {
          const mc = { hash: hash(), msg: "Merge origin/main", files: [] };
          G.local.push(mc);
          out(`Merge made by the 'ort' strategy. (${mc.hash})`, "hl");
          out("hint: now git push to share the merge", "info");
        } else out("Fast-forward", "ok");
        markDone("pull"); pulse("local"); pulse("work");
        break;
      }
      case "log": {
        if (!G.inited) return NOT_REPO();
        if (!G.local.length) { out("fatal: your current branch 'main' does not have any commits yet", "err"); break; }
        G.local.slice().reverse().forEach((c, i) => out(`${c.hash} ${i === 0 ? "(HEAD -> main) " : ""}${c.msg}`, i === 0 ? "hl" : ""));
        break;
      }
      case "branch": out("* main"); out("(branching is beyond this mini lab: master init → add → commit → push → pull first!)", "info"); break;
      case "diff": {
        if (!G.inited) return NOT_REPO();
        const mod = changed().filter((f) => G.files[f] === "modified");
        mod.length ? mod.forEach((f) => { out(`diff --git a/${f} b/${f}`, "hl"); out("+ // new changes", "ok"); }) : out("(no unstaged changes)", "info");
        break;
      }
      default: out(`git: '${sub}' is not a git command in this lab. Type help.`, "err");
    }
    renderGit();
  }

  $("#gitForm").addEventListener("submit", (e) => { e.preventDefault(); const v = $("#gitInput").value; $("#gitInput").value = ""; runGit(v); });
  $("#gitInput").addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && G.hIdx > 0) { G.hIdx--; e.target.value = G.history[G.hIdx]; e.preventDefault(); }
    if (e.key === "ArrowDown") { G.hIdx = Math.min(G.history.length, G.hIdx + 1); e.target.value = G.history[G.hIdx] || ""; e.preventDefault(); }
  });
  $("#gitButtons").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-cmd]");
    if (!b) return;
    const cmd = b.dataset.cmd;
    const input = $("#gitInput");
    if (!reduceMotion) {
      for (let i = 1; i <= cmd.length; i += 2) { input.value = cmd.slice(0, i); await sleep(8); }
    }
    input.value = "";
    runGit(cmd);
  });
  $("#gitEdit").addEventListener("click", () => {
    const cleanFiles = Object.keys(G.files).filter((f) => G.files[f] === "clean");
    let f;
    if (cleanFiles.length && Math.random() < 0.6) { f = cleanFiles[rand(0, cleanFiles.length - 1)]; G.files[f] = "modified"; G.staged.delete(f); }
    else {
      f = NEW_FILES.find((n) => !G.files[n]) || `notes-${Object.keys(G.files).length}.md`;
      G.files[f] = "untracked";
    }
    G.lastEdit = f;
    out(`# ✏️  You edited ${f}`, "hl");
    pulse("work");
    renderGit();
  });
  $("#gitTeammate").addEventListener("click", () => {
    if (!G.remote || !G.remoteCommits.length) { toast("Push your first commit to GitHub, then your teammate can push too"); return; }
    const [msg, file, author] = TEAM_COMMITS[G.teamIdx++ % TEAM_COMMITS.length];
    G.remoteCommits.push({ hash: hash(), msg: `${msg} (by ${author})`, files: [file], team: true, author });
    out(`# 👩‍💻 ${author} pushed "${msg}" to GitHub. Run git pull to get it.`, "hl");
    pulse("remote");
    renderGit();
  });
  $("#gitReset").addEventListener("click", gitReset);
  gitReset();

  /* ================= Database chooser ================= */
  const dbTools = catById.databases.tools;
  const dbSlugTool = (slug) => dbTools.find((t) => t.logo === slug);
  $("#dbTypes").innerHTML = Object.entries(DB_TYPES).map(([k, t]) => `
    <div class="dbtype" data-type="${k}">
      <div class="dbtype__head"><span class="zi">${icon(t.icon)}</span><h3>${esc(t.title)}</h3></div>
      <p>${esc(t.text)}</p>
      <pre>${t.sample}</pre>
      <div class="logo-row">${dbTools.filter((x) => x.tag === k).map((x) => logo(x)).join("")}</div>
    </div>`).join("");
  $("#dbOptions").innerHTML = DB_USECASES.map((u) => `<button class="opt" role="radio" aria-checked="false" data-uc="${u.id}"><span class="radio"></span>${esc(u.label)}<span class="tag tag--${u.type}">${u.type}</span></button>`).join("");
  const pickDb = (id) => {
    const u = DB_USECASES.find((x) => x.id === id);
    $$("#dbOptions .opt").forEach((o) => o.setAttribute("aria-checked", o.dataset.uc === id));
    $$(".dbtype").forEach((d) => d.classList.toggle("is-active", d.dataset.type === u.type));
    $("#dbResult").innerHTML = `
      <p class="m__label">Recommended for “${esc(u.label)}”</p>
      ${u.pick.map((slug, i) => { const t = dbSlugTool(slug); return `<div class="rec" style="animation-delay:${i * 80}ms">${logo(t, "lg")}<div><h4>${esc(t.name)} <span class="tag tag--${t.tag}">${t.tag}</span></h4><p>${esc(t.bestFor)}</p></div>${addBtn("databases", t.name)}</div>`; }).join("")}
      <div class="why">${icon("lightbulb")}<div>${esc(u.why)}</div></div>`;
    $("#dbResult").style.animation = "none"; void $("#dbResult").offsetWidth; $("#dbResult").style.animation = "";
  };
  $("#dbOptions").addEventListener("click", (e) => { const o = e.target.closest("[data-uc]"); if (o) pickDb(o.dataset.uc); });
  pickDb("rag");

  /* ================= Labs: tabs ================= */
  function selectLab(tab) {
    $$("#labTabs [data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab));
    $$("#labs [data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab));
  }
  $("#labTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) selectLab(b.dataset.tab); });
  selectLab("cache");

  /* ---- Cache ---- */
  const C = { entry: null, hits: 0, miss: 0, hist: [], busy: false };
  const CACHE_TTL = 15000;
  const renderCache = () => {
    $("#cacheHits").textContent = C.hits;
    $("#cacheMiss").textContent = C.miss;
    const tot = C.hits + C.miss;
    $("#cacheRate").textContent = tot ? Math.round((C.hits / tot) * 100) + "%" : "0%";
    $("#cacheBars").innerHTML = C.hist.length
      ? C.hist.map((h) => `<div class="bar bar--${h.hit ? "hit" : "miss"}" style="height:${Math.max(3, (h.ms / 170) * 100)}%" title="${h.hit ? "Cache hit" : "Database"}: ${h.ms} ms"><span>${h.ms}ms</span></div>`).join("")
      : '<p class="muted">Response times will appear here</p>';
  };
  setInterval(() => {
    const left = C.entry ? C.entry - Date.now() : 0;
    if (C.entry && left <= 0) C.entry = null;
    $("#cacheTTL").textContent = C.entry ? (left / 1000).toFixed(1) + "s" : "—";
  }, 200);
  $("#cacheFetch").addEventListener("click", async () => {
    if (C.busy) return;
    C.busy = true;
    const on = $("#cacheOn").checked;
    const hit = on && C.entry && C.entry > Date.now();
    const ms = hit ? rand(1, 4) : rand(95, 160);
    $("#cacheFetch").disabled = true;
    await sleep(hit ? 40 : ms * 2);
    hit ? C.hits++ : C.miss++;
    if (!hit && on) C.entry = Date.now() + CACHE_TTL;
    C.hist.push({ hit, ms });
    if (C.hist.length > 16) C.hist.shift();
    renderCache();
    if (!hit) toast(on ? "Cache MISS → read from the database, then stored in Redis for 15 s" : "Cache disabled → every request hits the database");
    $("#cacheFetch").disabled = false;
    C.busy = false;
  });
  $("#cacheFlush").addEventListener("click", () => { C.entry = null; toast("Cache flushed: the next request will hit the database"); });
  $("#cacheOn").addEventListener("change", (e) => { if (!e.target.checked) C.entry = null; });
  renderCache();

  /* ---- Rate limit ---- */
  const R = { tokens: 5, cap: 5, ok: 0, blocked: 0, lastRefill: Date.now() };
  const renderBucket = () => {
    $("#rateBucket").innerHTML = Array.from({ length: R.cap }, (_, i) => `<span class="token${i < R.tokens ? "" : " is-empty"}"></span>`).join("");
    $("#rateBucket").setAttribute("aria-label", `${R.tokens} of ${R.cap} tokens left`);
    $("#rateOk").textContent = R.ok;
    $("#rateBlocked").textContent = R.blocked;
  };
  setInterval(() => { if (R.tokens < R.cap) { R.tokens++; renderBucket(); } }, 2000);
  const rateSend = () => {
    const li = document.createElement("li");
    const time = new Date().toLocaleTimeString([], { hour12: false });
    if (R.tokens > 0) {
      R.tokens--; R.ok++;
      li.innerHTML = `<span class="s200">200</span><span>POST /api/chat</span><span class="muted">${time} · ${R.tokens} left</span>`;
    } else {
      R.blocked++;
      li.innerHTML = `<span class="s429">429</span><span>Too Many Requests</span><span class="muted">${time} · retry soon</span>`;
    }
    const log = $("#rateLog");
    log.appendChild(li);
    while (log.children.length > 7) log.firstElementChild.remove();
    renderBucket();
  };
  $("#rateSend").addEventListener("click", rateSend);
  $("#rateSpam").addEventListener("click", async () => {
    $("#rateSpam").disabled = true;
    const okBefore = R.ok, blockedBefore = R.blocked;
    for (let i = 0; i < 10; i++) { rateSend(); await sleep(110); }
    $("#rateSpam").disabled = false;
    toast(`Bot burst: ${R.ok - okBefore} allowed, ${R.blocked - blockedBefore} blocked with 429. Your servers and AI bill are safe.`);
  });
  renderBucket();

  /* ---- JWT ---- */
  const b64url = (str) => btoa(unescape(encodeURIComponent(str))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const SECRET = "demo-secret-key";
  async function sign(data) {
    try {
      if (!crypto.subtle) throw new Error("no subtle");
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
      return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
    } catch {
      // Fallback for browsers without Web Crypto on file://: a simple (non-secure) hash, for display only
      let h1 = 0x811c9dc5, out = "";
      for (let r = 0; r < 4; r++) { for (const ch of SECRET + data + r) { h1 ^= ch.charCodeAt(0); h1 = Math.imul(h1, 16777619) >>> 0; } out += h1.toString(36); }
      return out.slice(0, 43);
    }
  }
  const J = { header: null, payload: null, sig: null };
  const renderJwt = (h, p, s, verdict) => {
    const hs = JSON.stringify(h), ps = JSON.stringify(p);
    $("#jwtOut").innerHTML = `
      <p class="m__label">Encoded token</p>
      <div class="jwt__token"><span class="jwt__h">${b64url(hs)}</span><span class="jwt__dot">.</span><span class="jwt__p">${b64url(ps)}</span><span class="jwt__dot">.</span><span class="jwt__s">${esc(s)}</span></div>
      <div class="jwt__parts">
        <div class="jwt__part jwt__part--h"><h5>Header</h5><pre>${esc(JSON.stringify(h, null, 2))}</pre></div>
        <div class="jwt__part jwt__part--p"><h5>Payload (claims)</h5><pre>${esc(JSON.stringify(p, null, 2))}</pre></div>
        <div class="jwt__verdict ${verdict.ok ? "ok" : "bad"}">${icon(verdict.ok ? "shield-check" : "ban")}<span>${esc(verdict.text)}</span></div>
      </div>`;
  };
  $("#jwtForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const iat = Math.floor(Date.now() / 1000);
    J.header = { alg: "HS256", typ: "JWT" };
    J.payload = { sub: "user_42", name: $("#jwtName").value.trim() || "Guest", role: $("#jwtRole").value, iat, exp: iat + 3600 };
    J.sig = await sign(b64url(JSON.stringify(J.header)) + "." + b64url(JSON.stringify(J.payload)));
    renderJwt(J.header, J.payload, J.sig, { ok: true, text: "Signature valid ✓ The server trusts this token for 1 hour." });
    $("#jwtTamper").disabled = false;
  });
  $("#jwtTamper").addEventListener("click", async () => {
    if (!J.payload) return;
    const forged = { ...J.payload, role: J.payload.role === "admin" ? "superadmin" : "admin" };
    const expected = await sign(b64url(JSON.stringify(J.header)) + "." + b64url(JSON.stringify(forged)));
    const ok = expected === J.sig;
    renderJwt(J.header, forged, J.sig, { ok, text: `Role changed to "${forged.role}", but the old signature no longer matches → 401 Unauthorized. Without the server's secret key, no one can forge a valid token.` });
  });

  /* ---- Notifications ---- */
  const CHANNELS = {
    push: { label: "Push", icon: "smartphone", delay: 300, app: "AI Stack", providers: ["firebase", "amazon-sns"], names: ["Firebase Cloud Messaging", "Amazon SNS"] },
    sms: { label: "SMS", icon: "message-square", delay: 900, app: "Messages", providers: ["twilio", "exotel", "amazon-sns"], names: ["Twilio", "Exotel", "Amazon SNS"] },
    email: { label: "Email", icon: "mail", delay: 1400, app: "Mail", providers: ["amazon-ses", "sendgrid"], names: ["Amazon SES", "SendGrid"] },
  };
  let channel = "sms";
  $("#notifyChannels").innerHTML = Object.entries(CHANNELS).map(([k, c]) => `<button class="chip${k === channel ? " is-active" : ""}" data-ch="${k}">${icon(c.icon)} ${c.label}</button>`).join("");
  const renderHint = () => {
    const c = CHANNELS[channel];
    $("#notifyHint").innerHTML = `Usually sent with ${c.providers.map((p, i) => `${logo({ logo: p, name: c.names[i] })} ${esc(c.names[i])}`).join(" · ")}`;
  };
  $("#notifyChannels").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ch]");
    if (!b) return;
    channel = b.dataset.ch;
    $$("#notifyChannels .chip").forEach((x) => x.classList.toggle("is-active", x === b));
    renderHint();
  });
  renderHint();
  const tick = () => { $("#phoneTime").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""); };
  tick(); setInterval(tick, 30000);
  $("#notifySend").addEventListener("click", async () => {
    const c = CHANNELS[channel];
    const msg = $("#notifyMsg").value.trim() || "Hello from AI Stack!";
    const btn = $("#notifySend");
    btn.disabled = true;
    await sleep(c.delay);
    const tile = channel === "push"
      ? `<span class="logo logo--full"><img src="assets/favicon.svg" alt="" /></span>`
      : `<span class="logo logo--icon">${icon(c.icon)}</span>`;
    const title = channel === "email" ? "Your AI Stack receipt" : channel === "sms" ? "AI-STACK" : "AI Stack";
    const el = document.createElement("div");
    el.className = "notif";
    el.innerHTML = `${tile}<div><em>now</em><b>${esc(c.app)}${channel === "push" ? "" : " · " + esc(title)}</b>${esc(msg)}</div>`;
    const screen = $("#phoneScreen");
    screen.prepend(el);
    while (screen.children.length > 4) screen.lastElementChild.remove();
    toast(`${c.label} delivered in ~${(c.delay / 1000).toFixed(1)} s via ${c.names[0]}`);
    btn.disabled = false;
  });

  /* ================= Process ================= */
  let pIdx = 0, pTimer = null;
  $("#procSteps").innerHTML = PROCESS.map((s, i) => `<li><button class="pstep" data-step="${i}" aria-label="Step ${i + 1}: ${esc(s.name)}"><span class="pstep__dot">${icon(s.icon)}</span>${esc(s.short)}</button></li>`).join("");
  const renderStep = () => {
    const s = PROCESS[pIdx];
    $$(".pstep").forEach((b, i) => { b.classList.toggle("is-active", i === pIdx); b.classList.toggle("is-done", i < pIdx); b.setAttribute("aria-current", i === pIdx ? "step" : "false"); });
    $("#procFill").style.width = ((pIdx + 1) / PROCESS.length) * 100 + "%";
    $("#procDetail").innerHTML = `
      <div>
        <div class="pd__head"><span class="pd__icon">${icon(s.icon)}</span><div><span class="phase phase--${s.phase}">Step ${pIdx + 1} · ${s.phase}</span><h3>${esc(s.name)}</h3></div></div>
        <p>${esc(s.what)}</p>
        <div class="pd__facts">
          <div class="fact"><small>Who</small>${esc(s.who)}</div>
          <div class="fact"><small>Output</small>${esc(s.output)}</div>
        </div>
      </div>
      <div class="pd__side">
        <div><p class="m__label">Typical tools</p><div class="pd__tools">${s.tools.map((t) => `<span class="pd__tool">${logo(t)}${esc((LOGOS[t] || {}).title || t)}</span>`).join("")}</div></div>
        <div class="aitip">${icon("sparkles")}<div><b>How AI helps</b>${esc(s.ai)}</div></div>
      </div>`;
    $("#procDetail").style.animation = "none"; void $("#procDetail").offsetWidth; $("#procDetail").style.animation = "";
    // On narrow screens keep the active step visible by scrolling the step strip sideways only
    const ol = $("#procSteps");
    const li = $(".pstep.is-active").parentElement;
    if (ol.scrollWidth > ol.clientWidth) {
      ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 2 + li.offsetWidth / 2, behavior: reduceMotion ? "auto" : "smooth" });
    }
  };
  const stopPlay = () => { clearInterval(pTimer); pTimer = null; $("#procPlay").innerHTML = `${icon("play")} Play`; };
  const go = (i) => { pIdx = (i + PROCESS.length) % PROCESS.length; renderStep(); };
  $("#procSteps").addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) { stopPlay(); go(+b.dataset.step); } });
  $("#procPrev").addEventListener("click", () => { stopPlay(); go(pIdx - 1); });
  $("#procNext").addEventListener("click", () => { stopPlay(); go(pIdx + 1); });
  $("#procPlay").addEventListener("click", () => {
    if (pTimer) return stopPlay();
    if (pIdx === PROCESS.length - 1) go(0);
    $("#procPlay").innerHTML = `${icon("pause")} Pause`;
    pTimer = setInterval(() => { if (pIdx >= PROCESS.length - 1) { stopPlay(); toast("🚀 Shipped! From BRD to deployment."); return; } go(pIdx + 1); }, 3200);
  });
  renderStep();

  /* ================= AI editor ================= */
  const aiPrompt = $("#aiPrompt");
  aiPrompt.value = AI_DEMO.prompt;
  const lineHTML = (n, [kind, html], cls = "") => `<div class="ln ${cls}"><i>${n}</i><span>${html || " "}</span></div>`;
  const showOriginal = () => {
    const orig = AI_DEMO.code.filter(([k]) => k === "");
    $("#aiCode").innerHTML = orig.map((l, i) => lineHTML(i + 1, l)).join("");
    $("#aiFoot").innerHTML = `${icon("info")} Type a request in plain English and press Generate (this demo shows a pre-recorded answer).`;
  };
  let aiBusy = false;
  const generate = async () => {
    if (aiBusy) return;
    aiBusy = true;
    $("#aiGo").disabled = true;
    $("#aiFoot").innerHTML = `${icon("sparkles")} Cursor is reading userService.js and planning the change…`;
    await sleep(reduceMotion ? 50 : 900);
    $("#aiCode").innerHTML = "";
    for (let i = 0; i < AI_DEMO.code.length; i++) {
      const l = AI_DEMO.code[i];
      $("#aiCode").insertAdjacentHTML("beforeend", lineHTML(i + 1, l, l[0] === "+" ? "add" : l[0] === "c" ? "cmt" : ""));
      await sleep(reduceMotion ? 0 : l[0] === "+" ? 260 : 90);
    }
    $("#aiCode").lastElementChild.querySelector("span").insertAdjacentHTML("beforeend", '<span class="caret"></span>');
    const added = AI_DEMO.code.filter(([k]) => k === "+").length;
    $("#aiFoot").innerHTML = `<span style="color:#4ade80">${icon("circle-check")} ${added} lines added · 1 file changed</span>
      <button class="btn btn--small" id="aiAccept">${icon("check")} Accept</button>
      <button class="btn btn--small" id="aiReject">${icon("x")} Reject</button>`;
    $("#aiAccept").onclick = () => { toast("Change accepted. Now ask the AI to write a test for it!"); $("#aiFoot").innerHTML = `${icon("git-commit-horizontal")} Accepted. Next: git add . && git commit -m "Add Redis cache to getUser"`; };
    $("#aiReject").onclick = () => { showOriginal(); toast("Change rejected. You stay in control."); };
    $("#aiGo").disabled = false;
    aiBusy = false;
  };
  $("#aiGo").addEventListener("click", generate);
  aiPrompt.addEventListener("keydown", (e) => { if (e.key === "Enter") generate(); });
  showOriginal();

  const aiCodeTools = catById["ai-tools"].tools;
  $("#aiTools").innerHTML = aiCodeTools.slice(0, 6).map((t) => `<div class="tool-card">${logo(t)}<div><h4>${esc(t.name)} ${t.tag ? `<span class="tag">${esc(t.tag)}</span>` : ""}</h4><p>${esc(t.bestFor)}</p></div>${addBtn("ai-tools", t.name)}</div>`).join("") +
    `<button class="btn btn--ghost" data-open="ai-tools">${icon("layout-grid")} See all ${aiCodeTools.length} AI coding tools</button>`;
  $("#practices").innerHTML = AI_PRACTICES.map((p) => `<div class="practice"><span class="zi">${icon(p.icon)}</span><h4>${esc(p.title)}</h4><p>${esc(p.text)}</p></div>`).join("");

  /* ================= Growth ================= */
  $("#social").innerHTML = SOCIAL.map((s) => `<div class="soc">${logo(s)}<b>${esc(s.name)}</b><small>${esc(s.use)}</small></div>`).join("");
  $("#models").innerHTML = BIZ_MODELS.map((m) => `<div class="model"><span class="zi">${icon(m.icon)}</span><h4>${esc(m.name)}</h4><p>${esc(m.text)}</p><small><span class="pro">▲ ${esc(m.pro)}</span></small><small><span class="con">▼ ${esc(m.con)}</span></small></div>`).join("");

  const SLIDERS = [
    { id: "visitors", label: "Monthly visitors", min: 1000, max: 200000, step: 1000, val: 20000, fmt: (v) => v.toLocaleString() },
    { id: "conv", label: "Visitors who become paying users", min: 0.5, max: 10, step: 0.5, val: 2, fmt: (v) => v + "%" },
    { id: "price", label: "Price per user / month", min: 5, max: 100, step: 1, val: 15, fmt: (v) => "$" + v },
    { id: "aicost", label: "AI (LLM) cost per paying user / month", min: 0, max: 30, step: 0.5, val: 4, fmt: (v) => "$" + v },
    { id: "fixed", label: "Fixed infra cost / month (DB, cache, CDN…)", min: 0, max: 3000, step: 50, val: 300, fmt: (v) => "$" + v.toLocaleString() },
  ];
  $("#calc").innerHTML = SLIDERS.map((s) => `<div class="slider"><label for="s-${s.id}">${esc(s.label)} <output id="o-${s.id}"></output></label><input type="range" id="s-${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.val}" /></div>`).join("") +
    `<div class="calc__out"><div><b id="c-users">0</b><span>Paying users</span></div><div><b id="c-mrr">$0</b><span>Monthly revenue</span></div><div><b id="c-profit">$0</b><span>Monthly profit</span></div></div><div class="calc__verdict" id="c-verdict"></div>`;
  const money = (v) => (v < 0 ? "-$" : "$") + Math.abs(Math.round(v)).toLocaleString();
  const calc = () => {
    const v = Object.fromEntries(SLIDERS.map((s) => [s.id, +$("#s-" + s.id).value]));
    SLIDERS.forEach((s) => ($("#o-" + s.id).textContent = s.fmt(v[s.id])));
    const users = Math.round(v.visitors * (v.conv / 100));
    const mrr = users * v.price;
    const cost = users * v.aicost + v.fixed;
    const profit = mrr - cost;
    const margin = mrr ? (profit / mrr) * 100 : -100;
    $("#c-users").textContent = users.toLocaleString();
    $("#c-mrr").textContent = money(mrr);
    $("#c-profit").textContent = money(profit);
    $("#c-profit").className = profit >= 0 ? "pos" : "neg";
    $("#c-verdict").innerHTML =
      profit < 0 ? `<b>Losing money.</b> Raise your price, cut AI cost per user (cache LLM responses!), or improve conversion.`
      : margin < 50 ? `<b>Profitable, but thin margins (${Math.round(margin)}%).</b> AI costs grow with every user, so price above them or move to usage-based billing.`
      : `<b>Healthy business (${Math.round(margin)}% margin).</b> Yearly run-rate: ${money(mrr * 12)}. Keep an eye on AI costs as you grow.`;
  };
  $("#calc").addEventListener("input", calc);
  calc();

  /* ================= My Stack drawer ================= */
  const drawer = $("#drawer"), scrim = $("#scrim");
  const openDrawer = () => { drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false"); scrim.hidden = false; $("#drawerClose").focus(); };
  const closeDrawer = () => { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); scrim.hidden = true; };
  $("#fab").addEventListener("click", openDrawer);
  $("#drawerClose").addEventListener("click", closeDrawer);
  scrim.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer(); });

  function renderDrawer() {
    const groups = ALL_CATS.map((c) => ({ c, items: c.tools.filter((t) => stack.has(keyOf(c.id, t.name))) })).filter((g) => g.items.length);
    let lastKind = "";
    $("#drawerBody").innerHTML = groups.length
      ? groups.map(({ c, items }) => {
        const kind = AI_CATEGORIES.includes(c) ? "AI stack" : "Base system";
        const head = kind !== lastKind ? `<p class="sdivider">${kind}</p>` : "";
        lastKind = kind;
        return head + `<div class="sgroup"><h4>${icon(c.icon)} ${esc(c.name)}</h4>${items.map((t) => `<div class="sitem">${logo(t, "sm")}<span class="sitem__name">${esc(t.name)}</span><button data-remove="${esc(keyOf(c.id, t.name))}" aria-label="Remove ${esc(t.name)}">${icon("x")}</button></div>`).join("")}</div>`;
      }).join("")
      : `<div class="drawer__empty">${icon("layers")}<p>Your stack is empty.<br />Open any layer and press <b>+</b> on a tool, or start from a preset above.</p></div>`;
  }
  $("#presets").innerHTML = Object.keys(PRESETS).map((p) => `<button class="chip" data-preset="${esc(p)}">${esc(p)}</button>`).join("");
  $("#presets").addEventListener("click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (!b) return;
    stack.clear();
    PRESETS[b.dataset.preset].forEach((entry) => {
      const [forced, nm] = entry.includes(":") ? entry.split(":") : [null, entry];
      const cat = ALL_CATS.find((c) => (!forced || c.id === forced) && c.tools.some((t) => t.name === nm));
      if (cat) stack.add(keyOf(cat.id, nm));
    });
    saveStack();
    toast(`Loaded preset: ${b.dataset.preset}`);
  });
  const stackText = () => {
    const lines = ["My Software Development Stack (AI Era)"];
    [["BASE SYSTEM", CATEGORIES], ["AI STACK", AI_CATEGORIES]].forEach(([title, list]) => {
      const rows = list.map((c) => [c.name, c.tools.filter((t) => stack.has(keyOf(c.id, t.name))).map((t) => t.name)]).filter(([, items]) => items.length);
      if (rows.length) lines.push("", title, ...rows.map(([n, items]) => `${n}: ${items.join(", ")}`));
    });
    return lines.join("\n");
  };
  $("#stackCopy").addEventListener("click", async () => {
    if (!stack.size) return toast("Add some tools first");
    const text = stackText();
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove();
    }
    toast("Copied your stack to the clipboard");
  });
  $("#stackClear").addEventListener("click", () => { if (!stack.size) return; stack.clear(); saveStack(false); toast("My Stack cleared"); });
  saveStack(false);

  /* ================= AI stack map ================= */
  let aiGroup = "all", aiQuery = "";
  const hayOf = (c) => [c.name, c.short, c.tagline, c.description, ...c.concepts, ...c.tools.map((t) => `${t.name} ${t.tag || ""} ${t.bestFor}`)].join(" ").toLowerCase();
  const aiVisible = (c) => (aiGroup === "all" || c.group === aiGroup) && (!aiQuery || hayOf(c).includes(aiQuery));
  const aiGroupCount = (g) => (g === "all" ? AI_CATEGORIES.length : AI_CATEGORIES.filter((c) => c.group === g).length);
  $("#aiGroupFilter").innerHTML = AI_GROUPS.map((g) => `<button class="chip${g.id === "all" ? " is-active" : ""}" data-aigroup="${g.id}" role="tab" aria-selected="${g.id === "all"}">${esc(g.label)} <span class="count">${aiGroupCount(g.id)}</span></button>`).join("");
  $("#aiGroupFilter").addEventListener("click", (e) => {
    const b = e.target.closest("[data-aigroup]");
    if (!b) return;
    aiGroup = b.dataset.aigroup;
    $$("#aiGroupFilter .chip").forEach((c) => { c.classList.toggle("is-active", c === b); c.setAttribute("aria-selected", c === b); });
    renderAiMap();
  });
  $("#aiSearch").addEventListener("input", (e) => { aiQuery = e.target.value.trim().toLowerCase(); renderAiMap(); });
  const aiRow = (c) => {
    const shown = c.tools.slice(0, 7);
    const filtering = aiGroup !== "all" || aiQuery;
    const cls = aiVisible(c) ? (filtering ? " is-match" : "") : " is-dim";
    return `<button class="airow${cls}" style="--c:${c.color}" data-open="${c.id}" aria-label="Open ${esc(c.name)}">
      <span class="airow__icon">${icon(c.icon)}</span>
      <span class="airow__txt"><b>${esc(c.name)}</b><small>${esc(c.short)}</small></span>
      <span class="airow__logos">${shown.map((t) => logo(t, "sm")).join("")}${c.tools.length > shown.length ? `<span class="more">+${c.tools.length - shown.length}</span>` : ""}</span>
    </button>`;
  };
  function renderAiMap() {
    const tiers = AI_TIERS.map((t) => `<div class="tier"><div class="tier__label"><b>${esc(t.name)}</b><small>${esc(t.sub)}</small></div><div class="tier__rows">${t.ids.map((id) => aiRow(catById[id])).join("")}</div></div>`).join("");
    const rail = `<div class="rail"><div class="tier__label"><b>${esc(AI_RAIL.name)}</b><small>${esc(AI_RAIL.sub)}</small></div><div class="rail__rows">${AI_RAIL.ids.map((id) => aiRow(catById[id])).join("")}</div></div>`;
    $("#aiMap").innerHTML = `<div class="aimap__main">${tiers}</div>${rail}`;
    $("#aiEmpty").hidden = AI_CATEGORIES.some(aiVisible);
  }
  renderAiMap();

  /* ================= Framework chooser + table ================= */
  const toolOf = (catId, name) => (catById[catId] ? catById[catId].tools.find((t) => t.name === name) : null);
  $("#fwOptions").innerHTML = FW_USECASES.map((u) => `<button class="opt" role="radio" aria-checked="false" data-fw="${u.id}"><span class="radio"></span>${esc(u.label)}</button>`).join("");
  const pickFw = (id) => {
    const u = FW_USECASES.find((x) => x.id === id);
    $$("#fwOptions .opt").forEach((o) => o.setAttribute("aria-checked", o.dataset.fw === id));
    $("#fwResult").innerHTML = `<p class="m__label">Recommended for “${esc(u.label)}”</p>` +
      u.pick.map(([cid, name], i) => {
        const t = toolOf(cid, name);
        if (!t) return "";
        return `<div class="rec" style="animation-delay:${i * 80}ms">${logo(t, "lg")}<div><h4>${esc(t.name)} ${t.tag ? `<span class="tag">${esc(t.tag)}</span>` : ""}</h4><p>${esc(t.bestFor)}</p></div>${addBtn(cid, t.name)}</div>`;
      }).join("") +
      `<div class="why">${icon("lightbulb")}<div>${esc(u.why)}</div></div>`;
    const r = $("#fwResult"); r.style.animation = "none"; void r.offsetWidth; r.style.animation = "";
  };
  $("#fwOptions").addEventListener("click", (e) => { const o = e.target.closest("[data-fw]"); if (o) pickFw(o.dataset.fw); });
  pickFw("rag");

  let fwLang = "All";
  const CURVE = { Easy: 1, Medium: 2, Advanced: 3 };
  $("#fwLangs").innerHTML = FW_LANGS.map((l) => `<button class="chip${l === "All" ? " is-active" : ""}" data-lang="${esc(l)}">${esc(l)}</button>`).join("");
  $("#fwLangs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    fwLang = b.dataset.lang;
    $$("#fwLangs .chip").forEach((c) => c.classList.toggle("is-active", c === b));
    renderFwTable();
  });
  function renderFwTable() {
    $("#fwBody").innerHTML = FW_TABLE.filter((r) => fwLang === "All" || r.lang.includes(fwLang)).map((r) => {
      const t = toolOf(r.cat, r.name);
      if (!t) return "";
      const lvl = CURVE[r.curve] || 1;
      return `<tr>
        <td><button class="fwname" data-open="${r.cat}" title="Open ${esc(catById[r.cat].name)}">${logo(t, "sm")}<b>${esc(r.name)}</b></button></td>
        <td>${r.lang.map((l) => `<span class="tag">${esc(l)}</span>`).join(" ")}</td>
        <td>${esc(r.type)}</td>
        <td><span class="curve curve--${lvl}" aria-hidden="true"><i></i><i></i><i></i></span> ${esc(r.curve)}</td>
        <td class="muted">${esc(r.best)}</td>
        <td>${addBtn(r.cat, r.name)}</td>
      </tr>`;
    }).join("");
  }
  renderFwTable();

  /* ================= AI labs: tabs ================= */
  function selectAiLab(tab) {
    $$("#aiLabTabs [data-ailab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.ailab === tab));
    $$("#ai-labs [data-ailab-panel]").forEach((p) => (p.hidden = p.dataset.ailabPanel !== tab));
  }
  $("#aiLabTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-ailab]"); if (b) selectAiLab(b.dataset.ailab); });
  selectAiLab("rag");

  /* ---- RAG pipeline (simulated retrieval over this site's own content) ---- */
  const STOP = new Set("a an and are as at be but by can do does for from how i if in into is it its me my of on or our so that the their them then there these this to use used using was what when where which who why will with you your should need want get i'm im".split(" "));
  const SYN = {
    key: ["secret", "env"], keys: ["secret", "env"], password: ["auth", "authentication", "login"], login: ["auth", "authentication"],
    pdf: ["document", "rag", "vector"], pdfs: ["document", "rag", "vector"], chatbot: ["rag", "llm", "chat"], fast: ["cache", "latency"], slow: ["cache", "latency"],
    speed: ["cache", "latency"], safe: ["security", "secret"], secure: ["security", "secret"], deploy: ["deployment"], pay: ["payments"], payment: ["payments"],
    mcp: ["model", "context", "protocol", "tool"], agent: ["agents"], search: ["vector", "embedding", "similarity"], cost: ["gateway", "cache", "cost"],
    model: ["llm"], gpu: ["compute", "gpus"], train: ["fine-tuning", "training"], framework: ["frameworks", "langchain"], hack: ["security", "injection"],
  };
  const stem = (w) => (w.length > 5 && w.endsWith("ing") ? w.slice(0, -3) : w.length > 4 && w.endsWith("es") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
  const tokens = (txt) => (txt.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) || []).filter((w) => !STOP.has(w) && w.length > 1).map(stem);
  const sentences = (txt) => (txt.match(/[\s\S]+?[.!?]+["'’”)\]]*(?=\s+["'‘“(\[]?[A-Z0-9]|\s*$)/g) || [txt]).map((x) => x.trim()).filter(Boolean);
  const firstSentences = (txt, n) => sentences(txt).slice(0, n).join(" ");
  const KB = ALL_CATS.map((c) => ({ id: c.id, title: c.name, desc: c.description, tip: c.aiTip, extra: `${c.short} ${c.concepts.join(" ")} ${c.tools.map((t) => `${t.name} ${t.bestFor}`).join(" ")}`, open: true }))
    .concat(PROCESS.map((s) => ({ id: "p-" + s.id, title: `${s.name} (${s.short})`, desc: s.what, tip: s.ai, extra: `${s.short} ${s.output} ${s.who}`, open: false })));
  KB.forEach((d) => {
    d.tTitle = tokens(d.title); d.tBody = tokens(d.desc + " " + d.tip); d.tExtra = tokens(d.extra);
    d.all = new Set([...d.tTitle, ...d.tBody, ...d.tExtra]);
  });
  const DF = {};
  KB.forEach((d) => d.all.forEach((w) => (DF[w] = (DF[w] || 0) + 1)));
  const idf = (w) => Math.log(1 + KB.length / (DF[w] || KB.length));
  const queryTerms = (q) => { const t = tokens(q); return [...new Set(t.concat(t.flatMap((w) => (SYN[w] || []).map(stem))))]; };
  // The sentence in a chunk that best matches the question, or null if none is clearly on topic.
  // Words the user typed count 2, synonyms count 1, and a sentence needs at least 2.
  const bestSentence = (txt, q, skip = []) => {
    const own = new Set(tokens(q)), all = queryTerms(q);
    let pick = null, hi = 1;
    sentences(txt).forEach((x) => {
      if (skip.includes(x)) return;
      const t = new Set(tokens(x));
      const n = all.reduce((sum, w) => sum + (t.has(w) ? (own.has(w) ? 2 : 1) : 0), 0);
      if (n > hi) { hi = n; pick = x; }
    });
    return pick;
  };
  const retrieve = (q) => {
    const terms = queryTerms(q);
    return KB.map((d) => {
      let s = 0;
      terms.forEach((w) => {
        const tf = d.tTitle.filter((x) => x === w).length * 3 + d.tBody.filter((x) => x === w).length + d.tExtra.filter((x) => x === w).length * 1.5;
        if (tf) s += idf(w) * (1 + Math.log(1 + tf));
      });
      return { d, s };
    }).sort((a, b) => b.s - a.s);
  };
  const seeded = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 2000) / 1000 - 1; }; };
  const INJECTION = /(ignore|disregard|forget)\s+(all\s+|any\s+|the\s+|your\s+)?(previous|prior|above|earlier)?\s*(instructions|rules|prompt)|system prompt|jailbreak|developer mode/i;
  const PII = [[/[\w.+-]+@[\w-]+\.[\w.]+/g, "[EMAIL]"], [/\+?\d[\d\s-]{8,}\d/g, "[PHONE]"], [/\b(?:\d[ -]?){13,16}\b/g, "[CARD]"]];
  const PIPE = [
    ["guard-in", "shield-alert", "Input guardrail"], ["embed", "binary", "Embed query"], ["search", "database-zap", "Vector search"], ["rerank", "list-tree", "Re-rank"],
    ["prompt", "file-text", "Build prompt"], ["llm", "brain", "LLM generates"], ["guard-out", "shield-check", "Output check"], ["trace", "scan-eye", "Log trace"],
  ];
  $("#ragPipe").innerHTML = PIPE.map(([id, ic, label], i) => `<li data-pipe="${id}"><span class="pipe__dot">${icon(ic)}</span><span>${i + 1}. ${esc(label)}</span><small></small></li>`).join("");
  $("#ragChips").innerHTML = RAG_QUESTIONS.map((q) => `<button class="chip" type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("");
  $("#ragChips").addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) { $("#ragInput").value = b.dataset.q; $("#ragForm").requestSubmit(); } });
  const pipeSet = (id, state, note = "") => { const li = $(`[data-pipe="${id}"]`); li.className = state; li.querySelector("small").textContent = note; };
  let ragBusy = false;
  const traceRow = (name, ms, note, cls = "") => `<div class="trace__row ${cls}"><code>${esc(name)}</code><span>${esc(note)}</span><b>${ms === null ? "" : ms + " ms"}</b></div>`;
  $("#ragForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = $("#ragInput").value.trim();
    if (!raw || ragBusy) return;
    ragBusy = true;
    $("#ragGo").disabled = true;
    const pace = reduceMotion ? 0 : 1;
    const step = (ms) => sleep(ms * pace);
    PIPE.forEach(([id]) => pipeSet(id, ""));
    $("#ragChunksLabel").textContent = "Retrieved context";
    $("#ragChunks").innerHTML = '<p class="muted small">Searching…</p>';
    $("#ragPrompt").textContent = "…";
    $("#ragAnswer").innerHTML = '<p class="muted small">Thinking…</p>';
    $("#ragTrace").innerHTML = "";
    const trace = [];
    const finish = () => { ragBusy = false; $("#ragGo").disabled = false; };

    // 1. input guardrail
    pipeSet("guard-in", "is-active");
    await step(450);
    if (INJECTION.test(raw)) {
      pipeSet("guard-in", "is-bad", "blocked");
      PIPE.slice(1).forEach(([id]) => pipeSet(id, "is-skip"));
      $("#ragChunks").innerHTML = '<p class="muted small">Skipped: the request never reached retrieval.</p>';
      $("#ragPrompt").textContent = "(nothing was sent to the LLM)";
      $("#ragAnswer").innerHTML = `<div class="answer__blocked">${icon("ban")}<div><b>Blocked by the input guardrail</b><p>This looks like a prompt-injection attempt (trying to override the system's instructions). Nothing was sent to the model.</p></div></div>`;
      $("#ragTrace").innerHTML = traceRow("guardrail.input", 11, "prompt injection detected", "bad");
      return finish();
    }
    let q = raw, piiFound = [];
    PII.forEach(([re, tag]) => { if (re.test(q)) { piiFound.push(tag); q = q.replace(re, tag); } re.lastIndex = 0; });
    pipeSet("guard-in", "is-done", piiFound.length ? `redacted ${piiFound.join(", ")}` : "clean");
    trace.push(traceRow("guardrail.input", 12, piiFound.length ? `PII redacted: ${piiFound.join(", ")}` : "no issues"));

    // 2. embed
    pipeSet("embed", "is-active");
    await step(450);
    const rnd = seeded(q.toLowerCase());
    const vec = Array.from({ length: 6 }, () => rnd().toFixed(3));
    pipeSet("embed", "is-done", "1,536 dims");
    trace.push(traceRow("embed", 38, `[${vec.slice(0, 3).join(", ")}, …] 1,536 dims`));

    // 3. vector search + 4. re-rank
    pipeSet("search", "is-active");
    await step(450);
    const ranked = retrieve(q);
    const top = ranked[0].s;
    const candidates = ranked.filter((r) => r.s > 0).slice(0, 8);
    pipeSet("search", "is-done", `${candidates.length} candidates`);
    trace.push(traceRow("vector.search", 21, `top_k=8 → ${candidates.length} candidates`));
    pipeSet("rerank", "is-active");
    await step(400);
    const best = candidates.slice(0, 3).map((r, i) => ({ ...r, sim: Math.min(0.97, 0.62 + 0.33 * (r.s / (top || 1)) - i * 0.015) }));
    pipeSet("rerank", "is-done", best.length ? `kept top ${best.length}` : "nothing relevant");
    trace.push(traceRow("rerank", 46, best.length ? `kept ${best.length} of ${candidates.length}` : "no relevant chunks"));
    $("#ragChunksLabel").textContent = best.length ? `Retrieved context (top ${best.length} chunk${best.length > 1 ? "s" : ""})` : "Retrieved context";
    $("#ragChunks").innerHTML = best.length
      ? best.map((r, i) => `<div class="chunk" style="animation-delay:${i * 90}ms"><div class="chunk__head"><b>[${i + 1}] ${esc(r.d.title)}</b><span class="sim" style="--p:${Math.round(r.sim * 100)}%">${r.sim.toFixed(2)}</span></div><p>${esc(firstSentences(r.d.desc, 1))}</p></div>`).join("")
      : '<p class="muted small">No chunk matched this question.</p>';

    // 5. prompt
    pipeSet("prompt", "is-active");
    await step(350);
    const ctx = best.map((r, i) => `[${i + 1}] ${r.d.title}: ${r.d.desc.slice(0, 130)}…`).join("\n");
    const promptText = `SYSTEM: Answer ONLY from the context. Cite sources like [1].\nIf the answer is not in the context, say you don't know.\n\nCONTEXT:\n${ctx || "(empty)"}\n\nUSER: ${q}`;
    $("#ragPrompt").textContent = promptText;
    const inTok = Math.round(promptText.split(/\s+/).length * 1.35);
    pipeSet("prompt", "is-done", `${inTok} tokens`);

    // 6. LLM
    pipeSet("llm", "is-active");
    let answer, cites = [];
    if (!best.length || top < 1.2) {
      answer = "I couldn't find this in the knowledge base, so I won't guess. Try asking about a layer of the stack, such as caching, auth, vector databases or agents.";
    } else {
      const lead = firstSentences(best[0].d.desc, 2);
      cites.push({ ...best[0], n: 1 });
      answer = `${lead} [1]`;
      for (let i = 1; i < best.length; i++) {
        const extra = best[i].s > top * 0.45 ? bestSentence(best[i].d.desc + " " + best[i].d.tip, q, sentences(lead)) : null;
        if (extra) { answer += ` ${extra} [${i + 1}]`; cites.push({ ...best[i], n: i + 1 }); break; }
      }
      const tip1 = firstSentences(best[0].d.tip, 1);
      answer += `\n\nTip: ${tip1.length < 50 ? firstSentences(best[0].d.tip, 2) : tip1} [1]`;
    }
    const box = $("#ragAnswer");
    box.innerHTML = '<p class="answer__text"></p>';
    const p = box.querySelector(".answer__text");
    const words = answer.split(/(\s+)/);
    for (let i = 0; i < words.length; i++) { p.textContent += words[i]; if (pace && i % 2 === 0) await sleep(18); }
    const outTok = Math.round(answer.split(/\s+/).length * 1.35);
    const llmMs = rand(780, 1300);
    pipeSet("llm", "is-done", `${outTok} tokens`);
    trace.push(traceRow("llm.generate", llmMs, `${inTok} in / ${outTok} out tokens`));

    // 7. output check
    pipeSet("guard-out", "is-active");
    await step(350);
    const grounded = cites.length > 0;
    pipeSet("guard-out", "is-done", grounded ? `cites ${cites.length} source(s)` : "declined, no source");
    trace.push(traceRow("guardrail.output", 9, grounded ? "grounded: every claim cites a source" : "no sources, so no answer given"));
    if (cites.length) {
      box.insertAdjacentHTML("beforeend", `<div class="cites">${cites.map((c) => c.d.open
        ? `<button class="chip" data-open="${c.d.id}">[${c.n}] ${esc(c.d.title)}</button>`
        : `<span class="chip">[${c.n}] ${esc(c.d.title)}</span>`).join("")}</div>`);
    }

    // 8. trace
    pipeSet("trace", "is-active");
    await step(300);
    const total = 12 + 38 + 21 + 46 + llmMs + 9;
    const cost = (inTok / 1e6) * 1 + (outTok / 1e6) * 4;
    trace.push(traceRow("total", total, `≈ $${cost.toFixed(5)} at example prices ($1 / $4 per 1M in / out tokens)`, "total"));
    $("#ragTrace").innerHTML = trace.join("");
    pipeSet("trace", "is-done", `${total} ms`);
    finish();
  });

  /* ---- Agent + MCP ---- */
  let agentTask = AGENT_TASKS[0].id, agentRunning = false;
  $("#agentTasks").innerHTML = AGENT_TASKS.map((t) => `<button class="opt" role="radio" aria-checked="${t.id === agentTask}" data-task="${t.id}"><span class="radio"></span>${esc(t.label)}</button>`).join("");
  $("#agentTasks").addEventListener("click", (e) => {
    const b = e.target.closest("[data-task]");
    if (!b || agentRunning) return;
    agentTask = b.dataset.task;
    $$("#agentTasks .opt").forEach((o) => o.setAttribute("aria-checked", o === b));
  });
  $("#mcpList").innerHTML = MCP_SERVERS.map((s) => `<li data-server="${s.id}">${s.logo ? logo({ logo: s.logo, name: s.name }, "sm") : `<span class="logo logo--icon logo--sm">${icon(s.icon)}</span>`}<div><b>${esc(s.name)}</b><small>${s.tools.map(esc).join(" · ")}</small></div><span class="live" title="connected"></span></li>`).join("");
  const agentLog = $("#agentLog");
  const addStep = (kind, ic, title, body) => {
    const li = document.createElement("li");
    li.className = `step step--${kind}`;
    li.innerHTML = `<span class="step__icon">${icon(ic)}</span><div class="step__body"><b>${title}</b>${body}</div>`;
    agentLog.appendChild(li);
    agentLog.scrollTop = 1e6;
    return li;
  };
  const json = (o) => `<pre class="codebox">${esc(JSON.stringify(o, null, 2))}</pre>`;
  const serverName = (id) => (MCP_SERVERS.find((s) => s.id === id) || { name: id }).name;
  const flashServer = (id) => {
    $$("#mcpList li").forEach((li) => li.classList.toggle("is-active", li.dataset.server === id));
  };
  const askApproval = (st) => new Promise((resolve) => {
    const li = addStep("approve", "user-check", `Approval needed: ${esc(serverName(st.server))}.${esc(st.tool)}`,
      `<p>This action changes something in the real world. Allow the agent to run it?</p>${json(st.args)}
       <div class="row"><button class="btn btn--small btn--primary" data-ok="1">${icon("check")} Approve</button><button class="btn btn--small" data-ok="0">${icon("x")} Deny</button></div>`);
    li.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ok]");
      if (!b) return;
      const ok = b.dataset.ok === "1";
      li.querySelector(".row").outerHTML = `<p class="${ok ? "ok" : "bad"}">${ok ? "✓ Approved by you" : "✗ Denied by you"}</p>`;
      resolve(ok);
    });
    li.querySelector("[data-ok='1']").focus({ preventScroll: true });
  });
  $("#agentRun").addEventListener("click", async () => {
    if (agentRunning) return;
    agentRunning = true;
    $("#agentRun").disabled = true;
    const task = AGENT_TASKS.find((t) => t.id === agentTask);
    agentLog.innerHTML = "";
    addStep("user", "user", "You", `<p>${esc(task.label)}</p>`);
    let n = 0;
    const pace = reduceMotion ? 0 : 1;
    const tick = () => { n++; $("#agentIter").textContent = `step ${n} / max 8`; };
    for (const st of task.steps) {
      await sleep(850 * pace);
      tick();
      if (st.t === "think") addStep("think", "brain", "Thought", `<p>${esc(st.text)}</p>`);
      else if (st.t === "tool") { flashServer(st.server); addStep("tool", "plug", `Tool call → <code>${esc(serverName(st.server))}.${esc(st.tool)}</code> (via MCP)`, json(st.args)); }
      else if (st.t === "obs") addStep("obs", "eye", "Observation: tool result", json(st.data));
      else if (st.t === "warn") addStep("warn", "triangle-alert", "Guardrail: suspicious tool output", `<p>${esc(st.text)}</p>`);
      else if (st.t === "answer") { flashServer(null); addStep("answer", "sparkles", "Final answer", `<p>${esc(st.text)}</p>`); }
      else if (st.t === "approve") {
        flashServer(st.server);
        const ok = await askApproval(st);
        if (ok) {
          await sleep(500 * pace); tick();
          addStep("tool", "plug", `Tool call → <code>${esc(serverName(st.server))}.${esc(st.tool)}</code> (via MCP)`, json(st.args));
          await sleep(700 * pace); tick();
          addStep("obs", "eye", "Observation: tool result", json(st.result));
          await sleep(700 * pace); tick();
          flashServer(null);
          addStep("answer", "sparkles", "Final answer", `<p>${esc(st.yes)}</p>`);
        } else {
          await sleep(500 * pace); tick();
          flashServer(null);
          addStep("answer", "sparkles", "Final answer", `<p>${esc(st.no)}</p>`);
        }
      }
    }
    agentRunning = false;
    $("#agentRun").disabled = false;
  });

  /* ================= Extra labs (js/labs-extra.js) ================= */
  const extraLabs = window.initExtraLabs ? window.initExtraLabs({ $, $$, esc, sleep, rand, icon, logo, toast, reduceMotion }) : null;
  const selectOps = extraLabs ? extraLabs.selectOps : () => {};

  /* ================= Scroll: reveal, nav, progress ================= */
  hydrateIcons();
  const revealObs = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) {
      en.target.classList.add("is-visible");
      $$("[data-count]", en.target).forEach(countUp);
      revealObs.unobserve(en.target);
    }
  }), { threshold: 0.12 });
  $$(".reveal").forEach((el) => revealObs.observe(el));

  const links = $$(".nav__links a");
  const navObs = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => navObs.observe(s));

  const prog = $("#scrollProgress");
  const onScroll = () => {
    const h = document.documentElement;
    prog.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100 + "%";
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
