/* Adds a "More" button to the NEXA phone menu */
(function () {
  const nav = document.querySelector(".mobile-nav");
  if (!nav) return;

  const style = document.createElement("style");
  style.textContent = `
    .nexa-more-btn{background:none;border:0;color:inherit;font:inherit;cursor:pointer;
      flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center}
    .nexa-more-sheet{position:fixed;left:10px;right:10px;
      bottom:calc(85px + env(safe-area-inset-bottom,0px));z-index:99999;
      display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px;
      background:#0b0b0d;border:1px solid #c9a227;border-radius:18px;
      max-height:65vh;overflow:auto}
    .nexa-more-sheet[hidden]{display:none}
    .nexa-more-sheet a,.nexa-more-sheet button{display:flex;flex-direction:column;
      align-items:center;gap:4px;padding:12px 4px;border:0;border-radius:12px;
      background:#17171b;color:#f3e5b0;font:13px sans-serif;text-decoration:none}
    .nexa-more-sheet span{font-size:22px}
    .nexa-more-sheet .nexa-ai{grid-column:1/-1;background:#c9a227;color:#000}
  `;
  document.head.appendChild(style);

  const sheet = document.createElement("div");
  sheet.className = "nexa-more-sheet";
  sheet.hidden = true;
  sheet.innerHTML = `
    <button type="button" class="nexa-ai"><span>🎙️</span>Talk to Nexa AI</button>
    <a href="reels.html"><span>📽️</span>Reels</a>
    <a href="games.html"><span>🎮</span>Games</a>
    <a href="settings.html"><span>⚙️</span>Settings</a>
    <a href="about.html"><span>ⓘ</span>About</a>
    <a href="contact.html"><span>☏</span>Contact</a>
    <button type="button" class="nexa-out"><span>↪</span>Logout</button>
  `;
  document.body.appendChild(sheet);

  const more = document.createElement("button");
  more.type = "button";
  more.className = "mobile-nav-item nexa-more-btn";
  more.innerHTML = "<span>⋯</span><small>More</small>";
  nav.appendChild(more);
  nav.style.gridTemplateColumns = "repeat(5, 1fr)";

  more.addEventListener("click", (e) => {
    e.stopPropagation();
    sheet.hidden = !sheet.hidden;
  });

  document.addEventListener("click", (e) => {
    if (!sheet.contains(e.target)) sheet.hidden = true;
  });

  // Same as tapping the NEXA logo, which starts the AI voice
  sheet.querySelector(".nexa-ai").addEventListener("click", (e) => {
    e.stopPropagation();
    sheet.hidden = true;
    const logo = document.querySelector(".sidebar .logo");
    if (logo) logo.click();
  });

  sheet.querySelector(".nexa-out").addEventListener("click", async () => {
    const button = document.getElementById("logoutButton");
    if (button) return button.click();
    if (typeof nexaSupabase !== "undefined") await nexaSupabase.auth.signOut();
    localStorage.removeItem("nexaCurrentUser");
    location.href = "index.html";
  });
})();
