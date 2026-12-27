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
  let me, unread = 0, flashTimer, ringTimer, audio, sw, notes = [], bell, panel;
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
    const total = n + notes.filter(x => !x.seen).length;
    link.href = drawIcon(total);
    if (navigator.setAppBadge) (total ? navigator.setAppBadge(total) : navigator.clearAppBadge()).catch(() => {});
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

  /* ---------- Nexa ringtone ---------- */
  let tuneTimer, tuneOut, ringing = false;
  const song = new Audio("ringtone.mp3");   // your downloaded sound
  song.loop = true;
  song.preload = "auto";

  function playPhrase() {
    // [note in Hz, start in seconds]: a soft rising and falling chime
    [[659, 0], [831, .14], [988, .28], [1319, .42], [988, .70], [1109, .84], [1319, .98]]
      .forEach(([freq, at]) => {
        const start = audio.currentTime + at;
        // main tone plus a quiet octave gives a bell-like sound
        [[freq, .22], [freq * 2, .05]].forEach(([f, volume]) => {
          const osc = audio.createOscillator(), gain = audio.createGain();
          osc.type = "sine";
          osc.frequency.value = f;
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(volume, start + .012);
          gain.gain.exponentialRampToValueAtTime(.001, start + .6);
          osc.connect(gain).connect(tuneOut);
          osc.start(start);
          osc.stop(start + .65);
        });
      });
  }

  function startTune() {
    if (ringing) return;                 // never play twice
    ringing = true;
    song.currentTime = 0;
    song.play().catch(() => {
      // ringtone.mp3 missing or blocked: use the built-in chime
      if (!ringing || tuneTimer) return;
      audio = audio || new AudioContext();
      audio.resume().catch(() => {});
      tuneOut = audio.createGain();
      tuneOut.connect(audio.destination);
      playPhrase();
      tuneTimer = setInterval(playPhrase, 2400);
    });
  }

  function stopTune() {
    ringing = false;
    song.pause();
    clearInterval(tuneTimer);
    tuneTimer = null;
    tuneOut?.disconnect();
    tuneOut = null;
  }

  /* ---------- sound while YOU are calling ---------- */
  const callingSong = new Audio("calling.mp3");
  callingSong.loop = true;
  let callingTimeout;

  function stopCalling() {
    clearTimeout(callingTimeout);
    callingSong.pause();
    callingSong.currentTime = 0;
  }

  // start when messages.js sends the call, stop when the call ends
  if (typeof sendCallSignal === "function") {
    const sendSignal = sendCallSignal;
    sendCallSignal = (receiverId, type, payload, callId) => {
      if (type === "offer") {
        callingSong.play().catch(e => console.warn("nexa-notify calling.mp3:", e));
        callingTimeout = setTimeout(stopCalling, 45000);
      }
      return sendSignal(receiverId, type, payload, callId);
    };
    const finishCall = endCall;
    endCall = notify => { stopCalling(); return finishCall(notify); };
  }

  // the Messages page uses the same ringtone
  if (typeof startNexaIncomingRingtone === "function") {
    startNexaIncomingRingtone = startTune;
    stopNexaIncomingRingtone = stopTune;
  }

  // Type nexaTestRing() in the Console to hear it for 6 seconds
  window.nexaTestRing = () => { startTune(); setTimeout(stopTune, 6000); };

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
    if (fromSignals.has(id)) return;
    await sb.from(CFG.callTable).update({ status, seen: true }).eq("id", id);
  }

  async function answerCall(id, from) {
    await setStatus(id, "answered");
    // Already on Messages: keep the page so your own call screen stays open
    if (fromSignals.has(id) && onMessagesPage()) {
      endRing();
      return document.getElementById("acceptCallButton")?.click();
    }
    location.href = `${CFG.messagesPage}?call=${id}&from=${from}`;
  }

  async function declineCall(id, from) {
    // tell the caller, the same way messages.js does
    if (fromSignals.has(id)) {
      if (onMessagesPage()) document.getElementById("declineCallButton")?.click();
      else await sb.from("call_signals").insert({
        call_id: id, sender_id: me, receiver_id: from, signal_type: "decline", payload: {}
      });
    }
    dismissed.add(id);
    await setStatus(id, "declined");
    endRing();
  }

  // Buttons pressed on the pop-up while you were on another site
  navigator.serviceWorker?.addEventListener("message", e => {
    const { action, callId: id, from } = e.data;
    if (action === "answer") answerCall(id, from);
    else if (action === "decline") declineCall(id, from);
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
    t.onclick = () => (text.startsWith("💬") ? (location.href = CFG.messagesPage) : t.remove());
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
  const fromSignals = new Set(), dismissed = new Set();

  function endRing() {
    clearInterval(ringTimer);
    stopTune();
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
    decline.onclick = () => declineCall(row.id, row.caller_id);
    callBox.append(answer, decline);
    document.body.appendChild(callBox);

    startTune();
    let count = 0;
    ringTimer = setInterval(() => {
      // answered or declined with the buttons on the Messages page
      const pageBox = document.getElementById("incomingCall");
      if (fromSignals.has(row.id) && pageBox?.style.display === "none") return endRing();
      if (++count < 15) return;
      endRing();                       // about 30 seconds: missed
      toast(`Missed call from ${name}`);
      flash("Missed call!");
    }, 2000);
    flash(`📞 ${name} is calling`);
    popup("Nexa is calling you", `${name} is calling you on Nexa. Answer?`, {
      tag: "nexa-call",
      requireInteraction: true,
      actions: [{ action: "answer", title: "Answer" }, { action: "decline", title: "Decline" }],
      data: { callId: row.id, from: row.caller_id }
    });
  }

  // Your existing call system (call_signals table)
  function onSignal(row) {
    const type = String(row.signal_type || "").toLowerCase();
    console.log("nexa-notify call signal:", type);
    const id = String(row.call_id || row.id);
    if (/^(answer|decline|end)$/.test(type)) stopCalling();
    if (/end|hang|cancel|reject|decline|busy/.test(type)) {
      if (id === callId) endRing();
      return;
    }
    if (type.includes("peer") || !/offer|ring|invite|request|^call([-_]?start)?$/.test(type)) return;
    if (id === callId || dismissed.has(id)) return;
    fromSignals.add(id);
    onCall({ id, caller_id: row.sender_id, status: "ringing" });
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

  /* ---------- likes and follows ---------- */
  const WORDS = {
    like: "liked your post",
    follow_request: "wants to follow you",
    follow_accepted: "accepted your follow request"
  };

  // Use this in your follow button: await nexaFollow(personId)
  window.nexaFollow = async id => {
    const { error } = await sb.rpc("nexa_request_follow", { target: id });
    toast(error ? "Could not send request" : "Follow request sent");
    if (error) console.error("nexaFollow:", error);
  };

  async function loadNotes() {
    const { data, error } = await sb.from("nexa_notifications").select("*")
      .eq("user_id", me).order("created_at", { ascending: false }).limit(30);
    if (error) return console.error("nexa-notify list:", error);
    notes = await Promise.all(data.map(async x => ({ ...x, name: await nameOf(x.actor_id) })));
    drawBell();
  }

  function drawBell() {
    if (!bell) {
      bell = el("button", "", BOX + "bottom:150px;cursor:pointer;");
      bell.onclick = togglePanel;
      document.body.appendChild(bell);
    }
    const count = notes.filter(x => !x.seen).length;
    bell.textContent = count ? `🔔 ${count}` : "🔔";
    setBadge(unread);
    if (panel) drawPanel();
  }

  async function togglePanel() {
    if (panel) { panel.remove(); panel = null; return; }
    panel = el("div", "", BOX + "bottom:210px;max-height:50vh;overflow-y:auto;width:260px;");
    document.body.appendChild(panel);
    drawPanel();
    const ids = notes.filter(x => !x.seen && x.type !== "follow_request").map(x => x.id);
    if (!ids.length) return;
    await sb.from("nexa_notifications").update({ seen: true }).in("id", ids);
    await loadNotes();
  }

  function drawPanel() {
    panel.replaceChildren();
    if (!notes.length) panel.appendChild(el("div", "No notifications yet", ""));
    notes.forEach(x => {
      const row = el("div", `${x.name} ${WORDS[x.type] || ""}`,
        "padding:8px 0;border-bottom:1px solid #333;");
      if (x.type === "follow_request") {
        row.appendChild(document.createElement("br"));
        [["Confirm", true, "#1faa59"], ["Delete", false, "#555"]].forEach(([label, accept, colour]) => {
          const b = el("button", label, BTN + `background:${colour};color:#fff;`);
          b.onclick = async () => {
            b.disabled = true;
            const { error } = await sb.rpc("nexa_answer_follow", { request: x.id, accept });
            if (error) { console.error(error); toast("Something went wrong"); }
            await loadNotes();
          };
          row.appendChild(b);
        });
      }
      panel.appendChild(row);
    });
  }

  async function onNote(row) {
    await loadNotes();
    const text = `${await nameOf(row.actor_id)} ${WORDS[row.type] || ""}`;
    beep(988);
    toast(`🔔 ${text}`);
    if (document.hidden || !document.hasFocus()) popup("Nexa", text);
  }

  // Type nexaTestCall() in the Console, then switch tabs within 5 seconds
  window.nexaTestCall = () => {
    if (Notification.permission !== "granted")
      return console.log("Notifications are not allowed. Permission:", Notification.permission);
    console.log("Switch to another tab now...");
    setTimeout(() => popup("Nexa is calling you", "Test: a friend is calling you on Nexa", {
      tag: "nexa-call",
      requireInteraction: true,
      actions: [{ action: "test-yes", title: "Answer" }, { action: "test-no", title: "Decline" }]
    }), 5000);
  };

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
    loadNotes();

    sb.channel("nexa-notify-signals")
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "call_signals", filter: `receiver_id=eq.${me}` },
        p => onSignal(p.new))
      .subscribe(s => console.log("Call signal alerts:", s));

    sb.channel("nexa-notify-notes")
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "nexa_notifications", filter: `user_id=eq.${me}` },
        p => onNote(p.new))
      .subscribe(s => console.log("Like/follow alerts:", s));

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
