/* nexa-notify.js: message and call alerts for every Nexa page */
(() => {
  // CHECK THESE: they must match your Supabase table and column names
  const CFG = {
    msgTable: "messages",
    sender: "sender_id",
    receiver: "receiver_id",
    text: "text",
    callTable: "nexa_calls",
    messagesPage: "messages.html"
  };

  // Finds the Supabase client made in your supabase.js
  const sb =
    (typeof nexaSupabase !== "undefined" && nexaSupabase) ||
    (typeof supabaseClient !== "undefined" && supabaseClient) ||
    (typeof db !== "undefined" && db && db.auth && db) ||
    (typeof supabase !== "undefined" && supabase.auth && supabase);
  if (!sb) return console.error("nexa-notify: Supabase client not found. Load supabase.js first.");

  const baseTitle = document.title;
  let me, unread = 0, flashTimer, ringTimer, audio, sw;
  try { unread = Number(localStorage.getItem("nexaUnread")) || 0; } catch (e) {}

  /* ---------- red number on the Nexa icon ---------- */
  const oldIcon = document.querySelector('link[rel~="icon"]');
  const logo = new Image();
  const logoSrc = oldIcon?.href;
  let link;

  function drawIcon(n) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (logo.complete && logo.naturalWidth) g.drawImage(logo, 0, 0, 64, 64);
    else {
      g.fillStyle = "#111"; g.fillRect(0, 0, 64, 64);
      g.fillStyle = "#d4af37"; g.font = "bold 44px sans-serif"; g.fillText("N", 32, 35);
    }
    if (n > 0) {
      g.fillStyle = "#e11"; g.beginPath(); g.arc(44, 20, 20, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 28px sans-serif";
      g.fillText(n > 9 ? "9+" : n, 44, 22);
    }
    try { return c.toDataURL(); } catch (e) { return logoSrc; }
  }

  function setBadge(n) {
    unread = n;
    try { localStorage.setItem("nexaUnread", n); } catch (e) {}
    if (!link) {
      document.querySelectorAll('link[rel~="icon"]').forEach(i => i.remove());
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = drawIcon(n);
    if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }
  logo.onload = () => setBadge(unread);
  if (logoSrc) logo.src = logoSrc;

  /* ---------- sound ---------- */
  // Browsers only allow sound after the user has clicked the page once
  document.addEventListener("click", () => {
    audio = audio || new AudioContext();
    audio.resume();
  });

  function beep(freq = 880, seconds = 0.25, delay = 0) {
    if (!audio) return;
    const osc = audio.createOscillator(), gain = audio.createGain();
    const start = audio.currentTime + delay;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + seconds);
  }

  /* ---------- tab title and pop-ups ---------- */
  function flash(label) {
    clearInterval(flashTimer);
    let on = false;
    flashTimer = setInterval(() => {
      on = !on;
      document.title = on ? label : baseTitle;
    }, 1000);
  }

  function stopFlash() {
    clearInterval(flashTimer);
    document.title = baseTitle;
  }
  const onMessagesPage = () => location.pathname.endsWith(CFG.messagesPage);
  window.addEventListener("focus", () => {
    stopFlash();
    if (onMessagesPage()) setBadge(0);
  });

  async function popup(title, body, extra = {}) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const options = { body, tag: title, renotify: true, icon: drawIcon(0), ...extra };
    try {
      if (sw) return await sw.showNotification(title, options);
      delete options.actions;
      delete options.requireInteraction;
      const n = new Notification(title, options);
      n.onclick = () => { window.focus(); n.close(); };
    } catch (e) { console.warn("nexa-notify popup:", e); }
  }

  async function closeCallPopup() {
    const list = await sw?.getNotifications({ tag: "nexa-call" });
    list?.forEach(n => n.close());
  }

  async function setStatus(id, status) {
    await sb.from(CFG.callTable).update({ status, seen: true }).eq("id", id);
  }

  async function answerCall(id, from) {
    await setStatus(id, "answered");
    location.href = `${CFG.messagesPage}?call=${id}&from=${from}`;
  }

  async function declineCall(id) {
    await setStatus(id, "declined");
    endRing();
  }

  // Buttons pressed on the pop-up while you were on another site
  navigator.serviceWorker?.addEventListener("message", e => {
    const { action, callId: id, from } = e.data;
    if (action === "answer") answerCall(id, from);
    else if (action === "decline") declineCall(id);
  });
  navigator.serviceWorker?.startMessages();

  function el(tag, text, css) {
    const e = document.createElement(tag);
    e.textContent = text;
    e.style.cssText = css;
    return e;
  }

  const BOX = "position:fixed;right:16px;z-index:99999;background:#111;color:#fff;" +
    "border:2px solid #d4af37;border-radius:14px;padding:14px;font:15px sans-serif;max-width:280px;";
  const BTN = "margin:8px 8px 0 0;padding:8px 14px;border:0;border-radius:8px;cursor:pointer;";

  function toast(text) {
    const t = el("div", text, BOX + "top:16px;cursor:pointer;");
    t.onclick = () => (location.href = CFG.messagesPage);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 6000);
  }

  function askPermission() {
    if (!("Notification" in window) || Notification.permission !== "default") return;
    const b = el("button", "🔔 Turn on Nexa alerts",
      BOX + "bottom:90px;cursor:pointer;");
    b.onclick = async () => { await Notification.requestPermission(); b.remove(); };
    document.body.appendChild(b);
  }

  async function nameOf(id) {
    const { data } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
    return data?.full_name || data?.username || data?.name || "A friend";
  }

  /* ---------- messages ---------- */
  async function onMessage(row) {
    const name = await nameOf(row[CFG.sender]);
    const body = row[CFG.text] || "Sent you something";
    setBadge(unread + 1);
    beep(880); beep(1175, 0.25, 0.2);
    toast(`💬 ${name}: ${body}`);
    if (document.hidden || !document.hasFocus()) {
      flash(`(${unread}) New message!`);
      popup(`${name} on Nexa`, body);
    }
  }

  /* ---------- calls ---------- */
  let callBox, callId;

  function endRing() {
    clearInterval(ringTimer);
    callBox?.remove();
    callBox = callId = null;
    closeCallPopup();
    stopFlash();
  }

  async function onCall(row) {
    if (row.status !== "ringing") return;
    const name = await nameOf(row.caller_id);
    endRing();
    callId = row.id;

    callBox = el("div", `📞 ${name} is calling you`, BOX + "top:16px;");
    callBox.appendChild(document.createElement("br"));
    const answer = el("button", "Answer", BTN + "background:#1faa59;color:#fff;");
    const decline = el("button", "Decline", BTN + "background:#d33;color:#fff;");
    answer.onclick = () => answerCall(row.id, row.caller_id);
    decline.onclick = () => declineCall(row.id);
    callBox.append(answer, decline);
    document.body.appendChild(callBox);

    const ring = () => { beep(700, 0.4); beep(900, 0.4, 0.5); };
    ring();
    let count = 0;
    ringTimer = setInterval(() => {
      if (++count < 15) return ring();
      endRing();                       // about 30 seconds: missed
      toast(`Missed call from ${name}`);
      flash("Missed call!");
    }, 2000);
    flash(`📞 ${name} is calling`);
    popup(`${name} is calling you`, "Answer or decline", {
      tag: "nexa-call",
      requireInteraction: true,
      actions: [{ action: "answer", title: "Answer" }, { action: "decline", title: "Decline" }],
      data: { callId: row.id, from: row.caller_id }
    });
  }

  // Call this from your call button: nexaCall(friendId)
  window.nexaCall = friendId =>
    sb.from(CFG.callTable).insert({ caller_id: me, receiver_id: friendId });

  async function showMissed() {
    const { data } = await sb.from(CFG.callTable).select("id")
      .eq("receiver_id", me).eq("seen", false);
    if (!data?.length) return;
    toast(`📵 You missed ${data.length} call(s)`);
    await sb.from(CFG.callTable).update({ seen: true }).in("id", data.map(c => c.id));
  }

  /* ---------- start ---------- */
  async function start() {
    const { data } = await sb.auth.getSession();
    me = data.session?.user.id;
    if (!me) return;
    if ("serviceWorker" in navigator) {
      try {
        await navigator.serviceWorker.register("nexa-sw.js");
        sw = await navigator.serviceWorker.ready;
      } catch (e) { console.warn("nexa-notify worker:", e); }
    }
    setBadge(onMessagesPage() ? 0 : unread);
    askPermission();
    showMissed();

    sb.channel("nexa-notify-messages")
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: CFG.msgTable, filter: `${CFG.receiver}=eq.${me}` },
        p => onMessage(p.new))
      .subscribe(s => console.log("Message alerts:", s));

    sb.channel("nexa-notify-calls")
      .on("postgres_changes",
        { event: "*", schema: "public", table: CFG.callTable, filter: `receiver_id=eq.${me}` },
        p => {
          if (p.eventType === "INSERT") onCall(p.new);
          else if (p.new.id === callId && p.new.status !== "ringing") endRing();
        })
      .subscribe(s => console.log("Call alerts:", s));
  }
  start();
})();
