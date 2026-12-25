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
        .nx-pic { grid-area: pic; display: grid; place-items: center; font-weight: 700;
            background: linear-gradient(145deg, #347eae, #142d45); }
        #conversationsList button.conversationButton { position: relative !important;
            display: grid !important; width: 100%; text-align: left;
            grid-template-columns: minmax(0, 1fr) auto !important;
            grid-template-areas: "name badge" "preview badge" !important;
            align-items: center; column-gap: 10px; min-height: 76px;
            padding: 12px 14px 12px 78px !important; }
        /* the picture has its own space on the left, away from the text */
        #conversationsList button.conversationButton > .nx-pic {
            position: absolute !important; left: 14px !important; top: 50% !important;
            margin: -24px 0 0 !important; transform: none !important; }
        /* one picture only: hide any other picture or extra item in a chat row */
        .conversationButton > :not(.nx-pic):not(.nx-name):not(.nx-preview):not(.nx-badge),
        #conversationsList > div > .conversationButton ~ *,
        #conversationsList > div > :has(~ .conversationButton),
        .conversationButton::before, .conversationButton::after,
        #chatAvatar > img ~ img { display: none !important; }
        #conversationsList button.conversationButton > .nx-name,
        #conversationsList button.conversationButton > .nx-preview {
            position: static !important; margin: 0 !important; padding: 0 !important;
            transform: none !important; text-align: left; }
        .conversationButton > .nx-name { grid-area: name; }
        .conversationButton > .nx-preview { grid-area: preview; }
        .conversationButton > .nx-badge { grid-area: badge; }
        .nx-name, .nx-preview { min-width: 0; overflow: hidden;
            white-space: nowrap; text-overflow: ellipsis; }
        .nx-story { box-shadow: 0 0 0 2px #06101b, 0 0 0 4px #80f2ff, 0 0 14px 4px #55baff !important; }
        .nx-viewer { position: fixed; inset: 0; z-index: 100000; background: #000;
            display: flex; align-items: center; justify-content: center; }
        .nx-viewer img, .nx-viewer video { max-width: 100%; max-height: 100%; }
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
            let pic = button.querySelector(".nx-pic");
            if (!pic) {
                const person = findUserById(id) || {};
                pic = document.createElement("span");
                pic.className = "nx-pic";
                if (person.profile_picture) {
                    const img = document.createElement("img");
                    img.src = person.profile_picture;
                    img.alt = "";
                    pic.appendChild(img);
                } else {
                    pic.textContent = String(person.name || "N").trim().charAt(0).toUpperCase();
                }
                button.prepend(pic);
            }
            pic.classList.toggle("nx-story", hasNew(id));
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

    function play(list) {
        let index = 0;
        let timer = null;
        const viewer = document.createElement("div");
        viewer.className = "nx-viewer";

        function close() {
            clearTimeout(timer);
            viewer.remove();
            decorate();
        }

        function show() {
            clearTimeout(timer);
            const story = list[index];
            if (!story) return close();

            seen.add(String(story.id));
            localStorage.setItem("nexaSeenStories", JSON.stringify([...seen].slice(-300)));

            const isVideo = String(story.media_type).startsWith("video");
            const media = document.createElement(isVideo ? "video" : "img");
            media.src = story.media;

            const button = document.createElement("button");
            button.type = "button";
            button.className = "nx-close";
            button.textContent = "×";
            button.setAttribute("aria-label", "Close story");
            button.onclick = close;
            viewer.replaceChildren(media, button);

            const next = () => { index++; show(); };
            if (isVideo) {
                media.playsInline = true;
                media.controls = true;
                media.onended = next;
                media.play().catch(() => { media.muted = true; media.play().catch(() => {}); });
            } else {
                timer = setTimeout(next, 6000);
            }
        }

        document.body.appendChild(viewer);
        show();
    }

    // Tapping a picture: new story first, otherwise the profile
    document.addEventListener("click", (event) => {
        let id = null;
        const pic = event.target.closest(".nx-pic");
        if (pic) id = pic.closest(".conversationButton").dataset.userId;
        else if (event.target.closest("#chatAvatar") && selectedFriend) id = String(selectedFriend.id);
        if (!id) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        if (hasNew(id)) play(stories.get(id));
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
