/* nexa-story-carousel.js: swipe between stories, with the next ones shown on the sides. Load AFTER home.js */
(() => {
  if (typeof openStory !== "function" || !storyViewer) return;
  const SECONDS = 6;                  // how long a photo story stays
  let timer, elapsed = 0, layer, direction = 0;

  const style = document.createElement("style");
  style.textContent = `
    #storyViewerContent img, #storyViewerContent video {
      max-width: min(420px, 68vw); max-height: 76vh; object-fit: contain; border-radius: 18px; }
    .nx-side { position: fixed; top: 50%; border: 0; padding: 0; overflow: hidden; cursor: pointer;
      background: #111; color: #fff; border-radius: 14px; z-index: 2; transition: .3s; }
    .nx-side img, .nx-side video { width: 100%; height: 100%; object-fit: cover; opacity: .5; display: block; }
    .nx-side span { position: absolute; left: 4px; right: 4px; bottom: 8px; font: 600 12px sans-serif;
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-shadow: 0 1px 4px #000; }
    .nx-bars { position: fixed; top: calc(10px + env(safe-area-inset-top, 0px)); left: 50%;
      transform: translateX(-50%); width: min(420px, 68vw); display: flex; gap: 4px; z-index: 3; }
    .nx-bars i { flex: 1; height: 3px; border-radius: 3px; background: #ffffff44; overflow: hidden; }
    .nx-bars b { display: block; height: 100%; background: #fff; width: 0; }
    .nx-name { position: fixed; top: calc(22px + env(safe-area-inset-top, 0px)); left: 50%;
      transform: translateX(-50%); color: #fff; font: 600 14px sans-serif; z-index: 3; text-shadow: 0 1px 4px #000; }
  `;
  document.head.appendChild(style);

  // one person's stories stay together, oldest first
  function groups() {
    const map = new Map();
    stories.forEach(s => {
      const key = String(s.userId);
      if (!map.has(key)) map.set(key, []);
      map.get(key).unshift(s);
    });
    return [...map.values()];
  }

  function step(move) {
    const list = groups().flat();
    const next = list[list.findIndex(s => String(s.id) === String(selectedStoryId)) + move];
    if (!next) return move > 0 ? closeStory() : null;
    direction = move;
    openStory(next.id);
  }

  function jump(group) {
    direction = 0;
    openStory(group[0].id);
  }

  function sideCard(group, offset) {
    const story = group[0];
    const isVideo = String(story.mediaType || "").startsWith("video");
    const media = document.createElement(isVideo ? "video" : "img");
    media.src = getMediaURL(story.media);
    media.muted = true;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "nx-side";
    const far = Math.abs(offset) === 2;
    const side = offset < 0 ? "left" : "right";
    card.style.cssText = `width:${far ? "min(120px,9vw)" : "min(170px,15vw)"};height:${far ? "24vh" : "34vh"};` +
      `${side}:${far ? "1vw" : "max(1vw, calc(50% - 420px))"};` +
      `transform:translateY(-50%) perspective(700px) rotateY(${offset < 0 ? 32 : -32}deg);`;
    const name = document.createElement("span");
    name.textContent = story.username;
    card.append(media, name);
    card.onclick = e => { e.stopPropagation(); jump(group); };
    return card;
  }

  function decorate(id) {
    const all = groups();
    const at = all.findIndex(g => g.some(s => String(s.id) === String(id)));
    if (at < 0) return;
    const mine = all[at];
    const index = mine.findIndex(s => String(s.id) === String(id));

    layer?.remove();
    layer = document.createElement("div");
    const bars = document.createElement("div");
    bars.className = "nx-bars";
    mine.forEach((s, i) => {
      const bar = document.createElement("i");
      const fill = document.createElement("b");
      fill.style.width = i < index ? "100%" : "0";
      bar.append(fill);
      bars.append(bar);
    });
    const name = document.createElement("div");
    name.className = "nx-name";
    name.textContent = mine[0].username;
    layer.append(bars, name);
    [-2, -1, 1, 2].forEach(offset => {
      // on a phone only the nearest story on each side is shown
      if (all[at + offset] && !(innerWidth < 700 && Math.abs(offset) === 2))
        layer.append(sideCard(all[at + offset], offset));
    });
    storyViewer.append(layer);

    if (direction) storyViewerContent.animate(
      [{ transform: `perspective(900px) translateX(${direction * 60}%) rotateY(${direction * 60}deg)`, opacity: 0 },
       { transform: "none", opacity: 1 }], { duration: 350, easing: "ease-out" });

    clearInterval(timer);
    elapsed = 0;
    const fill = bars.children[index].firstChild;
    timer = setInterval(() => {
      if (storyViewer.hidden) return clearInterval(timer);
      const panel = document.getElementById("storyCommentPanel");
      if (panel && !panel.hidden) return;              // pause while replying
      const video = storyViewerContent.querySelector("video");
      let done;
      if (video) done = video.duration ? video.currentTime / video.duration : 0;
      else done = (elapsed += 0.1) / SECONDS;
      fill.style.width = Math.min(done, 1) * 100 + "%";
      if (done >= 1) step(1);
    }, 100);
  }

  const openOne = openStory;
  openStory = async id => {
    const loading = openOne(id);      // your normal viewer: media, likes, replies
    decorate(id);
    await loading;
  };

  // swipe on phones
  let startX = null;
  storyViewer.addEventListener("touchstart", e => {
    startX = e.target.closest("#storyCommentPanel, #storyViewerActions") ? null : e.touches[0].clientX;
  }, { passive: true });
  storyViewer.addEventListener("touchend", e => {
    if (startX === null) return;
    const moved = e.changedTouches[0].clientX - startX;
    if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
  });

  // tap the left or right half of the story; arrow keys on computers
  storyViewerContent.addEventListener("click", e => {
    if (e.target.tagName === "IMG") step(e.offsetX < e.target.clientWidth / 2 ? -1 : 1);
  });
  document.addEventListener("keydown", e => {
    if (storyViewer.hidden || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
})();
