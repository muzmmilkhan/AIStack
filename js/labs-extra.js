/* AI Stack: extra hands-on labs.
   Base labs: file storage (S3), secrets, payments (Stripe), encryption.
   DevOps labs: Docker, CI/CD, Kubernetes, CDN, monitoring.
   Plain JavaScript, no libraries. app.js calls initExtraLabs() with its shared helpers.
   Everything here is a simulation: nothing is uploaded, charged or deployed. */
window.initExtraLabs = (h) => {
  "use strict";
  const { $, $$, esc, sleep, rand, icon, toast, reduceMotion } = h;

  const wait = (ms) => sleep(reduceMotion ? Math.min(ms, 60) : ms);
  const clock = () => new Date().toLocaleTimeString([], { hour12: false });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const randHex = (n) => {
    const a = new Uint8Array(Math.ceil(n / 2));
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256));
    return [...a].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, n);
  };
  const fmtBytes = (b) => (b >= 1e9 ? (b / 1e9).toFixed(2) + " GB" : b >= 1e6 ? (b / 1e6).toFixed(1) + " MB" : b > 0 ? Math.max(1, Math.round(b / 1e3)) + " KB" : "0 KB");
  const fmtNum = (n) => Math.round(n).toLocaleString("en-US");
  // Runs a timer callback only while its panel is open and on screen (saves battery)
  const onScreen = (el) => {
    if (!el || el.hidden || document.hidden) return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  };
  // Console-style log line: <li><span class="t">time</span><span class="who">who</span><span>text</span></li>
  const logLine = (list, who, text, cls = "", max = 40, time = clock()) => {
    const li = document.createElement("li");
    const [whoCls, textCls] = Array.isArray(cls) ? cls : ["", cls];
    li.innerHTML = `<span class="t">${esc(time)}</span><span class="who ${whoCls}">${esc(who)}</span><span class="${textCls}">${esc(text)}</span>`;
    list.appendChild(li);
    while (list.children.length > max) list.firstElementChild.remove();
    list.scrollTop = 1e6;
  };
  const term = (out, text, cls = "") => {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.textContent = text;
    out.appendChild(d);
    out.scrollTop = 1e6;
  };
  const optHTML = (k, o, on, attr) =>
    `<button class="opt" role="radio" aria-checked="${on}" data-${attr}="${k}"><span class="radio"></span><span class="opt__txt"><code>${esc(o.label)}</code><small>${esc(o.note)}</small></span></button>`;

  /* ============================================================
     FILE STORAGE (Amazon S3, presigned URLs)
     ============================================================ */
  const S3_FILES = [
    { name: "avatar.png", size: 240e3, type: "image/png", icon: "user" },
    { name: "invoice.pdf", size: 1.2e6, type: "application/pdf", icon: "file-text" },
    { name: "demo.mp4", size: 48e6, type: "video/mp4", icon: "play" },
  ];
  const S3_HOST = "https://ai-stack-uploads.s3.ap-south-1.amazonaws.com";
  const LINK_SECONDS = 15;
  const S3 = { pick: S3_FILES[0], own: null, objects: [], busy: false, timer: null };
  const s3List = () => (S3.own ? [...S3_FILES, S3.own] : S3_FILES);
  const s3Steps = (f) => [
    ["Browser → API", `POST /api/uploads { "name": "${f.name}" }`],
    ["API → Browser", "A presigned PUT URL that works for 5 minutes"],
    ["Browser → S3", `PUT ${fmtBytes(f.size)} straight into the bucket`],
    ["API → Database", `Save the key uploads/user_42/${f.name}`],
  ];
  const renderSeq = (active = -1) => {
    $("#s3Seq").innerHTML = s3Steps(S3.pick).map(([who, what], i) =>
      `<li class="${i < active ? "is-done" : i === active ? "is-active" : ""}"><b>${esc(who)}</b><span>${esc(what)}</span></li>`).join("");
  };
  const renderS3Files = () => {
    $("#s3Files").innerHTML = s3List().map((f, i) =>
      `<button class="chip${f === S3.pick ? " is-active" : ""}" data-f="${i}">${esc(f.name)} · ${fmtBytes(f.size)}</button>`).join("");
  };
  const renderObjects = () => {
    const done = S3.objects.filter((o) => o.done);
    $("#s3Objects").innerHTML = S3.objects.length
      ? S3.objects.map((o, i) => `
        <div class="obj">
          <div><div class="obj__name" title="${esc(o.key)}">${esc(o.key)}</div><span class="obj__meta">${fmtBytes(o.size)} · ${esc(o.type)} · private</span></div>
          <div class="obj__btns">${o.done
            ? `<button class="btn btn--small btn--ghost" data-s3pub="${i}">Public URL</button><button class="btn btn--small" data-s3sign="${i}">Share link · ${LINK_SECONDS} s</button>`
            : '<span class="st st--info">uploading</span>'}</div>
          ${o.done ? "" : `<div class="obj__prog"><i data-prog="${i}" style="width:${o.pct}%"></i></div>`}
        </div>`).join("")
      : '<p class="muted small">The bucket is empty. Pick a file and press Upload.</p>';
    const total = done.reduce((a, o) => a + o.size, 0);
    const cost = (total / 1e9) * 0.025; // S3 Standard, about $0.025 per GB-month in Mumbai
    $("#s3Count").textContent = done.length;
    $("#s3Size").textContent = fmtBytes(total);
    $("#s3Cost").textContent = total ? (cost < 0.0001 ? "< $0.0001" : "$" + cost.toFixed(cost < 0.01 ? 4 : 2)) : "$0.00";
  };
  const showBrowser = (url, html) => {
    clearInterval(S3.timer);
    $("#s3Url").textContent = url;
    $("#s3Url").title = url;
    $("#s3View").innerHTML = html;
  };
  const s3Preview = (o) => (o.url ? `<img src="${o.url}" alt="Preview of ${esc(o.name)}" />` : `<div class="preview">${icon(o.icon)}</div>`);
  const openShare = (o) => {
    const url = `${S3_HOST}/${o.key}?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=…%2Fap-south-1%2Fs3%2Faws4_request&X-Amz-Expires=${LINK_SECONDS}&X-Amz-Signature=${o.link.sig}`;
    const left = () => Math.ceil((o.link.exp - Date.now()) / 1000);
    if (left() <= 0) {
      showBrowser(url, `<div class="browser__line"><span class="st st--bad">403 Forbidden</span><b>Request has expired</b></div>
        <pre>&lt;Error&gt;&lt;Code&gt;AccessDenied&lt;/Code&gt;&lt;Message&gt;Request has expired&lt;/Message&gt;&lt;/Error&gt;</pre>
        <p class="muted small">The link stopped working on its own. A leaked link is only useful for a short time.</p>`);
      return;
    }
    showBrowser(url, `<div class="browser__line"><span class="st st--ok">200 OK</span><b>${esc(o.type)}</b><span class="muted small">· link expires in <b id="s3Left">${left()}</b> s</span></div>
      ${s3Preview(o)}
      <p class="muted small">The signature in the URL proves your server allowed this one download. Change a single character and S3 rejects it.</p>
      <div class="row row--tight"><button class="btn btn--small btn--ghost" data-s3again>Open the link again</button></div>`);
    S3.timer = setInterval(() => {
      const el = $("#s3Left");
      if (!el) return clearInterval(S3.timer);
      const l = left();
      el.textContent = Math.max(0, l);
      if (l <= 0) { clearInterval(S3.timer); el.parentElement.innerHTML = "· <b>expired</b>. Open it again to see what happens."; }
    }, 250);
  };
  let lastShared = null;
  renderS3Files();
  renderSeq();
  renderObjects();
  showBrowser("about:blank", '<p class="muted small">Upload a file, then open its public URL or a share link to see what happens.</p>');

  $("#s3Files").addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]");
    if (!b || S3.busy) return;
    S3.pick = s3List()[+b.dataset.f];
    renderS3Files();
    renderSeq();
  });
  $("#s3Own").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f || S3.busy) return;
    const safe = f.name.replace(/[^\w.-]+/g, "_").slice(-60) || "file";
    const isImg = /^image\/(png|jpe?g|gif|webp|avif)$/.test(f.type);
    S3.own = { name: safe, size: f.size, type: f.type || "application/octet-stream", icon: "file", url: isImg ? URL.createObjectURL(f) : null };
    S3.pick = S3.own;
    renderS3Files();
    renderSeq();
    e.target.value = "";
  });
  $("#s3Upload").addEventListener("click", async () => {
    if (S3.busy) return;
    S3.busy = true;
    $("#s3Upload").disabled = true;
    const f = S3.pick;
    const key = `uploads/user_42/${f.name}`;
    renderSeq(0);
    await wait(650);
    renderSeq(1);
    showBrowser(`${S3_HOST}/${key}?X-Amz-Expires=300&X-Amz-Signature=${randHex(64)}`, `<div class="browser__line"><span class="st st--info">PUT</span> Sending ${fmtBytes(f.size)} straight to S3. Your API server isn't carrying the file.</div>`);
    await wait(650);
    renderSeq(2);
    const old = S3.objects.findIndex((o) => o.key === key);
    if (old >= 0) S3.objects.splice(old, 1); // same key: S3 overwrites the object
    const o = { key, name: f.name, size: f.size, type: f.type, url: f.url || null, icon: f.icon, done: false, pct: 0 };
    S3.objects.push(o);
    renderObjects();
    const dur = reduceMotion ? 60 : Math.min(2400, 500 + f.size / 25e3);
    const t0 = performance.now();
    for (;;) {
      const p = Math.min(1, (performance.now() - t0) / dur);
      o.pct = Math.round(p * 100);
      const bar = $(`[data-prog="${S3.objects.indexOf(o)}"]`);
      if (bar) bar.style.width = o.pct + "%";
      if (p >= 1) break;
      await sleep(60);
    }
    o.done = true;
    renderSeq(3);
    renderObjects();
    showBrowser(`${S3_HOST}/${key}`, `<div class="browser__line"><span class="st st--ok">200 OK</span><b>Upload complete</b></div><pre>ETag: "${randHex(32)}"\nx-amz-server-side-encryption: AES256</pre><p class="muted small">S3 encrypts every object at rest by default.</p>`);
    await wait(550);
    renderSeq(4);
    toast(`${f.name} is in the bucket. Your API only saved its key in the database.`);
    S3.busy = false;
    $("#s3Upload").disabled = false;
  });
  $("#s3Objects").addEventListener("click", (e) => {
    const pub = e.target.closest("[data-s3pub]");
    const sign = e.target.closest("[data-s3sign]");
    if (pub) {
      const o = S3.objects[+pub.dataset.s3pub];
      showBrowser(`${S3_HOST}/${o.key}`, `<div class="browser__line"><span class="st st--bad">403 Forbidden</span><b>AccessDenied</b></div>
        <pre>&lt;Error&gt;&lt;Code&gt;AccessDenied&lt;/Code&gt;&lt;Message&gt;Access Denied&lt;/Message&gt;&lt;/Error&gt;</pre>
        <p class="muted small">Good. The bucket is private, so nobody can guess a URL and download your users' files.</p>`);
    }
    if (sign) {
      const o = S3.objects[+sign.dataset.s3sign];
      o.link = { exp: Date.now() + LINK_SECONDS * 1000, sig: randHex(64) };
      lastShared = o;
      openShare(o);
    }
  });
  $("#s3View").addEventListener("click", (e) => { if (e.target.closest("[data-s3again]") && lastShared) openShare(lastShared); });

  /* ============================================================
     SECRETS (.env, .gitignore, push protection, Vault)
     The demo keys are assembled at runtime so this file itself never contains a key-shaped string.
     ============================================================ */
  const demoKey = (kind, body) => ["sk", kind, "DEMO" + body].join("_");
  const SEC_KEYS = { test: demoKey("test", "4eC39HqLyjWDar"), live: [demoKey("live", "51Hx9aQ2eZvKYlo"), demoKey("live", "73Lp0wN8rTqBmc4")] };
  const mask = (k) => k.slice(0, 13) + "••••••";
  const SEC0 = { hard: true, env: false, ignored: false, blocked: false, pushed: false, leaked: false, deployed: false, version: 1, file: "config.js" };
  let SEC = { ...SEC0 };
  const SEC_STEPS = [
    { id: "push1", label: "Push the code as it is", btn: "git push", done: () => SEC.blocked },
    { id: "move", label: "Move the key into a .env file", btn: "Move key", done: () => !SEC.hard },
    { id: "ignore", label: "Add .env to .gitignore", btn: "Ignore .env", done: () => SEC.ignored },
    { id: "push2", label: "Push again", btn: "git push", done: () => SEC.pushed, bad: () => SEC.leaked },
    { id: "deploy", label: "Deploy to production", btn: "Deploy", done: () => SEC.deployed },
    { id: "rotate", label: "Rotate the live key", btn: "Rotate", done: () => SEC.version > 1 },
  ];
  const secFiles = () => ({
    "config.js": SEC.hard
      ? `<span class="tk-k">import</span> Stripe <span class="tk-k">from</span> <span class="tk-s">"stripe"</span>;\n\n<span class="tk-c">// ⚠ Secret pasted straight into the code</span>\n<span class="bad-line"><span class="tk-k">const</span> stripe = <span class="tk-k">new</span> <span class="tk-f">Stripe</span>(<span class="tk-s">"${SEC_KEYS.live[0]}"</span>);</span>`
      : `<span class="tk-k">import</span> Stripe <span class="tk-k">from</span> <span class="tk-s">"stripe"</span>;\n\n<span class="tk-c">// ✓ Read from the environment when the app starts</span>\n<span class="good-line"><span class="tk-k">const</span> stripe = <span class="tk-k">new</span> <span class="tk-f">Stripe</span>(process.env.STRIPE_SECRET_KEY);</span>`,
    ".env": SEC.env
      ? `<span class="tk-c"># Local development only. Never commit this file.</span>\nSTRIPE_SECRET_KEY=<span class="tk-s">${SEC_KEYS.test}</span>\nDATABASE_URL=<span class="tk-s">postgres://localhost:5432/app</span>`
      : "",
    ".gitignore": `node_modules/${SEC.ignored ? '\n<span class="good-line">.env</span>' : ""}`,
  });
  const renderSecrets = () => {
    const firstOpen = SEC_STEPS.findIndex((s) => !s.done());
    $("#secSteps").innerHTML = SEC_STEPS.map((s, i) => {
      const bad = s.bad && s.bad();
      return `<li class="${bad ? "is-bad" : s.done() ? "is-done" : ""}"><span class="tick">${bad ? "!" : s.done() ? "✓" : i + 1}</span><span>${esc(s.label)}</span>
        <button class="btn btn--small${i === firstOpen ? " btn--primary" : ""}" data-sec="${s.id}">${esc(s.btn)}</button></li>`;
    }).join("");
    const files = secFiles();
    if (!files[SEC.file] && SEC.file === ".env") SEC.file = "config.js";
    $("#secTabs").innerHTML = Object.keys(files).map((f) =>
      `<button role="tab" data-file="${f}" aria-selected="${f === SEC.file}"${f === ".env" && !SEC.env ? " disabled" : ""}>${f}</button>`).join("");
    $("#secCode").innerHTML = files[SEC.file];
    const liveKey = SEC_KEYS.live[Math.min(SEC.version, 2) - 1];
    $("#secEnvs").innerHTML = [
      { logo: "dotenv", name: "Development", where: SEC.env ? ".env file on your laptop" : "Hard-coded in config.js ⚠", val: SEC.env ? mask(SEC_KEYS.test) : mask(SEC_KEYS.live[0]), live: SEC.env },
      { logo: "aws-parameter-store", name: "Staging", where: "AWS Parameter Store /staging/stripe", val: mask(SEC_KEYS.test), live: SEC.deployed },
      { logo: "vault", name: "Production", where: `Vault secret/prod/stripe · v${SEC.version}`, val: mask(liveKey), live: SEC.deployed },
    ].map((e) => `<div class="env-card${e.live ? " is-live" : ""}"><h5><img src="assets/logos/${e.logo}.svg" alt="" />${e.name}</h5><p>${esc(e.where)}</p><code>${esc(e.val)}</code></div>`).join("");
  };
  const secOut = $("#secOut");
  const secTerm = (lines) => lines.forEach(([t, c]) => term(secOut, t, c));
  const secReset = () => {
    SEC = { ...SEC0 };
    secOut.innerHTML = "";
    secTerm([["# Your task: get this Stripe key out of the code before it reaches GitHub.", "info"]]);
    renderSecrets();
  };
  const SEC_ACTIONS = {
    push() {
      term(secOut, "git add . && git commit -m \"update\" && git push", "cmd");
      if (SEC.hard) {
        SEC.blocked = true;
        secTerm([
          ["remote: error: GH013: Repository rule violations found for refs/heads/main.", "err"],
          ["remote: — GITHUB PUSH PROTECTION —", "err"],
          ["remote:   Push cannot contain secrets: Stripe API Key", "err"],
          ["remote:     path: config.js:4", "err"],
          [" ! [remote rejected] main -> main (push declined due to repository rule violations)", "err"],
          ["# GitHub caught this one. Many keys and hosts are not scanned, so never rely on it.", "info"],
        ]);
        return;
      }
      if (SEC.env && !SEC.ignored) {
        SEC.leaked = true;
        secTerm([
          [" create mode 100644 .env", "hl"],
          ["To github.com:you/ai-stack-demo.git   8f3c2a1..b71d9e0  main -> main", ""],
          ["⚠ .env was pushed. It now lives in the Git history, even if you delete it later.", "err"],
          ["# Treat every key in it as leaked. Ignore .env, push again, then rotate the key.", "info"],
        ]);
        toast("Oops: .env reached GitHub. Bots scan public repos for keys within minutes.");
        return;
      }
      if (SEC.leaked) term(secOut, "git rm --cached .env   # stop tracking the file", "hl");
      SEC.pushed = true;
      secTerm([
        [" 2 files changed: config.js, .gitignore", ""],
        ["To github.com:you/ai-stack-demo.git   8f3c2a1..c42e7d3  main -> main", "ok"],
        [SEC.leaked ? "✓ .env is ignored now, but old commits still contain it. Rotate the key." : "✓ .env stayed on your laptop. The repo holds no secrets.", SEC.leaked ? "hl" : "ok"],
      ]);
    },
    move() {
      if (!SEC.hard) return toast("The key is already in .env");
      SEC.hard = false;
      SEC.env = true;
      SEC.file = ".env";
      term(secOut, "# Moved the key to .env, and config.js now reads process.env.STRIPE_SECRET_KEY", "info");
      toast("Your laptop's .env holds a test key. The live key will live in Vault, for production only.");
    },
    ignore() {
      if (!SEC.env) return toast("Create the .env file first: move the key out of the code");
      if (SEC.ignored) return toast(".env is already in .gitignore");
      SEC.ignored = true;
      SEC.file = ".gitignore";
      term(secOut, "echo \".env\" >> .gitignore", "cmd");
    },
    deploy() {
      term(secOut, "git push → Render starts a new deploy", "cmd");
      if (!SEC.pushed) {
        term(secOut, "✗ Nothing safe to deploy yet. Push the fixed code first.", "err");
        return;
      }
      SEC.deployed = true;
      secTerm([
        [`==> Fetching STRIPE_SECRET_KEY from Vault (secret/prod/stripe, version ${SEC.version})`, ""],
        ["==> Injected as an environment variable. Production has no .env file.", ""],
        ["==> Your service is live ✓", "ok"],
      ]);
    },
    rotate() {
      if (SEC.hard) return toast("Move the key out of the code first, or the new key will end up in Git too");
      if (SEC.version > 1) return toast("Already rotated. In real life, rotate on a schedule and after any leak.");
      SEC.version = 2;
      const wasLeaked = SEC.leaked;
      SEC.leaked = false;
      secTerm([
        ["vault kv put secret/prod/stripe STRIPE_SECRET_KEY=<new key from the Stripe dashboard>", "cmd"],
        ["Key: version   Value: 2", ""],
        ["# Old key revoked in Stripe. Anyone holding it now gets 401 errors.", "info"],
        [SEC.deployed ? "==> Restarted the service to load version 2 ✓" : "==> The next deploy will load version 2", "ok"],
      ]);
      if (wasLeaked) toast("The leaked key is now useless. That's why rotation matters.");
    },
  };
  $("#secSteps").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sec]");
    if (!b) return;
    const id = b.dataset.sec;
    SEC_ACTIONS[id.startsWith("push") ? "push" : id]();
    renderSecrets();
  });
  $("#secTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-file]");
    if (!b || b.disabled) return;
    SEC.file = b.dataset.file;
    renderSecrets();
  });
  $("#secReset").addEventListener("click", secReset);
  secReset();

  /* ============================================================
     PAYMENTS (Stripe test mode)
     ============================================================ */
  const TEST_CARDS = [
    { num: "4242424242424242", label: "4242 · succeeds", outcome: "ok" },
    { num: "4000000000000002", label: "0002 · declined", outcome: "declined" },
    { num: "4000002500003155", label: "3155 · asks for 3-D Secure", outcome: "3ds" },
    { num: "4000000000009995", label: "9995 · insufficient funds", outcome: "funds" },
  ];
  const groupCard = (d) => d.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  const luhn = (d) => {
    let s = 0;
    for (let i = 0; i < d.length; i++) {
      let n = +d[d.length - 1 - i];
      if (i % 2) { n *= 2; if (n > 9) n -= 9; }
      s += n;
    }
    return d.length >= 13 && s % 10 === 0;
  };
  $("#payCards").innerHTML = TEST_CARDS.map((c, i) => `<button class="chip${i === 0 ? " is-active" : ""}" type="button" data-card="${i}">${esc(c.label)}</button>`).join("");
  $("#payCards").addEventListener("click", (e) => {
    const b = e.target.closest("[data-card]");
    if (!b) return;
    $("#payCard").value = groupCard(TEST_CARDS[+b.dataset.card].num);
    $$("#payCards .chip").forEach((c) => c.classList.toggle("is-active", c === b));
  });
  $("#payCard").addEventListener("input", (e) => {
    const el = e.target;
    el.value = groupCard(el.value);
    const d = el.value.replace(/\D/g, "");
    $$("#payCards .chip").forEach((c) => c.classList.toggle("is-active", TEST_CARDS[+c.dataset.card].num === d));
  });
  $("#payLog").innerHTML = '<li class="muted small">Pick a test card and press Pay. The events between the browser, Stripe and your server appear here.</li>';
  let payBusy = false;
  const payEv = async (route, title, note = "", cls = "", extra = "", pause = true) => {
    const li = document.createElement("li");
    li.className = "ev " + cls;
    li.innerHTML = `<div class="ev__route"><span>${esc(route)}</span><span>${clock()}</span></div><code>${esc(title)}</code>${note ? `<p>${esc(note)}</p>` : ""}${extra}`;
    $("#payLog").appendChild(li);
    li.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    if (pause) await wait(750);
    return li;
  };
  const payResult = (ok, title, text) => {
    $("#payResult").innerHTML = `<div class="result result--${ok ? "ok" : "bad"}">${icon(ok ? "circle-check" : "ban")}<div><b>${esc(title)}</b><p>${esc(text)}</p></div></div>`;
  };
  $("#payForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (payBusy) return;
    const digits = $("#payCard").value.replace(/\D/g, "");
    const exp = $("#payExp").value.match(/^\s*(\d{1,2})\s*\/\s*(\d{2})\s*$/);
    const cvc = /^\d{3,4}$/.test($("#payCvc").value.trim());
    $("#payLog").innerHTML = "";
    $("#payResult").innerHTML = "";
    // Stripe.js checks the form in the browser before anything is sent
    if (!luhn(digits)) return payResult(false, "Your card number is invalid", "Stripe.js checks the number in the browser first (the Luhn checksum), before any request is sent.");
    const now = new Date();
    const expOk = exp && +exp[1] >= 1 && +exp[1] <= 12 && new Date(2000 + +exp[2], +exp[1], 1) > now;
    if (!expOk) return payResult(false, "Your card's expiry date is invalid or in the past", "Use any future date, like 12 / 34.");
    if (!cvc) return payResult(false, "Your card's security code is incomplete", "Use any 3 digits, like 123.");

    payBusy = true;
    $("#payGo").disabled = true;
    const card = TEST_CARDS.find((c) => c.num === digits);
    const pi = "pi_3Q" + randHex(12);
    const idem = "idem_" + randHex(10);
    const last4 = digits.slice(-4);
    await payEv("Browser → Your server", 'POST /api/checkout { "plan": "pro" }', "The browser sends only the plan. Your server sets the price, so nobody can edit it to $0.");
    await payEv("Your server → Stripe", `POST /v1/payment_intents  amount=900 currency=usd`, `Sent with the secret key and Idempotency-Key: ${idem}. Stripe returns ${pi} and a client_secret.`);
    if ($("#payDouble").checked) {
      await payEv("Browser → Your server (2nd click)", 'POST /api/checkout { "plan": "pro" }', `Same Idempotency-Key, so Stripe hands back the same ${pi}. The customer is charged once, not twice.`, "ev--warn");
    }
    await payEv("Browser → Stripe", `stripe.confirmCardPayment(client_secret)`, `The card (•••• ${last4}) goes straight to Stripe in a secure iframe. Your server never sees it, which keeps you out of most PCI-DSS work.`);

    let outcome = card ? card.outcome : "notest";
    if (outcome === "3ds") {
      const li = await payEv("Stripe → Browser", "status: requires_action (3-D Secure)", "The bank wants the customer to confirm this payment.", "ev--auth",
        `<div class="row"><button class="btn btn--small btn--primary" type="button" data-auth="ok">${icon("shield-check")} Complete authentication</button><button class="btn btn--small btn--ghost" type="button" data-auth="fail">Fail authentication</button></div>`, false);
      const choice = await new Promise((res) => li.addEventListener("click", (ev) => { const b = ev.target.closest("[data-auth]"); if (b) res(b.dataset.auth); }));
      $$("[data-auth]", li).forEach((b) => (b.disabled = true));
      outcome = choice === "ok" ? "ok" : "authfail";
    }
    const fail = {
      declined: ["card_declined", "generic_decline", "Your card was declined."],
      funds: ["card_declined", "insufficient_funds", "Your card has insufficient funds."],
      authfail: ["payment_intent_authentication_failure", "authentication_failed", "3-D Secure authentication failed."],
      notest: ["card_declined", "test_mode_live_card", "Your card was declined. This checkout is in test mode, so real cards are rejected."],
    }[outcome];
    if (fail) {
      await payEv("Stripe → Browser", `error: ${fail[0]} (${fail[1]})`, "Show a friendly message and let the customer try another card.", "ev--bad");
      await payEv("Stripe → Your server", "webhook: payment_intent.payment_failed", "Signature checked. Log it, maybe email the customer. Nothing gets unlocked.", "ev--bad");
      payResult(false, fail[2], outcome === "notest" ? "Use one of the Stripe test cards below the form." : "No money moved and the plan stays Free. Your server only unlocks Pro after a success webhook.");
    } else {
      await payEv("Stripe → Browser", "status: succeeded", "The browser shows a thank-you page, but your server doesn't trust that alone.", "ev--ok");
      await payEv("Stripe → Your server", "POST /webhooks/stripe", "Stripe-Signature header verified with your webhook secret ✓", "ev--ok",
        `<pre class="codebox">{\n  "type": "payment_intent.succeeded",\n  "data": { "object": { "id": "${pi}", "amount": 900, "currency": "usd", "status": "succeeded" } }\n}</pre>`);
      await payEv("Your server → Database", "UPDATE users SET plan = 'pro' WHERE id = 42", "Then a receipt email goes out through SendGrid.", "ev--ok");
      payResult(true, "Payment succeeded. Pro is unlocked for user_42.", "Unlock features from the webhook, not from the browser's success page: the customer might close the tab, or fake that page.");
    }
    payBusy = false;
    $("#payGo").disabled = false;
  });

  /* ============================================================
     ENCRYPTION (HTTPS on the wire, password hashing at rest)
     ============================================================ */
  const COMMON = new Set("123456 123456789 12345678 password password1 password123 qwerty qwerty123 abc123 111111 iloveyou admin admin123 welcome welcome1 letmein monkey dragon football sunshine sunshine123 princess 000000 baseball trustno1 shadow master hello123 secret".split(" "));
  const enc = new TextEncoder();
  const subtle = window.crypto && crypto.subtle;
  const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/=+$/, "");
  const PBKDF2_ROUNDS = 600000; // OWASP's current guidance for PBKDF2-HMAC-SHA256
  const sha256 = async (s) => toHex(await subtle.digest("SHA-256", enc.encode(s)));
  const pbkdf2 = async (pw, salt) => {
    const key = await subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
    return toB64(await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ROUNDS }, key, 256));
  };
  const crackTime = (pw, guessesPerSec) => {
    if (!pw) return "instantly";
    if (COMMON.has(pw.toLowerCase())) return null;
    let set = 0;
    if (/[a-z]/.test(pw)) set += 26;
    if (/[A-Z]/.test(pw)) set += 26;
    if (/\d/.test(pw)) set += 10;
    if (/[^a-zA-Z\d]/.test(pw)) set += 33;
    const secs = Math.pow(set, pw.length) / 2 / guessesPerSec;
    const units = [["seconds", 60], ["minutes", 60], ["hours", 24], ["days", 365]];
    if (secs < 1) return "under a second";
    let v = secs;
    for (const [name, step] of units) {
      if (v < step) return `about ${fmtNum(v)} ${name}`;
      v /= step;
    }
    if (v < 1e3) return `about ${fmtNum(v)} years`;
    if (v < 1e6) return `about ${fmtNum(v / 1e3)} thousand years`;
    if (v < 1e9) return `about ${fmtNum(v / 1e6)} million years`;
    return "billions of years";
  };
  const CRY = { leaked: false, run: 0, timer: null };
  const renderWire = () => {
    const pw = $("#cryPass").value;
    const tls = $("#cryTls").checked;
    $("#cryWireLabel").textContent = tls ? "What a hacker on café Wi-Fi sees (HTTPS)" : "What a hacker on café Wi-Fi sees (plain HTTP)";
    if (!tls) {
      $("#cryWire").innerHTML = `POST /login HTTP/1.1\nHost: ai-stack.dev\nContent-Type: application/x-www-form-urlencoded\n\nemail=aisha%40example.com&amp;password=<span class="leak">${esc(encodeURIComponent(pw))}</span>`;
    } else {
      const bytes = randHex(2 * (150 + pw.length)).match(/../g).join(" ");
      $("#cryWire").innerHTML = `TLS 1.3 · Application Data · ${150 + pw.length} bytes\n17 03 03 ${bytes}\n\n<span class="lockline">🔒 Encrypted with AES-GCM. Only ai-stack.dev holds the key to read it.</span>`;
    }
  };
  const renderHashes = async () => {
    const pw = $("#cryPass").value;
    const run = ++CRY.run;
    const common = COMMON.has(pw.toLowerCase());
    const crackLine = (txt) => (CRY.leaked ? `<p class="crack">${icon("triangle-alert", "ic ic--inline")} <b>After a leak:</b> ${esc(txt)}</p>` : "");
    if (!subtle) {
      $("#cryHashes").innerHTML = '<p class="muted small">This browser blocks the Web Crypto API on this page. Open the site over http://localhost or https:// to see real hashes.</p>';
      return;
    }
    const sha = await sha256(pw);
    $("#cryHashes").style.opacity = "0.55"; // PBKDF2 is slow on purpose: dim the old result while it runs
    const saltA = crypto.getRandomValues(new Uint8Array(16));
    const saltB = crypto.getRandomValues(new Uint8Array(16));
    const t0 = performance.now();
    const pA = await pbkdf2(pw, saltA);
    const ms = Math.round(performance.now() - t0);
    const pB = await pbkdf2(pw, saltB);
    if (run !== CRY.run) return; // a newer keystroke replaced this one
    $("#cryHashes").style.opacity = "";
    const shaTime = crackTime(pw, 1e10);
    const slowTime = crackTime(pw, 1e4);
    const fmt = (salt, hash) => `pbkdf2_sha256$${PBKDF2_ROUNDS}$${toB64(salt)}$${hash}`;
    $("#cryHashes").innerHTML = `
      <div class="hrow is-bad"><div class="hrow__head"><b>Plain text</b><span class="st st--bad">Never</span></div>
        <code>aisha: ${esc(pw)}\nrahul: ${esc(pw)}</code>
        ${crackLine("readable straight away. Every account is exposed, and on other sites too if people reuse passwords.")}</div>
      <div class="hrow"><div class="hrow__head"><b>SHA-256, no salt</b><span class="st st--warn">Too fast</span></div>
        <code>aisha: ${sha}\nrahul: ${sha}</code>
        <p>Same password, same hash. A leak shows who shares a password.</p>
        ${crackLine(common ? `cracked instantly. "${pw}" is on every list of common passwords.` : `a GPU tries about 10 billion guesses a second, so this takes ${shaTime}.`)}</div>
      <div class="hrow is-ok"><div class="hrow__head"><b>PBKDF2 · ${fmtNum(PBKDF2_ROUNDS)} rounds · random salt</b><span class="st st--ok">Do this</span></div>
        <code>aisha: ${fmt(saltA, pA)}\nrahul: ${fmt(saltB, pB)}</code>
        <p>A unique salt makes every hash different. Each one took ${ms} ms on purpose. bcrypt and Argon2 work the same way.</p>
        ${crackLine(common ? "still found quickly, because common passwords are tried first. Slow hashing protects strong passwords, so block common ones at sign-up." : `only about 10,000 guesses a second are possible, so this takes ${slowTime}.`)}</div>`;
  };
  $("#cryPass").addEventListener("input", () => {
    renderWire();
    clearTimeout(CRY.timer);
    CRY.timer = setTimeout(renderHashes, 350);
  });
  $("#cryTls").addEventListener("change", renderWire);
  $("#cryLeak").addEventListener("click", () => {
    CRY.leaked = true;
    renderHashes();
    toast("Database leaked! Compare what an attacker gets from each storage method.");
  });
  renderWire();
  renderHashes();

  /* ============================================================
     DEVOPS LABS: tabs
     ============================================================ */
  function selectOps(tab) {
    $$("#opsTabs [data-ops]").forEach((b) => b.setAttribute("aria-selected", b.dataset.ops === tab));
    $$("#devops-labs [data-ops-panel]").forEach((p) => (p.hidden = p.dataset.opsPanel !== tab));
  }
  $("#opsTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-ops]"); if (b) selectOps(b.dataset.ops); });
  selectOps("docker");
  const opsPanel = (id) => $(`[data-ops-panel="${id}"]`);

  /* ============================================================
     DOCKER (layers, build cache, containers)
     ============================================================ */
  const DK_FROM = { id: "from", kw: "FROM", arg: "node:20-alpine", size: 132e6, t: 6.4 };
  const DK_WORK = { id: "work", kw: "WORKDIR", arg: "/app", size: 0, t: 0.1 };
  const DK_PKG = { id: "pkg", kw: "COPY", arg: "package*.json ./", size: 0.2e6, t: 0.1 };
  const DK_NPM = { id: "npm", kw: "RUN", arg: "npm ci --omit=dev", size: 48e6, t: 14.2 };
  const DK_ALL = { id: "all", kw: "COPY", arg: ". .", size: 1.1e6, t: 0.3 };
  const DK_TAIL = [{ id: "expose", kw: "EXPOSE", arg: "3000", size: 0, t: 0 }, { id: "cmd", kw: "CMD", arg: '["node", "server.js"]', size: 0, t: 0 }];
  const DEPS = ["zod", "dayjs", "openai", "pino", "sharp"];
  const DK = { smart: true, cache: null, ver: 0, dirty: { code: false, pkg: false }, deps: 0, busy: false, ctrs: [], seq: 0, layers: [] };
  const dkSteps = () => (DK.smart ? [DK_FROM, DK_WORK, DK_PKG, DK_NPM, DK_ALL, ...DK_TAIL] : [DK_FROM, DK_WORK, DK_ALL, DK_NPM, ...DK_TAIL]);
  const stepSize = (s) => (s.id === "npm" ? s.size + DK.deps * 3e6 : s.size);
  const dkOut = $("#dkOut");
  const renderDkLines = (status = {}) => {
    $("#dkLines").innerHTML = dkSteps().map((s, i) => {
      const changed = (s.id === "pkg" && DK.dirty.pkg) || (s.id === "all" && (DK.dirty.pkg || DK.dirty.code));
      const st = status[i];
      return `<li class="${st === "run" ? "is-run" : ""}${changed ? " is-changed" : ""}"><span class="kw">${s.kw}</span> ${esc(s.arg)}${st && st !== "run" ? `<span class="st ${st === "CACHED" ? "st--ok" : "st--warn"}">${st}</span>` : ""}</li>`;
    }).join("");
    const d = [DK.dirty.code && "server.js", DK.dirty.pkg && "package.json"].filter(Boolean);
    $("#dkDirty").textContent = d.length ? `● changed since last build: ${d.join(", ")}` : "";
  };
  const renderDkLayers = () => {
    $("#dkLayers").innerHTML = DK.layers.length
      ? DK.layers.map((l) => `<div class="layer${l.cached ? "" : " is-new"}" title="${l.cached ? "Reused from cache" : "Built in this build"}"><span>${esc(l.kw + " " + l.arg)}</span><em>${fmtBytes(l.size)}</em></div>`).join("")
      : '<p class="muted small">No image yet. Press docker build.</p>';
  };
  const upFor = (c) => {
    const s = Math.round((Date.now() - c.started) / 1000);
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m`;
  };
  const renderCtrs = () => {
    $("#dkCtrs").innerHTML = DK.ctrs.length
      ? DK.ctrs.map((c) => {
        const old = c.ver < DK.ver;
        return `<div class="ctr${old ? " is-old" : ""}"><span class="ctr__dot"></span><div><b>${c.name}</b><small>my-app:v${c.ver} · localhost:${c.port} · Up <span data-up="${c.name}">${upFor(c)}</span></small>${old ? '<small class="st st--warn">old image: restart to update</small>' : ""}</div>
          <button class="icon-btn" data-stop="${c.name}" aria-label="Stop ${c.name}" title="docker stop ${c.name}">${icon("x")}</button></div>`;
      }).join("")
      : '<p class="muted small">No containers running. Build, then press docker run.</p>';
  };
  setInterval(() => {
    if (!onScreen(opsPanel("docker"))) return;
    DK.ctrs.forEach((c) => { const el = $(`[data-up="${c.name}"]`); if (el) el.textContent = upFor(c); });
  }, 1000);
  const dkBusy = (on) => {
    DK.busy = on;
    ["#dkBuild", "#dkRun", "#dkCode", "#dkDep", "#dkSmart"].forEach((s) => ($(s).disabled = on));
  };
  $("#dkBuild").addEventListener("click", async () => {
    if (DK.busy) return;
    dkBusy(true);
    const steps = dkSteps();
    const n = steps.length;
    const tag = `my-app:v${DK.ver + 1}`;
    const first = !DK.cache;
    const dirtyBefore = { ...DK.dirty };
    term(dkOut, `docker build -t ${tag} .`, "cmd");
    let invalid = first, total = 0, reused = 0, npmRebuilt = false;
    const status = {};
    const layers = [];
    for (let i = 0; i < n; i++) {
      const s = steps[i];
      if (!invalid) {
        if (DK.cache.smart !== DK.smart && i >= 2) invalid = true; // the Dockerfile changed from line 3
        else if (s.id === "pkg" && DK.dirty.pkg) invalid = true;
        else if (s.id === "all" && (DK.dirty.pkg || DK.dirty.code)) invalid = true;
      }
      status[i] = "run";
      renderDkLines(status);
      const t = invalid ? s.t + (s.id === "npm" ? DK.deps * 1.5 : 0) : 0;
      await wait(invalid ? Math.min(1300, 220 + t * 75) : 140);
      if (invalid) { total += t; if (s.id === "npm") npmRebuilt = true; } else reused++;
      status[i] = invalid ? (t >= 0.1 ? t.toFixed(1) + "s" : "0.0s") : "CACHED";
      const label = s.id === "from" && invalid ? `${s.t.toFixed(1)}s (downloaded base image)` : status[i];
      term(dkOut, ` => [${i + 1}/${n}] ${s.kw} ${s.arg}  ${label}`, invalid ? "hl" : "ok");
      if (["FROM", "COPY", "RUN"].includes(s.kw)) layers.push({ kw: s.kw, arg: s.arg, size: stepSize(s), cached: !invalid });
      renderDkLines(status);
    }
    DK.ver++;
    DK.cache = { smart: DK.smart };
    DK.dirty = { code: false, pkg: false };
    DK.layers = layers;
    const size = layers.reduce((a, l) => a + l.size, 0);
    term(dkOut, ` => naming to docker.io/library/${tag}   (${fmtBytes(size)})`, "info");
    term(dkOut, `Built in ${total.toFixed(1)} s · ${reused} of ${n} steps reused from cache`, "ok");
    $("#dkTime").textContent = total.toFixed(1) + " s";
    $("#dkCached").textContent = `${reused} / ${n}`;
    $("#dkSize").textContent = fmtBytes(size);
    renderDkLines(status);
    renderDkLayers();
    renderCtrs();
    let msg;
    if (first) msg = "First build: every step ran, and the base image was downloaded. Now edit server.js and build again.";
    else if (!total) msg = "Nothing changed, so every layer came from the cache.";
    else if (npmRebuilt && !dirtyBefore.pkg) msg = "Only code changed, but npm ci ran again because COPY . . comes before it. Turn on smart order to fix that.";
    else if (npmRebuilt) msg = "package.json changed, so dependencies were reinstalled. That one is expected.";
    else msg = "Only the code layer was rebuilt. npm ci came from the cache, so the build took under a second.";
    toast(msg);
    if (DK.ctrs.length) term(dkOut, "# Running containers still use their old image. Stop them and run again to update.", "info");
    dkBusy(false);
  });
  $("#dkRun").addEventListener("click", () => {
    if (DK.busy) return;
    if (!DK.ver) {
      term(dkOut, "docker run -d -p 3000:3000 my-app", "cmd");
      term(dkOut, "Unable to find image 'my-app:latest' locally. Build the image first.", "err");
      return;
    }
    if (DK.ctrs.length >= 4) return toast("Demo limit: 4 containers. Stop one first.");
    const used = DK.ctrs.map((c) => c.port);
    const port = [3000, 3001, 3002, 3003].find((p) => !used.includes(p));
    const name = `web-${++DK.seq}`;
    term(dkOut, `docker run -d -p ${port}:3000 --name ${name} my-app:v${DK.ver}`, "cmd");
    term(dkOut, randHex(12), "info");
    DK.ctrs.push({ name, ver: DK.ver, port, started: Date.now() });
    renderCtrs();
    if (DK.ctrs.length === 2) toast("Two containers from one image: each is isolated, with its own port. That's how you scale.");
  });
  $("#dkCtrs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-stop]");
    if (!b) return;
    term(dkOut, `docker stop ${b.dataset.stop}`, "cmd");
    DK.ctrs = DK.ctrs.filter((c) => c.name !== b.dataset.stop);
    renderCtrs();
  });
  $("#dkCode").addEventListener("click", () => {
    DK.dirty.code = true;
    term(dkOut, "# Edited server.js: changed the homepage text", "info");
    renderDkLines();
  });
  $("#dkDep").addEventListener("click", () => {
    const dep = DEPS[DK.deps % DEPS.length];
    DK.deps++;
    DK.dirty.pkg = true;
    term(dkOut, `npm install ${dep}`, "cmd");
    term(dkOut, `added 1 package: package.json and package-lock.json changed`, "info");
    renderDkLines();
  });
  $("#dkSmart").addEventListener("change", (e) => {
    DK.smart = e.target.checked;
    renderDkLines();
    if (DK.cache) toast("The Dockerfile changed. The next build can only reuse the layers above the first changed line.");
  });
  term(dkOut, "# Press docker build to turn the Dockerfile into an image.", "info");
  renderDkLines();
  renderDkLayers();
  renderCtrs();

  /* ============================================================
     CI/CD (GitHub Actions pipeline, rollback)
     ============================================================ */
  const CI_STAGES = [
    { id: "checkout", name: "Checkout", icon: "git-branch", t: [1, 2], log: "actions/checkout@v4 · fetched commit {sha}" },
    { id: "install", name: "Install", icon: "download", t: [11, 16], log: "npm ci · added 312 packages" },
    { id: "lint", name: "Lint", icon: "search-check", t: [4, 7], log: "eslint . · 0 problems" },
    { id: "test", name: "Test", icon: "flask-conical", t: [18, 26], log: "npm test · 42 passed, 0 failed" },
    { id: "build", name: "Build", icon: "boxes", t: [24, 38], log: "docker build · my-app:{sha}" },
    { id: "staging", name: "Staging", icon: "server", t: [14, 20], log: "deployed to staging · smoke test GET /health → 200" },
    { id: "prod", name: "Production", icon: "rocket", t: [18, 26], log: "rolling update · 3 of 3 pods on {ver} · zero downtime" },
  ];
  const CI_SCEN = {
    clean: { label: "feat: add dark mode toggle", note: "A good commit" },
    test: { label: "fix: discount calculation", note: "Breaks a unit test" },
    escaped: { label: "perf: faster checkout query", note: "Has a bug that no test covers" },
  };
  const CI = { scen: "clean", busy: false, minor: 3, run: 41, prev: null, prod: { ver: "v1.3", healthy: true },
    hist: [{ ver: "v1.3", msg: "feat: export orders to CSV", st: "live" }, { ver: "v1.2", msg: "fix: typo on pricing page", st: "old" }] };
  $("#ciScen").innerHTML = Object.entries(CI_SCEN).map(([k, o]) => optHTML(k, o, k === CI.scen, "ci")).join("");
  $("#ciScen").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ci]");
    if (!b || CI.busy) return;
    CI.scen = b.dataset.ci;
    $$("#ciScen .opt").forEach((o) => o.setAttribute("aria-checked", o === b));
  });
  const renderPipe = () => {
    $("#ciPipe").innerHTML = CI_STAGES.map((s) => `<li data-stage="${s.id}"><span class="pipe__dot">${icon(s.icon)}</span>${esc(s.name)}<small></small></li>`).join("");
  };
  const HIST_ST = { live: ["st--ok", "live"], old: ["st--muted", "replaced"], failed: ["st--bad", "blocked"], rolled: ["st--warn", "rolled back"] };
  const renderCiProd = () => {
    const p = CI.prod;
    $("#ciProd").innerHTML = `<div class="prod${p.healthy ? "" : " is-bad"}"><span class="lb__icon">${icon("server")}</span><div><b>${p.ver}</b><small>my-app · 3 pods</small></div>
      <span class="st ${p.healthy ? "st--ok" : "st--bad"}">${p.healthy ? "Healthy" : "Errors 12%"}</span></div>
      ${p.healthy ? "" : `<div class="prod__actions"><button class="btn btn--small btn--danger" id="ciRollback">${icon("rotate-ccw")} Roll back to ${CI.prev}</button></div>`}`;
    $("#ciHist").innerHTML = CI.hist.slice(0, 8).map((x) => `<li><b>${x.ver}</b><span title="${esc(x.msg)}">${esc(x.msg)}</span><span class="st ${HIST_ST[x.st][0]}">${HIST_ST[x.st][1]}</span></li>`).join("");
  };
  const ciLog = (time, who, text, cls = "") => logLine($("#ciLog"), who, text, cls, 60, time);
  $("#ciPush").addEventListener("click", async () => {
    if (CI.busy) return;
    CI.busy = true;
    $("#ciPush").disabled = true;
    $$("#ciScen .opt").forEach((o) => (o.disabled = true));
    const sc = CI_SCEN[CI.scen];
    const sha = randHex(7);
    const ver = `v1.${CI.minor + 1}`;
    renderPipe();
    $("#ciLog").innerHTML = "";
    $("#ciRun").textContent = `run #${++CI.run} · ${sha}`;
    ciLog("0s", "git", `push origin main: "${sc.label}"`);
    let elapsed = 0, failed = false;
    for (const s of CI_STAGES) {
      const li = $(`[data-stage="${s.id}"]`);
      li.classList.add("is-active");
      await wait(620);
      const dur = rand(s.t[0], s.t[1]);
      elapsed += dur;
      li.classList.remove("is-active");
      if (CI.scen === "test" && s.id === "test") {
        failed = true;
        li.classList.add("is-bad");
        $("small", li).textContent = "failed";
        ciLog(`${elapsed}s`, "test", "FAIL tests/cart.test.js", "bad");
        ciLog("", "", "✕ applies a 10% discount: expected 90, received 100", "bad");
        ciLog("", "", "Tests: 1 failed, 41 passed", "bad");
        $$("#ciPipe li:not(.is-done):not(.is-bad)").forEach((x) => x.classList.add("is-skip"));
        ciLog(`${elapsed}s`, "result", `Workflow failed. Nothing deployed: production is still on ${CI.prod.ver}.`, "bad");
        CI.hist.unshift({ ver: "—", msg: sc.label, st: "failed" });
        toast("The pipeline caught the bug before any user saw it. Fix the test and push again.");
        break;
      }
      li.classList.add("is-done");
      $("small", li).textContent = dur + "s";
      ciLog(`${elapsed}s`, s.id, s.log.replace("{sha}", sha).replace("{ver}", ver));
      if (s.id === "prod") {
        CI.minor++;
        CI.prev = CI.prod.ver;
        CI.hist.forEach((x) => { if (x.st === "live") x.st = "old"; });
        CI.hist.unshift({ ver, msg: sc.label, st: "live" });
        CI.prod = { ver, healthy: true };
      }
    }
    if (!failed) {
      ciLog(`${elapsed}s`, "result", `Shipped ${ver} to production in ${elapsed} s. Nobody logged in to a server.`, "ok");
      renderCiProd();
      if (CI.scen === "escaped") {
        await wait(1400);
        CI.prod.healthy = false;
        ciLog("+2m", "alert", `Error rate 12% on POST /checkout since ${ver}. Paging the on-call engineer.`, "bad");
        toast("Every check passed, but users are hitting errors. Roll back first, then investigate.");
      }
    }
    renderCiProd();
    CI.busy = false;
    $("#ciPush").disabled = false;
    $$("#ciScen .opt").forEach((o) => (o.disabled = false));
  });
  $("#ciProd").addEventListener("click", async (e) => {
    const b = e.target.closest("#ciRollback");
    if (!b || CI.busy) return;
    b.disabled = true;
    const bad = CI.prod.ver;
    ciLog("+3m", "rollback", `Redeploying ${CI.prev}. It was already built and tested, so there's nothing to rebuild.`, "warn");
    await wait(900);
    CI.hist.forEach((x) => { if (x.ver === bad && x.st === "live") x.st = "rolled"; });
    const back = CI.hist.find((x) => x.ver === CI.prev);
    if (back) back.st = "live";
    CI.prod = { ver: CI.prev, healthy: true };
    ciLog("+4m", "result", `Back on ${CI.prev}, error rate 0.2%. Next: add a test for this bug.`, "ok");
    renderCiProd();
    toast(`Back on ${CI.prev} in under a minute. Now write a test so the pipeline catches this bug next time.`);
  });
  renderPipe();
  renderCiProd();

  /* ============================================================
     KUBERNETES (load balancer, HPA autoscaling, self-healing)
     ============================================================ */
  const POD_CAP = 250; // requests per second one pod handles at 100% CPU
  const K = { load: 300, hpa: true, replicas: 2, pods: [], up: 0, down: 0, warnCool: 0 };
  const podName = () => "web-" + Math.random().toString(36).slice(2, 7);
  const newPod = (state = "Running", timer = 0) => ({ name: podName(), state, timer, cpu: 0, rps: 0, restarts: 0 });
  K.pods = [newPod(), newPod()];
  const k8sLog = (who, text, cls = "") => logLine($("#k8sLog"), who, text, cls, 30);
  const POD_ST = { Running: ["st--ok", "Running"], Pending: ["st--info", "Starting"], Crashed: ["st--bad", "CrashLoop"], Terminating: ["st--muted", "Terminating"] };
  const renderPods = () => {
    const grid = $("#k8sGrid");
    const seen = new Set();
    K.pods.forEach((p) => {
      seen.add(p.name);
      let el = grid.querySelector(`[data-pod="${p.name}"]`);
      if (!el) {
        el = document.createElement("div");
        el.className = "pod";
        el.dataset.pod = p.name;
        el.innerHTML = `<div class="pod__top"><img src="assets/logos/kubernetes.svg" alt="" /><b>${p.name}</b></div><div class="pod__st"><span class="st"></span><small class="pod__rs"></small></div><div class="pod__cpu"><i></i></div><div class="pod__meta"><span class="c"></span><span class="r"></span></div>`;
        grid.appendChild(el);
      }
      const [cls, label] = POD_ST[p.state];
      const st = $(".st", el);
      st.className = "st " + cls;
      st.textContent = label;
      $(".pod__rs", el).textContent = p.restarts ? `↻ ${p.restarts}` : "";
      $(".pod__rs", el).title = p.restarts ? `Restarted ${p.restarts} time(s)` : "";
      el.classList.toggle("is-pending", p.state === "Pending");
      el.classList.toggle("is-crashed", p.state === "Crashed");
      el.classList.toggle("is-leaving", p.state === "Terminating");
      const bar = $(".pod__cpu i", el);
      bar.style.width = p.cpu + "%";
      bar.className = p.cpu >= 90 ? "is-bad" : p.cpu >= 70 ? "is-warn" : "";
      $(".c", el).textContent = `CPU ${p.cpu}%`;
      $(".r", el).textContent = `${p.rps} req/s`;
    });
    $$("[data-pod]", grid).forEach((el) => { if (!seen.has(el.dataset.pod)) el.remove(); });
  };
  const k8sStats = () => {
    const ready = K.pods.filter((p) => p.state === "Running");
    const cap = ready.length * POD_CAP;
    const served = Math.min(K.load, cap);
    const failed = K.load - served;
    K.pods.forEach((p) => { p.rps = 0; p.cpu = 0; });
    ready.forEach((p) => {
      p.rps = Math.round(served / ready.length);
      p.cpu = Math.min(100, Math.round(4 + (p.rps / POD_CAP) * 96));
    });
    const util = cap ? K.load / cap : K.load ? 9 : 0;
    const p95 = !ready.length && K.load ? null : Math.round(45 + (util > 0.7 ? (util - 0.7) * 500 : 0) + (util > 1 ? (util - 1) * 1600 : 0));
    const avg = ready.length ? Math.round(ready.reduce((a, p) => a + p.cpu, 0) / ready.length) : 0;
    return { ready: ready.length, failed, p95, avg };
  };
  const renderK8s = () => {
    const s = k8sStats();
    renderPods();
    const total = K.pods.filter((p) => p.state !== "Terminating").length;
    $("#k8sPods").textContent = `${s.ready} / ${total}`;
    $("#k8sCpu").textContent = s.avg + "%";
    $("#k8sLat").textContent = s.p95 === null ? "timeout" : fmtNum(Math.min(s.p95, 9999)) + " ms";
    $("#k8sErr").textContent = fmtNum(s.failed);
    $("#k8sErr").style.color = s.failed ? "var(--bad)" : "";
    $("#k8sLbTxt").textContent = s.ready
      ? `${fmtNum(K.load)} req/s spread across ${s.ready} ready pod${s.ready > 1 ? "s" : ""}${s.failed ? ` · ${fmtNum(s.failed)} req/s rejected (503)` : ""}`
      : `${fmtNum(K.load)} req/s and no ready pods: every request fails`;
    $("#k8sReplicas").textContent = K.hpa ? total : K.replicas;
    return s;
  };
  const addPods = (n) => { for (let i = 0; i < n; i++) K.pods.push(newPod("Pending", 3)); };
  const removePods = (n) => {
    const victims = K.pods.filter((p) => p.state !== "Terminating").slice(-n);
    victims.forEach((p) => { p.state = "Terminating"; p.timer = 2; });
    return victims.length;
  };
  const k8sTick = () => {
    K.pods.forEach((p) => {
      if (p.timer > 0) p.timer--;
      if (p.timer > 0) return;
      if (p.state === "Pending") { p.state = "Running"; k8sLog("kubelet", `Pod ${p.name} passed its readiness probe and joined the load balancer`); }
      else if (p.state === "Crashed") { p.state = "Pending"; p.timer = 2; p.restarts++; k8sLog("kubelet", `Restarting the container in ${p.name} (restart ${p.restarts})`, ["warn", ""]); }
    });
    K.pods = K.pods.filter((p) => !(p.state === "Terminating" && p.timer === 0));
    const s = renderK8s();
    const active = K.pods.filter((p) => p.state !== "Terminating").length;
    if (K.hpa) {
      const desired = clamp(Math.ceil(K.load / (POD_CAP * 0.7)), 2, 10);
      if (desired > active) {
        K.down = 0;
        if (++K.up >= 2) { addPods(desired - active); k8sLog("HPA", `CPU ${s.avg}% is above the 70% target. Scaled web from ${active} to ${desired} pods`, ["warn", ""]); K.up = 0; }
      } else if (desired < active) {
        K.up = 0;
        if (++K.down >= 6) { removePods(1); k8sLog("HPA", `Load is low. Scaled web from ${active} to ${active - 1} pods`); K.down = 0; }
      } else { K.up = 0; K.down = 0; }
    } else if (active < K.replicas) {
      addPods(K.replicas - active);
      k8sLog("ReplicaSet", `Creating ${K.replicas - active} pod(s) to match replicas: ${K.replicas}`);
    } else if (active > K.replicas) {
      removePods(active - K.replicas);
      k8sLog("ReplicaSet", `Removing ${active - K.replicas} pod(s) to match replicas: ${K.replicas}`);
    }
    if (s.failed && --K.warnCool <= 0) {
      k8sLog("Service", `${fmtNum(s.failed)} req/s failing with 503: every ready pod is at 100% CPU`, ["bad", "bad"]);
      K.warnCool = 4;
    }
    renderK8s();
  };
  setInterval(() => { if (onScreen(opsPanel("k8s"))) k8sTick(); }, 1000);
  const setLoad = (v) => {
    K.load = +v;
    $("#k8sLoad").value = v;
    $("#k8sLoadOut").textContent = `${fmtNum(v)} req/s`;
    renderK8s();
  };
  $("#k8sLoad").addEventListener("input", (e) => setLoad(e.target.value));
  $("#k8sSpike").addEventListener("click", () => {
    setLoad(1800);
    k8sLog("Service", "Traffic spike: 1,800 req/s (a post went viral)", ["warn", ""]);
    toast(K.hpa ? "Spike! Watch the autoscaler add pods. Drag the slider down later to see it scale in." : "Spike with the autoscaler off: the pods max out and requests fail.");
  });
  $("#k8sKill").addEventListener("click", () => {
    const running = K.pods.filter((p) => p.state === "Running");
    if (!running.length) return toast("No running pod to crash right now");
    const p = running[Math.floor(Math.random() * running.length)];
    p.state = "Crashed";
    p.timer = 2;
    k8sLog("kubelet", `Liveness probe failed: ${p.name} exited with code 137`, ["bad", "bad"]);
    renderK8s();
    toast("A pod crashed. Nobody has to wake up: Kubernetes restarts it on its own.");
  });
  const syncManual = () => {
    $("#k8sManual").classList.toggle("is-off", K.hpa);
    $("#k8sMinus").disabled = K.hpa;
    $("#k8sPlus").disabled = K.hpa;
    $("#k8sMinus").title = $("#k8sPlus").title = K.hpa ? "Turn off the autoscaler to set replicas by hand" : "";
  };
  $("#k8sHpa").addEventListener("change", (e) => {
    K.hpa = e.target.checked;
    K.replicas = K.pods.filter((p) => p.state !== "Terminating").length;
    k8sLog("kubectl", K.hpa ? "Autoscaler on: 2 to 10 pods, target 70% CPU" : `Autoscaler off: replicas fixed at ${K.replicas}`);
    syncManual();
    renderK8s();
  });
  $("#k8sMinus").addEventListener("click", () => { K.replicas = clamp(K.replicas - 1, 1, 10); k8sLog("kubectl", `scale deployment web --replicas=${K.replicas}`); renderK8s(); });
  $("#k8sPlus").addEventListener("click", () => { K.replicas = clamp(K.replicas + 1, 1, 10); k8sLog("kubectl", `scale deployment web --replicas=${K.replicas}`); renderK8s(); });
  k8sLog("kubectl", "apply -f deployment.yaml: deployment web created with 2 pods");
  syncManual();
  renderK8s();

  /* ============================================================
     CDN (edge caching around the world)
     ============================================================ */
  // Very low-poly continents, as [lon, lat] points (decoration only)
  const LAND = [
    [[-165,65],[-150,71],[-125,70],[-95,72],[-80,68],[-65,60],[-55,52],[-60,46],[-70,43],[-76,35],[-81,31],[-80,26],[-83,29],[-90,29.5],[-97,27],[-97,21],[-90,21],[-87,21],[-88,16],[-83,10],[-78,8],[-83,8],[-92,14],[-105,20],[-110,24],[-117,32],[-124,40],[-124,48],[-133,56],[-146,60],[-155,58],[-165,60]],
    [[-55,60],[-43,60],[-22,70],[-20,75],[-60,75],[-58,70]],
    [[-24,64],[-13,64.5],[-15,66.5],[-22,66.5]],
    [[-77,8],[-62,10.5],[-52,4],[-50,0],[-35,-5],[-39,-15],[-48,-25],[-58,-35],[-65,-42],[-68,-52],[-74,-50],[-73,-40],[-71,-25],[-70,-18],[-76,-14],[-81,-5],[-80,1]],
    [[-17,21],[-17,14],[-12,8],[-8,4.5],[5,4],[9,4],[9,-1],[12,-6],[13,-12],[12,-18],[15,-27],[18,-34],[25,-34],[32,-29],[35,-24],[40,-15],[39,-5],[42,0],[51,11],[43,12],[37,22],[33,28],[32,31],[25,32],[20,31],[10,34],[10,37],[0,36],[-6,36],[-10,31],[-13,27]],
    [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
    [[-9,37],[-9,43],[-1,46],[-4,48],[2,51],[8,54],[8,57],[5,59],[6,63],[15,69],[28,71],[40,68],[55,70],[70,73],[80,73],[100,75],[110,74],[130,72],[140,72],[160,70],[180,68],[180,65],[170,60],[163,58],[157,51],[143,59],[137,54],[141,47],[135,43],[129,40],[129,35],[126,35],[126,38],[122,40],[121,37],[122,31],[120,25],[114,22],[108,21],[109,12],[105,9],[101,13],[103,5],[103.5,1.5],[100,6],[98,9],[98,16],[94,17],[92,22],[88,22],[86,20],[80,15],[78,8],[73,17],[72,21],[67,24],[60,25],[57,26],[50,30],[48,29],[51,24],[56,24],[59,22],[55,17],[45,13],[43,13],[39,20],[35,28],[34,31],[36,36],[30,36],[27,37],[26,40],[23,37],[20,40],[19,42],[13,45.5],[8,44],[3,43],[0,39],[-6,36]],
    [[-5,50],[1,51],[1.7,53],[-2,56],[-2,58.5],[-5,58.5],[-6,56],[-3,54],[-5,52]],
    [[-10,52],[-6,52],[-6,55],[-8,55.3],[-10,54]],
    [[130,31],[135,34],[140,35],[142,39],[141,41.5],[145,44],[142,45.5],[140,41],[139,38],[136,36],[131,34]],
    [[95,5.5],[98,4],[104,-3],[106,-6],[102,-4.5],[96,2]],
    [[109,1.5],[110,-3],[116,-4],[119,1],[117,7],[113,3.5]],
    [[131,-1],[141,-2.5],[150,-10],[141,-9],[137,-5]],
    [[114,-22],[122,-18],[130,-12],[136,-12],[142,-11],[146,-19],[153,-25],[151,-33],[147,-38],[140,-38],[135,-34],[131,-31.5],[124,-33],[116,-35],[114,-27]],
    [[172.5,-34.5],[178.5,-37.5],[176,-41.5],[171,-44.5],[166.5,-46],[170.5,-42],[174,-39]],
  ];
  const MAP_TOP = 75, MAP_H = 125;
  const mx = (lon) => lon + 180;
  const my = (lat) => MAP_TOP - lat;
  const ORIGIN = { lon: -77.5, lat: 38.9 };
  const CITIES = [
    { id: "la", name: "Los Angeles", lon: -118.2, lat: 34, rtt: 62 },
    { id: "sp", name: "São Paulo", lon: -46.6, lat: -23.5, rtt: 120 },
    { id: "ld", name: "London", lon: -0.1, lat: 51.5, rtt: 78 },
    { id: "lg", name: "Lagos", lon: 3.4, lat: 6.5, rtt: 150 },
    { id: "mb", name: "Mumbai", lon: 72.9, lat: 19.1, rtt: 190 },
    { id: "sg", name: "Singapore", lon: 103.8, lat: 1.35, rtt: 230 },
    { id: "tk", name: "Tokyo", lon: 139.7, lat: 35.7, rtt: 160 },
    { id: "sy", name: "Sydney", lon: 151.2, lat: -33.9, rtt: 210 },
  ];
  const CDN = { hits: 0, miss: 0, origin: 0, busy: false };
  const pinPos = (c) => `left:${(mx(c.lon) / 360) * 100}%;top:${(my(c.lat) / MAP_H) * 100}%`;
  $("#cdnMap").innerHTML = `<svg viewBox="0 0 360 ${MAP_H}" preserveAspectRatio="none" aria-hidden="true">
      ${LAND.map((poly) => `<polygon class="land" points="${poly.map(([lo, la]) => `${mx(lo)},${my(la)}`).join(" ")}" />`).join("")}
      <g id="cdnArcs"></g></svg>
    <div class="pin pin--origin" style="${pinPos(ORIGIN)}"><span class="pin__dot">${icon("server")}</span><span class="pin__label">Origin<span class="pin__extra"> · Virginia</span></span></div>
    ${CITIES.map((c) => `<div class="pin" data-pin="${c.id}" style="${pinPos(c)}"><span class="pin__dot"></span><span class="pin__label">${esc(c.name)}</span></div>`).join("")}`;
  $("#cdnMap").setAttribute("role", "img");
  $("#cdnMap").setAttribute("aria-label", "World map with the origin server in Virginia and visitors in eight cities");
  $("#cdnCities").innerHTML = CITIES.map((c) => `<button class="chip" data-city="${c.id}">${esc(c.name)}</button>`).join("");
  const arc = (c, cls) => {
    const x1 = mx(c.lon), y1 = my(c.lat), x2 = mx(ORIGIN.lon), y2 = my(ORIGIN.lat);
    const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - Math.abs(x1 - x2) * 0.18 - 4;
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`);
    p.setAttribute("class", "arc " + cls);
    $("#cdnArcs").appendChild(p);
    setTimeout(() => p.remove(), reduceMotion ? 400 : 1300);
  };
  const LAT_MAX = 1500;
  const renderCdn = () => {
    const on = $("#cdnOn").checked;
    CITIES.forEach((c) => $(`[data-pin="${c.id}"]`).classList.toggle("is-cached", on && !!c.cached));
    $("#cdnLat").innerHTML = CITIES.map((c) => {
      const l = c.last;
      const st = !l ? ["st--muted", "—"] : l.st === "hit" ? ["st--ok", "HIT"] : l.st === "miss" ? ["st--warn", "MISS"] : ["st--muted", "ORIGIN"];
      return `<div class="lat__row"><span>${esc(c.name)}</span><div class="lat__bar"><i style="width:${l ? Math.max(1.5, (Math.min(l.ms, LAT_MAX) / LAT_MAX) * 100) : 0}%"></i></div><b>${l ? fmtNum(l.ms) + " ms" : "—"}</b><span class="st ${st[0]}">${st[1]}</span></div>`;
    }).join("");
    const done = CITIES.filter((c) => c.last);
    $("#cdnAvg").textContent = done.length ? fmtNum(done.reduce((a, c) => a + c.last.ms, 0) / done.length) + " ms" : "—";
    $("#cdnHit").textContent = CDN.hits + CDN.miss ? Math.round((CDN.hits / (CDN.hits + CDN.miss)) * 100) + "%" : "—";
    $("#cdnOrigin").textContent = CDN.origin;
  };
  const cdnLoad = (c) => {
    const on = $("#cdnOn").checked;
    const edge = rand(8, 14);
    let ms, st;
    if (!on) { ms = 6 * c.rtt + 25 + rand(0, 25); st = "direct"; CDN.origin++; arc(c, "arc--origin"); }
    else if (c.cached) { ms = 6 * edge + rand(2, 6); st = "hit"; CDN.hits++; }
    else { ms = Math.round(6 * edge + 2.5 * c.rtt + 25 + rand(0, 15)); st = "miss"; CDN.miss++; CDN.origin++; c.cached = true; arc(c, "arc--edge"); }
    c.last = { ms, st };
    const pin = $(`[data-pin="${c.id}"]`);
    pin.classList.remove("is-ping"); void pin.offsetWidth; pin.classList.add("is-ping");
    renderCdn();
    return st;
  };
  $("#cdnCities").addEventListener("click", (e) => {
    const b = e.target.closest("[data-city]");
    if (!b || CDN.busy) return;
    const st = cdnLoad(CITIES.find((c) => c.id === b.dataset.city));
    if (st === "miss") toast("MISS: the edge fetched the file from Virginia and kept a copy. Load it again for a HIT.");
  });
  $("#cdnAll").addEventListener("click", async () => {
    if (CDN.busy) return;
    CDN.busy = true;
    $("#cdnAll").disabled = true;
    const res = [];
    for (const c of CITIES) { res.push(cdnLoad(c)); await wait(200); }
    const avg = Math.round(CITIES.reduce((a, c) => a + c.last.ms, 0) / CITIES.length);
    if (res.every((s) => s === "direct")) toast(`No CDN: ${avg} ms on average, and Singapore waits well over a second. Turn the CDN on and try again.`);
    else if (res.every((s) => s === "hit")) toast(`Every city was served by a nearby edge: ${avg} ms on average, and the origin wasn't touched.`);
    else toast("First visit in each region is a MISS: the edge fetches from the origin once. Press again to see HITs.");
    CDN.busy = false;
    $("#cdnAll").disabled = false;
  });
  $("#cdnPurge").addEventListener("click", () => {
    CITIES.forEach((c) => (c.cached = false));
    renderCdn();
    toast("Cache purged on every edge. Do this after you deploy new files (or use versioned file names).");
  });
  $("#cdnOn").addEventListener("change", renderCdn);
  renderCdn();

  /* ============================================================
     MONITORING (Prometheus metrics, Grafana charts, alerts, logs)
     ============================================================ */
  const MON_SCEN = {
    normal: { label: "A normal day", note: "Healthy traffic", rps: 120, p95: 180, err: 0.4,
      hint: "Steady traffic, fast responses, almost no errors. This is the baseline you compare everything against." },
    spike: { label: "Traffic spike", note: "A post went viral", rps: 640, p95: 420, err: 1.2,
      hint: "Requests jump 5×. Latency rises a little but stays under the alert line, and errors stay low. The system copes, so nobody is paged." },
    slowdb: { label: "Slow database", note: "A query lost its index", rps: 115, p95: 1500, err: 2.2,
      hint: "Traffic is normal, but p95 latency shoots past 800 ms and the latency alert fires. The logs point at a slow query: add the index back." },
    bad: { label: "Bad deploy", note: "A bug in checkout", rps: 120, p95: 230, err: 14,
      hint: "The error-rate alert fires within seconds, and the logs show the exact line that crashes. Roll back, then switch to \"A normal day\" to see the alert resolve." },
  };
  const METRICS = [
    { id: "rps", name: "Requests / s", unit: " req/s", max: 800, fmt: (v) => fmtNum(v) },
    { id: "p95", name: "p95 latency", unit: " ms", max: 2000, thr: 800, thrLabel: "alert · 800 ms", fmt: (v) => fmtNum(v) },
    { id: "err", name: "Error rate", unit: "%", max: 20, thr: 5, thrLabel: "alert · 5%", fmt: (v) => v.toFixed(1) },
  ];
  const RULES = [
    { id: "HighErrorRate", metric: "err", thr: 5, expr: "errors / requests > 5% for 3 s", how: "Pages the on-call engineer (PagerDuty)" },
    { id: "HighLatency", metric: "p95", thr: 800, expr: "p95 latency > 800 ms for 3 s", how: "Posts to Slack #alerts" },
  ];
  const N = 60;
  const M = { scen: "normal", data: { rps: [], p95: [], err: [] }, times: [], hover: {}, state: {} };
  const noisy = (id, tgt, prev) => {
    const spread = id === "rps" ? tgt * 0.07 : id === "p95" ? tgt * 0.09 : 0.2 + tgt * 0.1;
    return Math.max(0, prev + (tgt - prev) * 0.32 + (Math.random() - 0.5) * 2 * spread);
  };
  {
    const t0 = Date.now() - N * 1000;
    let v = { rps: 120, p95: 180, err: 0.4 };
    for (let i = 0; i < N; i++) {
      v = { rps: noisy("rps", 120, v.rps), p95: noisy("p95", 180, v.p95), err: noisy("err", 0.4, v.err) };
      METRICS.forEach((m) => M.data[m.id].push(v[m.id]));
      M.times.push(new Date(t0 + i * 1000).toLocaleTimeString([], { hour12: false }));
    }
  }
  RULES.forEach((r) => (M.state[r.id] = { over: 0, under: 0, firing: false }));
  $("#monScen").innerHTML = Object.entries(MON_SCEN).map(([k, o]) => optHTML(k, o, k === M.scen, "mon")).join("");
  $("#monRules").innerHTML = RULES.map((r) => `<li><b>${r.id}</b>: ${esc(r.expr)}<span>${esc(r.how)} · shortened from the usual 5 minutes for this demo</span></li>`).join("");
  $("#monHint").textContent = MON_SCEN[M.scen].hint;
  $("#monCharts").innerHTML = METRICS.map((m) => `
    <div class="chart" data-chart="${m.id}">
      <div class="chart__head"><span>${esc(m.name)}</span><b data-val></b></div>
      <div class="chart__plot" data-plot="${m.id}" aria-hidden="true">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none">
          <line class="grid" x1="0" x2="300" y1="0" y2="0" /><line class="grid" x1="0" x2="300" y1="50" y2="50" /><line class="grid" x1="0" x2="300" y1="100" y2="100" />
          <path class="area" data-area />
          ${m.thr ? `<line class="thr" x1="0" x2="300" y1="${100 - (m.thr / m.max) * 100}" y2="${100 - (m.thr / m.max) * 100}" />` : ""}
          <path class="line" data-line />
          <line class="xhair" data-xhair y1="0" y2="100" visibility="hidden" />
        </svg>
        ${m.thr ? `<span class="chart__thr" style="top:${100 - (m.thr / m.max) * 100}%">${esc(m.thrLabel)}</span>` : ""}
        <span class="chart__dot" data-dot hidden></span>
        <span class="chart__tip" data-tip hidden></span>
      </div>
      <div class="chart__axis"><span>60 s ago</span><span>0 – ${fmtNum(m.max)}${m.unit.trim() === "%" ? "%" : ""}</span><span>now</span></div>
    </div>`).join("");
  const yOf = (m, v) => 100 - (clamp(v, 0, m.max) / m.max) * 100;
  const renderHover = (m) => {
    const box = $(`[data-plot="${m.id}"]`);
    const i = M.hover[m.id];
    const show = i !== undefined;
    const xh = $("[data-xhair]", box), dot = $("[data-dot]", box), tip = $("[data-tip]", box);
    xh.setAttribute("visibility", show ? "visible" : "hidden");
    dot.hidden = tip.hidden = !show;
    if (!show) return;
    const x = (i / (N - 1)) * 300;
    xh.setAttribute("x1", x); xh.setAttribute("x2", x);
    const v = M.data[m.id][i];
    dot.style.left = (i / (N - 1)) * 100 + "%";
    dot.style.top = yOf(m, v) + "%";
    tip.style.left = clamp((i / (N - 1)) * 100, 18, 82) + "%";
    tip.textContent = `${M.times[i]} · ${m.fmt(v)}${m.unit}`;
  };
  const renderCharts = () => {
    METRICS.forEach((m) => {
      const card = $(`[data-chart="${m.id}"]`);
      const pts = M.data[m.id].map((v, i) => `${((i / (N - 1)) * 300).toFixed(1)},${yOf(m, v).toFixed(1)}`);
      $("[data-line]", card).setAttribute("d", "M" + pts.join("L"));
      $("[data-area]", card).setAttribute("d", `M0,100L${pts.join("L")}L300,100Z`);
      $("[data-val]", card).textContent = m.fmt(M.data[m.id][N - 1]) + m.unit;
      renderHover(m);
    });
    RULES.forEach((r) => $(`[data-chart="${r.metric}"]`).classList.toggle("is-firing", M.state[r.id].firing));
    if ($(".mon__table").open) renderMonTable();
  };
  const renderMonTable = () => {
    const rows = [];
    for (let i = N - 1; i >= N - 10; i--) rows.push(`<tr><td>${M.times[i]}</td>${METRICS.map((m) => `<td>${m.fmt(M.data[m.id][i])}</td>`).join("")}</tr>`);
    $("#monTable").innerHTML = `<table><thead><tr><th>Time</th>${METRICS.map((m) => `<th>${esc(m.name)}${m.id === "err" ? " (%)" : m.id === "p95" ? " (ms)" : ""}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
  };
  $(".mon__table").addEventListener("toggle", (e) => { if (e.target.open) renderMonTable(); });
  METRICS.forEach((m) => {
    const box = $(`[data-plot="${m.id}"]`);
    box.addEventListener("pointermove", (e) => {
      const r = box.getBoundingClientRect();
      M.hover[m.id] = clamp(Math.round(((e.clientX - r.left) / r.width) * (N - 1)), 0, N - 1);
      renderHover(m);
    });
    box.addEventListener("pointerleave", () => { delete M.hover[m.id]; renderHover(m); });
  });
  const LOGS = {
    normal: [["INFO", "GET /api/products 200 {f}ms"], ["INFO", "POST /api/cart 201 {f}ms"], ["INFO", "GET /api/profile 200 {f}ms"]],
    spike: [["INFO", "GET / 200 {f}ms"], ["INFO", "GET /api/products 200 {m}ms"], ["WARN", "CPU 78% on web-3, autoscaler adding pods"], ["INFO", "GET /blog/launch 200 {m}ms"]],
    slowdb: [["WARN", "Slow query 1.4 s: SELECT * FROM orders WHERE user_id = $1 (sequential scan)"], ["INFO", "GET /api/orders 200 {s}ms"], ["WARN", "DB connection pool 19/20 in use"]],
    bad: [["ERROR", "TypeError: Cannot read properties of undefined (reading 'price') at checkout.js:42"], ["ERROR", "POST /api/checkout 500 {f}ms"], ["INFO", "GET /api/products 200 {f}ms"]],
  };
  const monLog = () => {
    const list = LOGS[M.scen];
    const count = M.scen === "spike" ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const [lvl, msg] = list[Math.floor(Math.random() * list.length)];
      const text = msg.replace("{f}", rand(18, 70)).replace("{m}", rand(120, 380)).replace("{s}", rand(1300, 1900));
      logLine($("#monLogs"), lvl, text, lvl === "ERROR" ? ["bad", ""] : lvl === "WARN" ? ["warn", ""] : "", 40);
    }
  };
  const alertItem = (r, firing, v) => {
    const list = $("#monAlerts");
    if (list.firstElementChild && list.firstElementChild.classList.contains("muted")) list.innerHTML = "";
    const m = METRICS.find((x) => x.id === r.metric);
    const li = document.createElement("li");
    if (firing) li.className = "is-firing";
    li.innerHTML = `<div><b>${r.id}</b><span class="st ${firing ? "st--bad" : "st--ok"}">${firing ? "FIRING" : "RESOLVED"}</span></div><small>${clock()} · ${esc(m.name.toLowerCase())} ${m.fmt(v)}${m.unit}${firing ? ` · ${esc(r.how.toLowerCase())}` : ""}</small>`;
    list.prepend(li);
    while (list.children.length > 8) list.lastElementChild.remove();
  };
  const monTick = (visible) => {
    const tgt = MON_SCEN[M.scen];
    METRICS.forEach((m) => {
      const arr = M.data[m.id];
      arr.push(noisy(m.id, tgt[m.id], arr[arr.length - 1]));
      arr.shift();
    });
    M.times.push(clock());
    M.times.shift();
    RULES.forEach((r) => {
      const s = M.state[r.id];
      const v = M.data[r.metric][N - 1];
      if (v > r.thr) { s.over++; s.under = 0; } else { s.under++; s.over = 0; }
      if (!s.firing && s.over >= 3) {
        s.firing = true;
        alertItem(r, true, v);
        if (visible) toast(`🔔 ${r.id} is firing. ${r.how}.`);
      } else if (s.firing && s.under >= 3) {
        s.firing = false;
        alertItem(r, false, v);
      }
    });
    if (!visible) return; // keep the clock and data moving, draw only when someone is looking
    monLog();
    renderCharts();
  };
  $("#monScen").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mon]");
    if (!b) return;
    M.scen = b.dataset.mon;
    $$("#monScen .opt").forEach((o) => o.setAttribute("aria-checked", o === b));
    $("#monHint").textContent = MON_SCEN[M.scen].hint;
  });
  setInterval(() => monTick(onScreen(opsPanel("monitor"))), 1000);
  for (let i = 0; i < 4; i++) monLog();
  renderCharts();

  return { selectOps };
};
