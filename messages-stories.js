/* Profile pictures + stories on the Messages page.
   Load this right after messages.js. */
(function () {
    const DAY = 24 * 60 * 60 * 1000;
    let stories = new Map();          // person id -> stories from the last 24 hours
    const seen = new Set();
    try {
        JSON.parse(localStorage.getItem("nexaSeenStories") || "[]").forEach((id) => seen.add(id));
    } catch (_) {}

    const style = document.createElement("style");
    style.textContent = `
        #chatAvatar, .nx-pic { position: relative !important; flex: 0 0 auto;
            width: 48px; height: 48px; border-radius: 50% !important; cursor: pointer; }
        #chatAvatar img, .nx-pic img { position: absolute !important; inset: 0;
            width: 100% !important; height: 100% !important; max-width: none;
            object-fit: cover; border-radius: 50% !important; }
        .nx-pic { display: grid; place-items: center; font-weight: 700; overflow: visible;
            background: linear-gradient(145deg, #347eae, #142d45); }
        /* row: picture on the left, name box on the right */
        #conversationsList > div.nx-row { display: flex !important; flex-direction: row !important;
            align-items: center; gap: 12px; padding-left: 6px; flex-shrink: 0; }
        #conversationsList > div.nx-row > button.conversationButton { flex: 1 1 0; min-width: 0;
            text-align: left; padding: 12px 14px !important;
            grid-template-columns: minmax(0, 1fr) auto !important;
            grid-template-areas: "name badge" "preview badge" !important; }
        #conversationsList > div.nx-row > :not(.nx-pic):not(.conversationButton),
        #conversationsList button.conversationButton img,
        #conversationsList button.conversationButton > :not(.nx-name):not(.nx-preview):not(.nx-badge),
        #conversationsList button.conversationButton::before,
        #conversationsList button.conversationButton::after,
        .nx-name::before, .nx-preview::before,
        #chatAvatar > img ~ img { display: none !important; }
        #conversationsList button.conversationButton > .nx-name,
        #conversationsList button.conversationButton > .nx-preview { position: static !important;
            margin: 0 !important; padding: 0 !important; transform: none !important; }
        .conversationButton > .nx-name { grid-area: name; }
        .conversationButton > .nx-preview { grid-area: preview; }
        .conversationButton > .nx-badge { grid-area: badge; }
        .nx-name, .nx-preview { min-width: 0; overflow: hidden;
            white-space: nowrap; text-overflow: ellipsis; }
        .nx-story { box-shadow: 0 0 0 2px #06101b, 0 0 0 4px #80f2ff, 0 0 14px 4px #55baff !important; }
        .nx-viewer { position: fixed; inset: 0; z-index: 100000; background: #000;
            display: flex; align-items: center; justify-content: center; }
        .nx-viewer img.nx-main, .nx-viewer video.nx-main { max-width: min(420px, 68vw); max-height: 80vh;
            object-fit: contain; border-radius: 18px; }
        .nx-seen { box-shadow: 0 0 0 2px #06101b, 0 0 0 4px #5b6b7c !important; }
        .nx-side { position: absolute; top: 50%; width: min(170px, 15vw); height: 34vh; padding: 0;
            border: 0; border-radius: 14px; overflow: hidden; background: #111; color: #fff; cursor: pointer; }
        .nx-side img, .nx-side video { width: 100%; height: 100%; object-fit: cover; opacity: .5; }
        .nx-side span { position: absolute; left: 4px; right: 4px; bottom: 8px; font: 600 12px sans-serif; }
        .nx-top { position: absolute; top: calc(10px + env(safe-area-inset-top, 0px)); left: 50%;
            transform: translateX(-50%); width: min(420px, 62vw); color: #fff; font: 600 14px sans-serif;
            text-shadow: 0 1px 4px #000; text-align: center; }
        .nx-bars { display: flex; gap: 4px; margin-bottom: 8px; }
        .nx-bars i { flex: 1; height: 3px; border-radius: 3px; background: #fff4; overflow: hidden; }
        .nx-bars b { display: block; height: 100%; width: 0; background: #fff; }
        .nx-close { position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); right: 14px;
            width: 44px; height: 44px; border-radius: 50%; border: 1px solid #fff6;
            background: #0008; color: #fff; font-size: 26px; z-index: 2; cursor: pointer; }
    `;
    document.head.appendChild(style);

    const hasNew = (id) => (stories.get(id) || []).some((s) => !seen.has(String(s.id)));

    function decorate() {
        document.querySelectorAll(".conversationButton").forEach((button) => {
            const id = button.dataset.userId;
            // Mark the name, short message and unread number
            if (!button.querySelector(":scope > .nx-name")) {
                const name = button.querySelector(":scope > strong");
                if (name) {
                    name.classList.add("nx-name");
                    const preview = name.nextElementSibling;
                    if (preview) {
                        preview.classList.add("nx-preview");
                        const badge = preview.nextElementSibling;
                        if (badge && badge.tagName === "STRONG") badge.classList.add("nx-badge");
                    }
                }
            }
            const row = button.parentElement;
            row.classList.add("nx-row");
            let pic = row.querySelector(":scope > .nx-pic");
            if (!pic) {
                const person = findUserById(id) || {};
                pic = document.createElement("span");
                pic.className = "nx-pic";
                pic.dataset.userId = id;
                if (person.profile_picture) {
                    const img = document.createElement("img");
                    img.src = person.profile_picture;
                    img.alt = "";
                    pic.appendChild(img);
                } else {
                    pic.textContent = String(person.name || "N").trim().charAt(0).toUpperCase();
                }
                row.insertBefore(pic, button);
            }
            pic.classList.toggle("nx-story", hasNew(id));
            pic.classList.toggle("nx-seen", stories.has(id) && !hasNew(id));
        });

        const header = document.getElementById("chatAvatar");
        if (header) {
            header.classList.toggle("nx-story", !!selectedFriend && hasNew(String(selectedFriend.id)));
        }

        // Say "follow" instead of "friends"
        const empty = document.querySelector("#conversationsList > p");
        if (empty && /friends/i.test(empty.textContent)) {
            empty.textContent = "Follow people to start chatting.";
        }
    }

    function play(startId) {
        // people with stories, in the same order as the conversation list
        const order = [...document.querySelectorAll(".nx-pic")].map((p) => p.dataset.userId);
        const people = [...new Set([...order, startId])].filter((id) => stories.has(id));
        let person = people.indexOf(startId);
        let index = 0, timer = null, elapsed = 0, startX = null;
        const viewer = document.createElement("div");
        viewer.className = "nx-viewer";

        const mediaFor = (story) => {
            const media = document.createElement(String(story.media_type).startsWith("video") ? "video" : "img");
            media.src = story.media;
            return media;
        };
        const nameOf = (id) => findUserById(id)?.name || stories.get(id)[0].username || "NEXA User";

        function close() {
            clearInterval(timer);
            document.removeEventListener("keydown", keys);
            viewer.remove();
            decorate();
        }

        function step(move) {
            const list = stories.get(people[person]);
            if (index + move >= 0 && index + move < list.length) index += move;
            else if (people[person + move]) { person += move; index = 0; }
            else if (move > 0) return close();
            show(move);
        }

        function keys(e) {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
            if (e.key === "Escape") close();
        }

        function sideCard(offset) {
            const id = people[person + offset];
            const card = document.createElement("button");
            card.type = "button";
            card.className = "nx-side";
            card.style[offset < 0 ? "left" : "right"] = "max(1vw, calc(50% - 420px))";
            card.style.transform = `translateY(-50%) perspective(700px) rotateY(${offset < 0 ? 32 : -32}deg)`;
            const label = document.createElement("span");
            label.textContent = nameOf(id);
            const media = mediaFor(stories.get(id)[0]);
            media.muted = true;
            card.append(media, label);
            card.onclick = () => { person += offset; index = 0; show(offset); };
            return card;
        }

        function show(move = 0) {
            clearInterval(timer);
            elapsed = 0;
            const list = stories.get(people[person]);
            const story = list[index];

            seen.add(String(story.id));
            localStorage.setItem("nexaSeenStories", JSON.stringify([...seen].slice(-300)));

            const media = mediaFor(story);
            media.className = "nx-main";

            const top = document.createElement("div");
            top.className = "nx-top";
            const bars = document.createElement("div");
            bars.className = "nx-bars";
            list.forEach((_, i) => {
                const bar = document.createElement("i");
                const fill = document.createElement("b");
                fill.style.width = i < index ? "100%" : "0";
                bar.append(fill);
                bars.append(bar);
            });
            top.append(bars, nameOf(people[person]));

            const button = document.createElement("button");
            button.type = "button";
            button.className = "nx-close";
            button.textContent = "×";
            button.setAttribute("aria-label", "Close story");
            button.onclick = close;

            viewer.replaceChildren(media, top, button);
            if (people[person - 1]) viewer.append(sideCard(-1));
            if (people[person + 1]) viewer.append(sideCard(1));

            if (move) media.animate(
                [{ transform: `perspective(900px) translateX(${move > 0 ? 60 : -60}%) rotateY(${move > 0 ? 60 : -60}deg)`, opacity: 0 },
                 { transform: "none", opacity: 1 }], { duration: 350, easing: "ease-out" });

            const isVideo = media.tagName === "VIDEO";
            if (isVideo) {
                media.playsInline = true;
                media.controls = true;
                media.play().catch(() => { media.muted = true; media.play().catch(() => {}); });
            } else {
                // tap the left half to go back, the right half to go on
                media.onclick = (e) => { e.stopPropagation(); step(e.offsetX < media.clientWidth / 2 ? -1 : 1); };
            }

            const fill = bars.children[index].firstChild;
            timer = setInterval(() => {
                const done = isVideo
                    ? (media.duration ? media.currentTime / media.duration : 0)
                    : (elapsed += 0.1) / 6;
                fill.style.width = Math.min(done, 1) * 100 + "%";
                if (done >= 1) step(1);
            }, 100);
        }

        // keep taps inside the story away from the other page scripts
        viewer.addEventListener("click", (e) => e.stopPropagation());
        viewer.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
        viewer.addEventListener("touchend", (e) => {
            const moved = e.changedTouches[0].clientX - startX;
            if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
        });
        document.addEventListener("keydown", keys);
        document.body.appendChild(viewer);
        show();
    }

    // Tapping a picture: their story if they have one, otherwise the profile
    document.addEventListener("click", (event) => {
        if (event.target.closest(".nx-viewer")) return;
        let id = null;
        const pic = event.target.closest(".nx-pic");
        if (pic) id = pic.dataset.userId;
        else if (event.target.closest("#chatAvatar") && selectedFriend) id = String(selectedFriend.id);
        if (!id) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        if (stories.has(id)) play(id);
        else window.location.href = "profile.html?user=" + encodeURIComponent(id);
    }, true);

    async function loadRecentStories() {
        const { data, error } = await nexaSupabase
            .from("stories")
            .select("*")
            .gte("created_at", new Date(Date.now() - DAY).toISOString())
            .order("created_at", { ascending: true });
        if (error) return console.error("NEXA message stories error:", error.message);

        stories = new Map();
        (data || []).forEach((story) => {
            const id = String(story.user_id);
            if (!stories.has(id)) stories.set(id, []);
            stories.get(id).push(story);
        });
        decorate();
    }

    const watch = new MutationObserver(decorate);
    ["conversationsList", "chatAvatar"].forEach((elementId) => {
        const element = document.getElementById(elementId);
        if (element) watch.observe(element, { childList: true, subtree: true });
    });

    decorate();
    loadRecentStories();
    setInterval(loadRecentStories, 30000);
})();
