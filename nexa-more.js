/* Keeps Nexa AI talking while you move between pages */
(function () {
  // Are we a page shown inside the page that holds the call?
  let host = window;
  try {
    if (window.parent !== window && window.parent.nexaKeepAlive) host = window.parent;
  } catch (_) {}
  window.nexaVoiceHost = host;

  if (host !== window) {
    // Tapping the logo here controls the same call
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#nexaAILogo") || !host.NexaVoice) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      host.NexaVoice.start();
    }, true);
    return;
  }

  window.nexaKeepAlive = true;
  let frame = null;

  function open(url) {
    document.querySelectorAll("video, audio").forEach((m) => m.pause());
    frame = document.createElement("iframe");
    frame.allow = "autoplay; fullscreen; clipboard-write; web-share";
    frame.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99990;background:#000";
    for (const el of document.body.children) {
      if (el.id !== "nexaVoiceOverlay") el.style.setProperty("display", "none", "important");
    }
    frame.addEventListener("load", () => {
      const now = frame.contentWindow.location;
      // Logged out: end the call and go to the login page
      if (/\/(index\.html)?$/.test(now.pathname)) return location.replace(now.href);
      history.replaceState(null, "", now.href);
      document.title = frame.contentDocument.title;
    });
    frame.src = url;
    document.body.appendChild(frame);

    // When you end the call, go back to a normal page
    setInterval(() => {
      if (!window.NexaVoice || !window.NexaVoice.active) {
        location.replace(frame.contentWindow.location.href);
      }
    }, 1500);
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link || frame || !window.NexaVoice || !window.NexaVoice.active) return;
    if (location.protocol === "file:" || link.target || link.closest("#nexaAILogo")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !url.pathname.endsWith(".html")) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open(url.href);
  }, true);
})();

/* Adds a "More" button to the NEXA phone menu */
(function () {
  const nav = document.querySelector(".mobile-nav");
  if (!nav) return;

  const style = document.createElement("style");
  style.textContent = `
    .nexa-more-btn{background:none;border:0;color:#fff;font:inherit;cursor:pointer;
      flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center}
    .nexa-more-sheet{position:fixed;left:12px;right:12px;
      bottom:calc(85px + env(safe-area-inset-bottom,0px));z-index:99999;
      display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:14px;
      background:rgba(10,18,32,.45);border:1px solid rgba(255,255,255,.22);
      border-radius:24px;max-height:65vh;overflow:auto;
      -webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);
      box-shadow:0 0 30px rgba(90,200,255,.25),inset 0 1px 0 rgba(255,255,255,.18)}
    .nexa-more-sheet[hidden]{display:none}
    .nexa-more-sheet a,.nexa-more-sheet button{display:flex;flex-direction:column;
      align-items:center;gap:8px;padding:14px 4px;cursor:pointer;
      background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);
      border-radius:16px;color:#fff;font:500 12px/1 system-ui,sans-serif;
      letter-spacing:.5px;text-decoration:none}
    .nexa-more-sheet a:active,.nexa-more-sheet button:active{background:rgba(120,210,255,.22)}
    .nexa-more-sheet .nexa-ai{grid-column:1/-1;flex-direction:row;justify-content:center;
      border-color:rgba(130,215,255,.6);box-shadow:0 0 16px rgba(90,200,255,.35)}
    .nexa-more-sheet svg,.nexa-more-btn svg{width:24px;height:24px;fill:none;
      stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  `;
  document.head.appendChild(style);

  const sheet = document.createElement("div");
  sheet.className = "nexa-more-sheet";
  sheet.hidden = true;
  sheet.innerHTML = `
    <button type="button" class="nexa-ai"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Talk to Nexa AI</button>
    <a href="donate.html" class="nexa-ai"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2.2 0 3 6 1.600 6 4.600 0 1.400-1.300 2.200-3 2.200-1.400 0-2.600-.6-3-1.700M12 6v1.500M12 16.500V18"/></svg>Donate</a>
    <a href="reels.html"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M10 9l5 3-5 3z"/></svg>Reels</a>
    <a href="games.html"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 14h.01"/></svg>Games</a>
    <a href="settings.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>Settings</a>
    <a href="about.html"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>About</a>
    <a href="contact.html"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>Contact</a>
    <button type="button" class="nexa-out"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/></svg>Logout</button>
  `;
  document.body.appendChild(sheet);

  const more = document.createElement("button");
  more.type = "button";
  more.className = "mobile-nav-item nexa-more-btn";
  more.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" style="stroke-width:3"/></svg><small>More</small>`;
  nav.appendChild(more);
  nav.style.gridTemplateColumns = "repeat(5, 1fr)";

  more.addEventListener("click", (e) => {
    e.stopPropagation();
    sheet.hidden = !sheet.hidden;
  });

  document.addEventListener("click", (e) => {
    if (!sheet.contains(e.target)) sheet.hidden = true;
  });

  // Starts or ends the AI voice
  sheet.querySelector("button.nexa-ai").addEventListener("click", (e) => {
    e.stopPropagation();
    sheet.hidden = true;
    const voice = window.nexaVoiceHost.NexaVoice;
    if (voice) voice.start();
    else alert("Nexa AI is not set up on this page yet.");
  });

  sheet.querySelector(".nexa-out").addEventListener("click", async () => {
    const button = document.getElementById("logoutButton");
    if (button) return button.click();
    if (typeof nexaSupabase !== "undefined") await nexaSupabase.auth.signOut();
    localStorage.removeItem("nexaCurrentUser");
    location.href = "index.html";
  });
})();

/* Gives Nexa AI the information on your About page */
(function () {
  let about = "";

  fetch("about.html", { cache: "no-cache" })
    .then((res) => (res.ok ? res.text() : ""))
    .then((html) => {
      const page = new DOMParser().parseFromString(html, "text/html");
      page.querySelectorAll("script, style, nav, aside").forEach((el) => el.remove());
      about = page.body.textContent.replace(/\s+/g, " ").trim().slice(0, 6000);
    })
    .catch(() => {});

  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    // Add the About text to the voice file's first greeting message
    if (about && typeof data === "string" && data.includes("tapped the NEXA logo")) {
      const message = JSON.parse(data);
      if (message.realtimeInput?.text) {
        message.realtimeInput.text +=
          " Here is the NEXA About page. Use it to answer questions about NEXA, " +
          "such as who created it. If the answer is not there, say you do not know. " +
          "Do not read it out now. ABOUT PAGE: " + about;
        data = JSON.stringify(message);
      }
    }
    return send.call(this, data);
  };
})();
