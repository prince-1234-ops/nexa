/* nexa-viewer.js: tap a chat photo or video to see it large, with the page blurred behind */
(() => {
  let shade;

  function close() {
    shade?.remove();
    shade = null;
  }

  function open(media) {
    close();
    shade = document.createElement("div");
    shade.style.cssText = "position:fixed;inset:0;z-index:99997;background:rgba(0,0,0,.88);" +
      "backdrop-filter:blur(10px);overflow:auto;display:flex;";

    const isVideo = media.tagName === "VIDEO";
    const view = document.createElement(isVideo ? "video" : "img");
    view.src = media.currentSrc || media.src;
    const FIT = "margin:auto;max-width:94vw;max-height:88vh;border-radius:12px;";
    view.style.cssText = FIT;

    if (isVideo) {
      media.pause();
      view.controls = view.autoplay = view.playsInline = true;
    } else {
      // tap the photo to zoom in, tap again to zoom out
      let zoomed = false;
      view.style.cursor = "zoom-in";
      view.onclick = () => {
        zoomed = !zoomed;
        view.style.cssText = zoomed
          ? "margin:auto;width:220vw;max-width:none;cursor:zoom-out;"
          : FIT + "cursor:zoom-in;";
      };
    }

    const x = document.createElement("button");
    x.textContent = "✕";
    x.setAttribute("aria-label", "Close");
    x.style.cssText = "position:fixed;top:14px;right:16px;width:44px;height:44px;border:0;" +
      "border-radius:50%;background:#222;color:#fff;font-size:20px;cursor:pointer;";
    x.onclick = close;
    shade.onclick = e => { if (e.target === shade) close(); };
    shade.append(view, x);
    document.body.appendChild(shade);
  }

  document.addEventListener("click", e => {
    if (shade?.contains(e.target) || e.target.closest(".nx-viewer")) return;   // stories handle their own taps
    const media = e.target.closest("img, video");
    // skip small pictures such as profile photos and icons
    if (!media || media.clientWidth < 100 || media.clientHeight < 80) return;
    e.preventDefault();
    e.stopPropagation();
    open(media);
  }, true);

  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
})();
