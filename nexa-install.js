/* nexa-install.js: lets people install Nexa as an app */
(() => {
  const addLink = (rel, href) => {
    const l = document.createElement("link");
    l.rel = rel;
    l.href = href;
    document.head.appendChild(l);
  };
  addLink("manifest", "manifest.json");
  addLink("apple-touch-icon", "nexa-icon-192.png");
  navigator.serviceWorker?.register("nexa-sw.js").catch(e => console.warn("nexa-install:", e));

  let button;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    button?.remove();
    button = document.createElement("button");
    button.type = "button";
    button.textContent = "⬇ Download NEXA app";
    button.style.cssText = "position:fixed;left:16px;bottom:90px;z-index:99999;padding:12px 18px;" +
      "border:2px solid #d4af37;border-radius:30px;background:#111;color:#fff;cursor:pointer;";
    button.onclick = async () => {
      button.remove();
      event.prompt();
      await event.userChoice;
    };
    document.body.appendChild(button);
  });
  window.addEventListener("appinstalled", () => button?.remove());
})();
