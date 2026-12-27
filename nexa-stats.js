/* nexa-stats.js: tap Followers, Following or Likes on the profile to see the people */
(() => {
  const sb = typeof nexaSupabase !== "undefined" ? nexaSupabase : null;
  if (!sb) return console.error("nexa-stats: load supabase.js first.");

  // Whose profile is open: ?id=... in the address, otherwise your own
  async function profileId() {
    const q = new URLSearchParams(location.search);
    const fromUrl = q.get("id") || q.get("user") || q.get("userId");
    if (fromUrl) return fromUrl;
    const { data } = await sb.auth.getSession();
    return data.session?.user.id;
  }

  async function peopleIds(kind, id) {
    if (kind === "likes") {
      const posts = await sb.from("posts").select("id").eq("author_id", id);
      if (posts.error) throw posts.error;
      if (!posts.data.length) return [];
      const { data, error } = await sb.from("likes").select("user_id")
        .in("post_id", posts.data.map(p => p.id));
      if (error) throw error;
      return data.map(x => x.user_id);
    }
    const mine = kind === "followers" ? "friend_id" : "user_id";
    const other = kind === "followers" ? "user_id" : "friend_id";
    const { data, error } = await sb.from("nexa_friends").select(other).eq(mine, id);
    if (error) throw error;
    return data.map(x => x[other]);
  }

  function el(tag, text, css) {
    const e = document.createElement(tag);
    e.textContent = text;
    e.style.cssText = css;
    return e;
  }

  async function openList(kind) {
    document.getElementById("nexaStatsBox")?.remove();
    const shade = el("div", "",
      "position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;");
    shade.id = "nexaStatsBox";
    const box = el("div", "",
      "background:#0d1526;color:#fff;border:1px solid #4aa8ff;border-radius:16px;padding:18px;width:min(360px,90vw);max-height:70vh;overflow-y:auto;font-family:sans-serif;");
    const close = el("button", "✕",
      "float:right;background:none;border:0;color:#fff;font-size:20px;cursor:pointer;");
    close.onclick = () => shade.remove();
    shade.onclick = e => { if (e.target === shade) shade.remove(); };
    const status = el("p", "Loading...", "");
    box.append(close, el("h3", kind[0].toUpperCase() + kind.slice(1), "margin:0 0 12px;"), status);
    shade.appendChild(box);
    document.body.appendChild(shade);

    try {
      const ids = [...new Set(await peopleIds(kind, await profileId()))];
      if (!ids.length) return (status.textContent = "Nobody yet");
      const { data, error } = await sb.from("profiles").select("*").in("id", ids);
      if (error) throw error;
      status.textContent = `${data.length} ${data.length === 1 ? "person" : "people"}`;
      data.forEach(p => {
        const row = el("a", "",
          "display:flex;align-items:center;gap:12px;padding:8px 0;color:#fff;text-decoration:none;");
        row.href = `profile.html?id=${p.id}`;
        const img = el("img", "", "width:44px;height:44px;border-radius:50%;object-fit:cover;background:#234;");
        img.alt = "";
        if (p.profile_picture) img.src = p.profile_picture;
        row.append(img, el("span", p.full_name || p.name || p.username || "Nexa user", ""));
        box.appendChild(row);
      });
    } catch (e) {
      console.error("nexa-stats:", e);
      status.textContent = "Could not load the list";
    }
  }

  // Finds the tapped stat by its word, e.g. "200 Followers"
  document.addEventListener("click", e => {
    if (e.target.closest("#nexaStatsBox")) return;
    let node = e.target;
    for (let i = 0; node && node !== document.body && i < 3; i++, node = node.parentElement) {
      const match = node.textContent.trim()
        .match(/^(?:[\d.,]+[KM]?\s*)?(followers|following|likes)(?:\s*[\d.,]+[KM]?)?$/i);
      if (match) {
        e.preventDefault();
        e.stopPropagation();
        return openList(match[1].toLowerCase());
      }
    }
  }, true);
})();
