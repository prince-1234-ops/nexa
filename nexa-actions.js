/* nexa-actions.js: reply, forward, edit, unsend and heart. Load AFTER messages.js */
(() => {
  const sb = nexaSupabase, me = String(currentUser.id);
  let extras = {}, hearts = {}, replyTo = null, bar, menu, timer;

  const el = (tag, text = "", css = "") => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.style.cssText = css;
    return e;
  };
  const byId = id => messages.find(m => String(m.id) === String(id));
  const short = m => !m ? "Message" : (m.text || "Photo / media").slice(0, 60);
  const redraw = () => selectedGroup
    ? renderGroupConversation(getCurrentGroupMessages())
    : renderCurrentConversation(true);

  /* ---------- add the menu to every message ---------- */
  function addControls(box, message) {
    const bubble = box?.querySelector(".nexa-message-bubble");
    if (!bubble || String(message.mediaType).startsWith("call_")) return;
    box.dataset.id = message.id;
    const dots = el("button", "⋮", "float:right;background:none;border:0;color:inherit;font-size:18px;cursor:pointer;padding:0 4px;");
    dots.type = "button";
    dots.setAttribute("aria-label", "Message options");
    dots.onclick = e => { e.stopPropagation(); openMenu(dots, message.id); };
    bubble.prepend(dots);
    clearTimeout(timer);
    timer = setTimeout(decorate, 100);
  }

  const drawOne = renderMessage;
  renderMessage = message => {
    drawOne(message);
    addControls(messagesContainer.lastElementChild, message);
  };
  const drawGroup = renderGroupConversation;
  renderGroupConversation = list => {
    drawGroup(list);
    messagesContainer.querySelectorAll(".nexa-message").forEach((box, i) => addControls(box, list[i]));
  };

  /* ---------- quoted replies, labels and hearts ---------- */
  async function decorate() {
    const boxes = [...messagesContainer.querySelectorAll(".nexa-message[data-id]")];
    if (!boxes.length) return;
    const ids = boxes.map(b => b.dataset.id);
    const [a, b] = await Promise.all([
      sb.from("messages").select("id, reply_to, edited, forwarded").in("id", ids),
      sb.from("nexa_reactions").select("message_id, user_id").in("message_id", ids)
    ]);
    if (a.error || b.error) return console.error("nexa-actions:", a.error || b.error);
    extras = Object.fromEntries(a.data.map(x => [x.id, x]));
    hearts = {};
    b.data.forEach(x => (hearts[x.message_id] ||= []).push(x.user_id));

    boxes.forEach(box => {
      const bubble = box.querySelector(".nexa-message-bubble");
      bubble.querySelectorAll(".nx-extra").forEach(n => n.remove());
      const add = (text, css, atEnd) => {
        const n = el("div", text, css);
        n.className = "nx-extra";
        atEnd ? bubble.append(n) : bubble.prepend(n);
      };
      const x = extras[box.dataset.id] || {};
      if (x.reply_to)
        add("↩ " + short(byId(x.reply_to)), "border-left:3px solid #d4af37;padding:4px 8px;opacity:.75;font-size:12px;");
      if (x.forwarded) add("➥ Forwarded", "font-size:11px;opacity:.7;");
      if (x.edited) add("edited", "font-size:11px;opacity:.7;", true);
      const n = hearts[box.dataset.id]?.length;
      if (n) add(n > 1 ? `❤️ ${n}` : "❤️", "font-size:14px;", true);
    });
  }

  /* ---------- the menu ---------- */
  function openMenu(button, id) {
    menu?.remove();
    const message = byId(id);
    if (!message) return;
    const mine = String(message.senderId) === me;
    const items = [["❤️ Like", heart], ["↩ Reply", startReply], ["➥ Forward", forward]];
    if (mine && message.text && message.mediaType !== "location") items.push(["✎ Edit", edit]);
    if (mine) items.push(["🗑 Unsend", unsend]);

    menu = el("div", "", "position:fixed;z-index:99990;background:#111;border:1px solid #d4af37;border-radius:12px;padding:6px;min-width:150px;");
    items.forEach(([label, action]) => {
      const b = el("button", label, "display:block;width:100%;text-align:left;background:none;border:0;color:#fff;padding:10px 12px;cursor:pointer;font-size:14px;");
      b.type = "button";
      b.onclick = () => { menu.remove(); action(message); };
      menu.append(b);
    });
    document.body.append(menu);
    const r = button.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.left - 120, innerWidth - 170)) + "px";
    menu.style.top = Math.max(8, Math.min(r.bottom, innerHeight - menu.offsetHeight - 8)) + "px";
  }
  document.addEventListener("click", e => { if (menu && !menu.contains(e.target)) menu.remove(); });

  async function heart(m) {
    const row = { message_id: String(m.id), user_id: me };
    const liked = hearts[m.id]?.includes(me);
    const { error } = liked
      ? await sb.from("nexa_reactions").delete().match(row)
      : await sb.from("nexa_reactions").insert(row);
    if (error) console.error("nexa-actions heart:", error);
    decorate();
  }

  async function edit(m) {
    const text = prompt("Edit your message:", m.text)?.trim();
    if (!text || text === m.text) return;
    const { data, error } = await sb.from("messages")
      .update({ text, edited: true }).eq("id", m.id).eq("sender_id", me).select("id");
    if (error || !data.length) return alert("Could not edit this message.");
    m.text = text;
    saveCachedMessages();
    redraw();
  }

  function removeLocal(id) {
    if (!byId(id)) return;
    messages = messages.filter(m => String(m.id) !== String(id));
    saveCachedMessages();
    redraw();
    displayConversations(getConversationSearchValue());
  }

  async function unsend(m) {
    if (!confirm("Unsend this message for everyone?")) return;
    const { data, error } = await sb.from("messages")
      .delete().eq("id", m.id).eq("sender_id", me).select("id");
    if (error || !data.length) return alert("Could not unsend this message.");
    removeLocal(m.id);
  }

  /* ---------- reply ---------- */
  function cancelReply() {
    replyTo = null;
    bar?.remove();
  }
  function startReply(m) {
    cancelReply();
    replyTo = m.id;
    bar = el("div", "↩ Replying to: " + short(m) + "  ✕", "padding:8px 14px;border-left:3px solid #d4af37;cursor:pointer;font-size:13px;");
    bar.onclick = cancelReply;
    messageForm.before(bar);
    messageInput.focus();
  }
  const save = sendMessageToServer;
  sendMessageToServer = async message => {
    const target = message.forwarded ? null : replyTo;
    const ok = await save(message);
    if (ok && target) {
      cancelReply();
      await sb.from("messages").update({ reply_to: String(target) }).eq("id", message.id);
    }
    return ok;
  };
  const closeChat = () => cancelReply();
  conversationsList.addEventListener("click", closeChat);
  backToConversations?.addEventListener("click", closeChat);
  chatCloseButton?.addEventListener("click", closeChat);

  /* ---------- forward ---------- */
  function forward(m) {
    const shade = el("div", "", "position:fixed;inset:0;z-index:99991;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;");
    const box = el("div", "", "background:#111;color:#fff;border:1px solid #d4af37;border-radius:16px;padding:16px;width:min(320px,90vw);max-height:70vh;overflow:auto;");
    box.append(el("h3", "Forward to", "margin:0 0 10px;"));
    const css = "display:block;width:100%;margin:6px 0;padding:10px;border-radius:10px;border:1px solid #444;background:#1c1c1c;color:#fff;cursor:pointer;";
    getFriendIds().map(findUserById).filter(Boolean).forEach(friend => {
      const b = el("button", friend.name || friend.username || "NEXA Member", css);
      b.onclick = async () => {
        b.disabled = true;
        const copy = {
          ...m, id: createMessageId(), groupId: null, senderId: me,
          receiverId: String(friend.id), conversationId: createConversationId(currentUser, friend),
          timestamp: new Date().toISOString(), read: false, forwarded: true
        };
        if (!(await sendMessageToServer(copy))) return alert("Could not forward.");
        await sb.from("messages").update({ forwarded: true }).eq("id", copy.id);
        addMessage(copy);
        shade.remove();
        redraw();
      };
      box.append(b);
    });
    const cancel = el("button", "Cancel", css);
    cancel.onclick = () => shade.remove();
    box.append(cancel);
    shade.append(box);
    document.body.append(shade);
  }

  /* ---------- live changes from the other person ---------- */
  sb.channel("nexa-actions-" + me)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, p => {
      const m = byId(p.new.id);
      if (!m) return;
      if (p.new.text != null && p.new.text !== m.text) {
        m.text = p.new.text;
        saveCachedMessages();
        redraw();
      } else decorate();
    })
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, p => removeLocal(p.old.id))
    .on("postgres_changes", { event: "*", schema: "public", table: "nexa_reactions" }, decorate)
    .subscribe();

  /* ---------- answer a call opened from the pop-up ---------- */
  async function answerFromPopup() {
    const q = new URLSearchParams(location.search);
    const callId = q.get("call"), from = q.get("from");
    if (!callId || !from) return;
    history.replaceState(null, "", location.pathname);

    // wait until messages.js has finished loading
    for (let i = 0; i < 100 && !(callRealtimeChannel && findUserById(from)); i++)
      await new Promise(done => setTimeout(done, 200));

    const { data, error } = await sb.from("call_signals").select("*")
      .eq("call_id", callId).eq("sender_id", from).eq("receiver_id", me)
      .order("created_at", { ascending: true });
    const offer = data?.find(s => s.signal_type === "offer");
    if (error || !offer || data.some(s => s.signal_type === "end"))
      return alert("That call has already ended.");

    const friend = findUserById(from);
    if (friend) await openChat(friend);
    activeCall = {
      callId, callerId: from, receiverId: me,
      callerName: offer.payload.callerName || "Someone",
      callType: offer.payload.callType || "voice",
      offer: offer.payload.offer
    };
    pendingIceCandidates = data
      .filter(s => s.signal_type === "ice-candidate")
      .map(s => new RTCIceCandidate(s.payload.candidate));
    acceptCallButton.click();
  }
  answerFromPopup();
})();
