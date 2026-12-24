/* =========================================================
   NEXA SETTINGS — settings.js

   What works here
   1. Profile            -> saved in the "profiles" table
   2. Change password    -> checks the current password first
   3. Forgot password    -> emails a secure reset link, then
                            shows a "set a new password" card
   4. NEXA theme         -> saved on this device, applies at once
   5. Chat picture       -> saved as nexaSettings.chat_wallpaper,
                            which messages.js already reads
   6. NEXA AI voice      -> saved as nexaSelectedVoice, which the
                            voice script already reads
   7. Log out

   Needs: supabase.js (defines nexaSupabase)
========================================================= */

(function () {
    "use strict";

    const sb = typeof nexaSupabase !== "undefined" ? nexaSupabase : null;

    const $ = id => document.getElementById(id);

    const SETTINGS_KEY = "nexaSettings";
    const VOICE_KEY = "nexaSelectedVoice";

    let me = null;
    let profile = null;
    let userEmail = "";


    /* =====================================================
       SAVED SETTINGS (this device)
    ===================================================== */

    function readSettings() {
        try {
            const value = JSON.parse(localStorage.getItem(SETTINGS_KEY));
            return value && typeof value === "object" ? value : {};
        } catch (_) {
            return {};
        }
    }

    function writeSettings(patch) {
        try {
            localStorage.setItem(
                SETTINGS_KEY,
                JSON.stringify(Object.assign(readSettings(), patch))
            );
            return true;
        } catch (error) {
            console.error("NEXA settings could not be saved:", error);
            return false;
        }
    }


    /* =====================================================
       SMALL HELPERS
    ===================================================== */

    function toast(text, type) {

        const box = $("settingsToasts");

        if (!box) return;

        const item = document.createElement("div");

        item.className = "toast " + (type || "");
        item.textContent = text;

        box.appendChild(item);

        requestAnimationFrame(function () {
            item.classList.add("show");
        });

        setTimeout(function () {
            item.classList.remove("show");
            setTimeout(function () { item.remove(); }, 300);
        }, 3800);
    }

    function setMessage(id, text, type) {
        const element = $(id);
        if (!element) return;
        element.textContent = text || "";
        element.className = "form-message" + (type ? " " + type : "");
    }

    function setLoading(button, loading) {
        if (!button) return;
        button.classList.toggle("loading", loading);
        button.disabled = loading;
    }

    function markInvalid(input, bad) {
        const field = input.closest(".field");
        if (field) field.classList.toggle("invalid", bad);
    }

    function friendlyAuthError(error) {

        const text = String((error && error.message) || "").toLowerCase();

        if (text.includes("same password") || text.includes("different from the old")) {
            return "Your new password must be different from the old one.";
        }

        if (text.includes("weak") || text.includes("at least")) {
            return "That password is too weak. Try a longer one.";
        }

        if (text.includes("rate limit") || text.includes("too many") || text.includes("seconds")) {
            return "Too many tries. Please wait a little and try again.";
        }

        if (text.includes("session")) {
            return "Your session expired. Please log in again.";
        }

        return (error && error.message) || "Something went wrong. Please try again.";
    }


    /* =====================================================
       LAYOUT  (leave room for the shared sidebar)
    ===================================================== */

    function layout() {

        const page = $("settingsPage");
        const sidebar = document.querySelector(".sidebar");
        const mobileNav = document.querySelector(".mobile-nav");

        if (!page) return;

        let left = 0;
        let bottom = 0;

        if (sidebar) {

            const style = getComputedStyle(sidebar);

            if (
                style.display !== "none" &&
                (style.position === "fixed" || style.position === "absolute")
            ) {
                left = sidebar.getBoundingClientRect().width;
            }
        }

        if (mobileNav) {

            const style = getComputedStyle(mobileNav);

            if (style.display !== "none" && style.position === "fixed") {
                bottom = mobileNav.getBoundingClientRect().height;
            }
        }

        page.style.marginLeft = left ? left + "px" : "";
        page.style.paddingBottom = bottom ? bottom + "px" : "";
    }


    /* =====================================================
       THEMES
    ===================================================== */

    const THEMES = [
        { id: "gold",    name: "Royal Gold",   note: "Black and gold",   a: "#d4af37", b: "#f3dc8f", rgb: "212, 175, 55" },
        { id: "ocean",   name: "Ocean Blue",   note: "Cool frozen glass", a: "#69c8ff", b: "#d9f4ff", rgb: "105, 200, 255" },
        { id: "emerald", name: "Emerald",      note: "Fresh and calm",    a: "#2ecc71", b: "#9af0c0", rgb: "46, 204, 113" },
        { id: "rose",    name: "Rose",         note: "Soft and bold",     a: "#ff6f9c", b: "#ffc2d6", rgb: "255, 111, 156" },
        { id: "violet",  name: "Violet",       note: "Deep and modern",   a: "#a78bfa", b: "#ddd2ff", rgb: "167, 139, 250" }
    ];

    function findTheme(id) {
        return THEMES.find(function (theme) { return theme.id === id; }) || THEMES[0];
    }

    function applyTheme(id) {

        const theme = findTheme(id);
        const root = document.documentElement;

        root.style.setProperty("--st-accent", theme.a);
        root.style.setProperty("--st-accent-2", theme.b);
        root.style.setProperty("--st-accent-rgb", theme.rgb);

        /* Also exposed for other NEXA pages that want to use them. */
        root.style.setProperty("--nexa-accent", theme.a);
        root.style.setProperty("--nexa-accent-2", theme.b);
        root.style.setProperty("--nexa-accent-rgb", theme.rgb);

        root.dataset.nexaTheme = theme.id;

        const color = document.querySelector('meta[name="theme-color"]');

        if (color) color.setAttribute("content", "#06101b");

        return theme;
    }

    function renderThemes() {

        const grid = $("themeGrid");

        if (!grid) return;

        const current = findTheme(readSettings().theme).id;

        grid.innerHTML = "";

        THEMES.forEach(function (theme) {

            const card = document.createElement("button");

            card.type = "button";
            card.className = "theme-card" + (theme.id === current ? " selected" : "");
            card.dataset.theme = theme.id;
            card.setAttribute("role", "radio");
            card.setAttribute("aria-checked", theme.id === current ? "true" : "false");

            card.style.setProperty("--t-a", theme.a);
            card.style.setProperty("--t-b", theme.b);
            card.style.setProperty("--t-rgb", theme.rgb);

            card.innerHTML =
                '<span class="theme-swatch"></span>' +
                '<span class="theme-name">' + theme.name + '</span>' +
                '<span class="theme-note">' + theme.note + '</span>' +
                '<span class="theme-check" aria-hidden="true">✓</span>';

            card.addEventListener("click", function () {
                chooseTheme(theme.id);
            });

            grid.appendChild(card);
        });
    }

    function chooseTheme(id) {

        const theme = applyTheme(id);

        if (!writeSettings({ theme: theme.id })) {
            toast("Could not save the theme on this device.", "error");
            return;
        }

        renderThemes();

        setMessage("themeMessage", theme.name + " theme saved.", "success");
        toast(theme.name + " theme applied.", "success");
    }


    /* =====================================================
       CHAT PICTURE (wallpaper)
    ===================================================== */

    function svgURL(body) {
        const svg =
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" ' +
            'preserveAspectRatio="xMidYMid slice">' + body + "</svg>";

        return "data:image/svg+xml," + encodeURIComponent(svg);
    }

    function seededRandom(seed) {
        let value = seed;
        return function () {
            value = (value * 1664525 + 1013904223) % 4294967296;
            return value / 4294967296;
        };
    }

    function buildWallpapers() {

        const list = [];

        /* 1. Midnight Gold */
        list.push({
            id: "midnight-gold",
            name: "Midnight Gold",
            url: svgURL(
                '<defs><radialGradient id="g" cx="72%" cy="18%" r="85%">' +
                '<stop offset="0" stop-color="#3b2f10"/><stop offset="1" stop-color="#07070a"/>' +
                '</radialGradient></defs>' +
                '<rect width="800" height="600" fill="url(#g)"/>' +
                '<g stroke="#d4af37" stroke-opacity=".16" fill="none" stroke-width="1.4">' +
                '<path d="M-50 430 C150 330 300 540 520 410 S760 360 860 310"/>' +
                '<path d="M-50 480 C150 380 300 590 520 460 S760 410 860 360"/>' +
                '<path d="M-50 530 C150 430 300 640 520 510 S760 460 860 410"/>' +
                '<path d="M-50 580 C150 480 300 690 520 560 S760 510 860 460"/></g>'
            )
        });

        /* 2. Ocean Glass */
        let rings = "";
        for (let i = 1; i <= 7; i++) {
            rings += '<circle cx="620" cy="170" r="' + (i * 58) + '" fill="none" stroke="#69c8ff" stroke-opacity="' + (0.2 - i * 0.02).toFixed(2) + '" stroke-width="1.3"/>';
        }

        list.push({
            id: "ocean-glass",
            name: "Ocean Glass",
            url: svgURL(
                '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
                '<stop offset="0" stop-color="#0c2744"/><stop offset="1" stop-color="#050b14"/>' +
                '</linearGradient></defs><rect width="800" height="600" fill="url(#g)"/>' + rings
            )
        });

        /* 3. Aurora */
        list.push({
            id: "aurora",
            name: "Aurora",
            url: svgURL(
                '<defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%">' +
                '<feGaussianBlur stdDeviation="70"/></filter></defs>' +
                '<rect width="800" height="600" fill="#060a12"/>' +
                '<g filter="url(#b)">' +
                '<ellipse cx="200" cy="170" rx="230" ry="120" fill="#2ecc71" fill-opacity=".45"/>' +
                '<ellipse cx="560" cy="260" rx="260" ry="130" fill="#6a5cff" fill-opacity=".5"/>' +
                '<ellipse cx="420" cy="480" rx="300" ry="110" fill="#1fb6ff" fill-opacity=".35"/></g>'
            )
        });

        /* 4. Dots */
        list.push({
            id: "dots",
            name: "Soft Dots",
            url: svgURL(
                '<defs><pattern id="p" width="28" height="28" patternUnits="userSpaceOnUse">' +
                '<circle cx="3" cy="3" r="1.6" fill="#ffffff" fill-opacity=".13"/></pattern></defs>' +
                '<rect width="800" height="600" fill="#0a0d14"/><rect width="800" height="600" fill="url(#p)"/>'
            )
        });

        /* 5. Hexagons */
        list.push({
            id: "hexagons",
            name: "Hexagons",
            url: svgURL(
                '<defs><pattern id="h" width="56" height="97" patternUnits="userSpaceOnUse" patternTransform="scale(1)">' +
                '<path d="M28 2 L54 17 L54 47 L28 62 L2 47 L2 17 Z" fill="none" stroke="#69c8ff" stroke-opacity=".14" stroke-width="1.2"/>' +
                '<path d="M28 64 L54 79 L54 109 L28 124 L2 109 L2 79 Z" fill="none" stroke="#69c8ff" stroke-opacity=".14" stroke-width="1.2"/></pattern>' +
                '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1626"/><stop offset="1" stop-color="#05080f"/></linearGradient></defs>' +
                '<rect width="800" height="600" fill="url(#g)"/><rect width="800" height="600" fill="url(#h)"/>'
            )
        });

        /* 6. Topography */
        let topo = "";
        for (let i = 1; i <= 11; i++) {
            topo += '<ellipse cx="500" cy="300" rx="' + (i * 52) + '" ry="' + (i * 34) + '" fill="none" stroke="#d4af37" stroke-opacity="' + (0.2 - i * 0.012).toFixed(2) + '" stroke-width="1.2" transform="rotate(-18 500 300)"/>';
        }

        list.push({
            id: "topography",
            name: "Topography",
            url: svgURL('<rect width="800" height="600" fill="#08090d"/>' + topo)
        });

        /* 7. Starfield */
        const random = seededRandom(7);
        let stars = "";
        for (let i = 0; i < 110; i++) {
            stars += '<circle cx="' + Math.round(random() * 800) + '" cy="' + Math.round(random() * 600) +
                '" r="' + (0.6 + random() * 1.7).toFixed(1) + '" fill="#fff" fill-opacity="' + (0.25 + random() * 0.6).toFixed(2) + '"/>';
        }

        list.push({
            id: "starfield",
            name: "Starfield",
            url: svgURL(
                '<defs><radialGradient id="g" cx="50%" cy="100%" r="90%">' +
                '<stop offset="0" stop-color="#1a1440"/><stop offset="1" stop-color="#05060d"/></radialGradient></defs>' +
                '<rect width="800" height="600" fill="url(#g)"/>' + stars
            )
        });

        /* 8. Emerald Night */
        list.push({
            id: "emerald-night",
            name: "Emerald Night",
            url: svgURL(
                '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
                '<stop offset="0" stop-color="#0a2a20"/><stop offset="1" stop-color="#040807"/></linearGradient>' +
                '<pattern id="s" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">' +
                '<rect width="2" height="36" fill="#2ecc71" fill-opacity=".07"/></pattern></defs>' +
                '<rect width="800" height="600" fill="url(#g)"/><rect width="800" height="600" fill="url(#s)"/>'
            )
        });

        return list;
    }

    const WALLPAPERS = buildWallpapers();

    function backgroundValue(url) {
        return url ? 'url("' + url + '")' : "none";
    }

    function updateWallpaperPreview() {

        const settings = readSettings();
        const preview = $("wallpaperPreview");

        if (preview) {
            preview.style.backgroundImage = backgroundValue(settings.chat_wallpaper);
        }

        const selected = settings.chat_wallpaper ? (settings.chat_wallpaper_id || "custom") : "default";

        document.querySelectorAll(".wp-tile").forEach(function (tile) {
            const on = tile.dataset.wp === selected;
            tile.classList.toggle("selected", on);
            tile.setAttribute("aria-checked", on ? "true" : "false");
        });
    }

    function renderWallpapers() {

        const grid = $("wallpaperGrid");

        if (!grid) return;

        grid.innerHTML = "";

        const defaultTile = document.createElement("button");

        defaultTile.type = "button";
        defaultTile.className = "wp-tile default-tile";
        defaultTile.dataset.wp = "default";
        defaultTile.setAttribute("role", "radio");
        defaultTile.innerHTML = "<span>Default</span>";
        defaultTile.addEventListener("click", removeWallpaper);

        grid.appendChild(defaultTile);

        WALLPAPERS.forEach(function (item) {

            const tile = document.createElement("button");

            tile.type = "button";
            tile.className = "wp-tile";
            tile.dataset.wp = item.id;
            tile.setAttribute("role", "radio");
            tile.setAttribute("aria-label", item.name);
            tile.style.backgroundImage = backgroundValue(item.url);
            tile.innerHTML = "<span>" + item.name + "</span>";

            tile.addEventListener("click", function () {
                setWallpaper(item.url, item.id, item.name);
            });

            grid.appendChild(tile);
        });

        updateWallpaperPreview();
    }

    function setWallpaper(url, id, name) {

        if (!writeSettings({ chat_wallpaper: url, chat_wallpaper_id: id })) {
            setMessage("wallpaperMessage", "This picture is too big to keep on this device. Try a smaller one.", "error");
            toast("Could not save the picture.", "error");
            return false;
        }

        updateWallpaperPreview();

        setMessage("wallpaperMessage", (name || "Your picture") + " is now your chat picture.", "success");
        toast("Chat picture saved.", "success");

        return true;
    }

    function removeWallpaper() {

        writeSettings({ chat_wallpaper: "", chat_wallpaper_id: "" });

        updateWallpaperPreview();

        setMessage("wallpaperMessage", "Chat picture removed. Your chats use the default look.", "success");
        toast("Chat picture removed.", "success");
    }

    function loadImage(file) {

        return new Promise(function (resolve, reject) {

            const url = URL.createObjectURL(file);
            const image = new Image();

            image.onload = function () {
                URL.revokeObjectURL(url);
                resolve(image);
            };

            image.onerror = function () {
                URL.revokeObjectURL(url);
                reject(new Error("That file could not be read as a picture."));
            };

            image.src = url;
        });
    }

    async function compressPicture(file) {

        const image = await loadImage(file);

        const attempts = [
            { side: 1400, quality: 0.8 },
            { side: 1100, quality: 0.72 },
            { side: 800, quality: 0.66 }
        ];

        let result = "";

        for (const attempt of attempts) {

            const scale = Math.min(1, attempt.side / Math.max(image.width, image.height));

            const canvas = document.createElement("canvas");

            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));

            const context = canvas.getContext("2d");

            context.fillStyle = "#0a0d14";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);

            result = canvas.toDataURL("image/jpeg", attempt.quality);

            if (result.length < 1500000) break;
        }

        return result;
    }

    async function handleWallpaperUpload(event) {

        const file = event.target.files && event.target.files[0];

        event.target.value = "";

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setMessage("wallpaperMessage", "Please choose a picture file.", "error");
            return;
        }

        if (file.size > 25 * 1024 * 1024) {
            setMessage("wallpaperMessage", "That picture is too large. Choose one under 25 MB.", "error");
            return;
        }

        setMessage("wallpaperMessage", "Preparing your picture…");

        try {

            const url = await compressPicture(file);

            setWallpaper(url, "custom", "Your picture");

        } catch (error) {

            console.error("NEXA wallpaper error:", error);

            setMessage("wallpaperMessage", error.message || "Could not use that picture.", "error");
        }
    }


    /* =====================================================
       NEXA AI VOICE
    ===================================================== */

    function currentVoice() {
        try {
            return localStorage.getItem(VOICE_KEY) === "female" ? "female" : "male";
        } catch (_) {
            return "male";
        }
    }

    function renderVoice() {

        const selected = currentVoice();

        document.querySelectorAll(".voice-card").forEach(function (card) {
            const on = card.dataset.voice === selected;
            card.classList.toggle("selected", on);
            card.setAttribute("aria-checked", on ? "true" : "false");
        });
    }

    function chooseVoice(voice) {

        try {
            localStorage.setItem(VOICE_KEY, voice);
        } catch (_) {
            toast("Could not save the voice on this device.", "error");
            return;
        }

        renderVoice();

        const label = voice === "female" ? "Female" : "Male";

        setMessage("voiceMessage", label + " voice saved. You will hear it next time you talk to Nexa AI.", "success");
        toast(label + " voice saved.", "success");
    }


    /* =====================================================
       PROFILE
    ===================================================== */

    function paintHeader() {

        const name = (profile && (profile.name || profile.full_name)) ||
            (me && me.user_metadata && me.user_metadata.full_name) ||
            "NEXA Member";

        const username = (profile && profile.username) ||
            (userEmail ? userEmail.split("@")[0] : "nexa");

        $("heroName").textContent = name;
        $("heroEmail").textContent = userEmail || "";
        $("heroUsername").textContent = "@" + username;
        $("sessionEmail").textContent = userEmail || "—";
        $("resetEmailText").textContent = userEmail || "your email";

        const avatar = $("heroAvatar");
        const picture = profile && profile.profile_picture;

        avatar.innerHTML = "";

        if (picture) {

            const image = document.createElement("img");

            image.src = picture;
            image.alt = name;

            avatar.appendChild(image);

        } else {

            avatar.textContent = String(name).trim().charAt(0).toUpperCase() || "N";
        }

        const verified = $("heroVerified");

        if (verified) verified.hidden = !(me && me.email_confirmed_at);

        const since = $("heroSince");
        const created = (profile && profile.created_at) || (me && me.created_at);

        if (since && created) {

            const date = new Date(created);

            if (!Number.isNaN(date.getTime())) {
                since.textContent = "Member since " +
                    date.toLocaleDateString([], { month: "long", year: "numeric" });
                since.hidden = false;
            }
        }
    }

    function fillProfileForm() {

        const name = (profile && (profile.name || profile.full_name)) ||
            (me && me.user_metadata && me.user_metadata.full_name) || "";

        $("profileName").value = name;
        $("profileUsername").value = (profile && profile.username) || "";
        $("profileBio").value = (profile && profile.bio) || "";
        $("profileEmail").value = userEmail;

        updateBioCounter();
    }

    function updateBioCounter() {
        $("bioCounter").textContent = $("profileBio").value.length + " / 160";
    }

    async function loadProfile() {

        try {

            const { data, error } = await sb
                .from("profiles")
                .select("*")
                .eq("id", me.id)
                .maybeSingle();

            if (error) throw error;

            profile = data || null;

        } catch (error) {

            console.error("NEXA settings profile error:", error);

            profile = null;

            toast("Could not load your profile.", "error");
        }
    }

    async function saveProfile(event) {

        event.preventDefault();

        const nameInput = $("profileName");
        const usernameInput = $("profileUsername");
        const bioInput = $("profileBio");

        const name = nameInput.value.trim();
        const username = usernameInput.value.trim().replace(/^@/, "").toLowerCase();
        const bio = bioInput.value.trim();

        const nameBad = name.length < 2;
        const usernameBad = !/^[a-z0-9._]{3,24}$/.test(username);

        markInvalid(nameInput, nameBad);
        markInvalid(usernameInput, usernameBad);

        if (nameBad) {
            setMessage("profileMessage", "Please enter your full name.", "error");
            return;
        }

        if (usernameBad) {
            setMessage("profileMessage", "Username must be 3 to 24 characters: letters, numbers, dots or underscores.", "error");
            return;
        }

        const button = $("profileButton");

        setLoading(button, true);
        setMessage("profileMessage", "Saving…");

        try {

            /* Make sure nobody else already has this username. */
            const { data: taken, error: takenError } = await sb
                .from("profiles")
                .select("id")
                .eq("username", username)
                .neq("id", me.id)
                .limit(1);

            if (takenError) throw takenError;

            if (taken && taken.length) {
                markInvalid(usernameInput, true);
                setMessage("profileMessage", "That username is already taken. Try another.", "error");
                return;
            }

            const { data, error } = await sb
                .from("profiles")
                .upsert(
                    { id: me.id, name: name, full_name: name, username: username, bio: bio },
                    { onConflict: "id" }
                )
                .select()
                .maybeSingle();

            if (error) throw error;

            profile = Object.assign({}, profile || {}, data || { name: name, username: username, bio: bio });

            /* Keep the rest of NEXA in sync. */
            try {

                const cached = JSON.parse(localStorage.getItem("nexaCurrentUser")) || {};

                cached.id = me.id;
                cached.email = userEmail;
                cached.name = name;
                cached.username = username;

                localStorage.setItem("nexaCurrentUser", JSON.stringify(cached));

            } catch (_) { }

            paintHeader();

            setMessage("profileMessage", "Profile saved.", "success");
            toast("Profile saved.", "success");

        } catch (error) {

            console.error("NEXA profile save error:", error);

            setMessage("profileMessage", error.message || "Could not save your profile.", "error");

        } finally {

            setLoading(button, false);
        }
    }


    /* =====================================================
       PASSWORD
    ===================================================== */

    function passwordScore(password) {

        let score = 0;

        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
        if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;

        return score;
    }

    function paintStrength() {

        const password = $("newPassword").value;
        const score = passwordScore(password);

        Array.prototype.forEach.call($("strengthBars").children, function (bar, index) {
            bar.classList.toggle("on", index < score);
        });

        const labels = ["Too short", "Weak", "Fair", "Strong", "Excellent"];

        $("strengthLabel").textContent = password
            ? "Password strength: " + labels[score]
            : "Password strength";
    }

    async function changePassword(event) {

        event.preventDefault();

        const currentInput = $("currentPassword");
        const newInput = $("newPassword");
        const confirmInput = $("confirmPassword");

        const current = currentInput.value;
        const next = newInput.value;
        const confirm = confirmInput.value;

        markInvalid(currentInput, !current);
        markInvalid(newInput, next.length < 8);
        markInvalid(confirmInput, confirm !== next);

        if (!current) {
            setMessage("passwordMessage", "Enter your current password.", "error");
            return;
        }

        if (next.length < 8) {
            setMessage("passwordMessage", "Your new password needs at least 8 characters.", "error");
            return;
        }

        if (next === current) {
            markInvalid(newInput, true);
            setMessage("passwordMessage", "Your new password must be different from the current one.", "error");
            return;
        }

        if (confirm !== next) {
            setMessage("passwordMessage", "The two new passwords do not match.", "error");
            return;
        }

        if (!userEmail) {
            setMessage("passwordMessage", "We could not find your email. Please log in again.", "error");
            return;
        }

        const button = $("passwordButton");

        setLoading(button, true);
        setMessage("passwordMessage", "Checking your current password…");

        try {

            const check = await sb.auth.signInWithPassword({
                email: userEmail,
                password: current
            });

            if (check.error) {
                markInvalid(currentInput, true);
                setMessage("passwordMessage", "Your current password is not correct.", "error");
                return;
            }

            setMessage("passwordMessage", "Updating your password…");

            const { error } = await sb.auth.updateUser({ password: next });

            if (error) throw error;

            currentInput.value = "";
            newInput.value = "";
            confirmInput.value = "";

            paintStrength();

            setMessage("passwordMessage", "Password updated. Use it the next time you log in.", "success");
            toast("Password updated.", "success");

        } catch (error) {

            console.error("NEXA password change error:", error);

            setMessage("passwordMessage", friendlyAuthError(error), "error");

        } finally {

            setLoading(button, false);
        }
    }

    let resetCooldown = null;

    function startResetCooldown() {

        const button = $("resetButton");

        let seconds = 60;

        clearInterval(resetCooldown);

        button.disabled = true;
        button.textContent = "Send again in " + seconds + "s";

        resetCooldown = setInterval(function () {

            seconds--;

            if (seconds <= 0) {
                clearInterval(resetCooldown);
                button.disabled = false;
                button.textContent = "Send reset link";
                return;
            }

            button.textContent = "Send again in " + seconds + "s";

        }, 1000);
    }

    async function sendResetLink() {

        if (!userEmail) {
            setMessage("resetMessage", "We could not find your email. Please log in again.", "error");
            return;
        }

        const button = $("resetButton");

        setLoading(button, true);
        setMessage("resetMessage", "Sending…");

        try {

            const options = {};

            /* The link brings the person back to this page. */
            if (/^https?:$/.test(window.location.protocol)) {
                options.redirectTo = window.location.origin + window.location.pathname;
            }

            const { error } = await sb.auth.resetPasswordForEmail(userEmail, options);

            if (error) throw error;

            setLoading(button, false);

            setMessage(
                "resetMessage",
                "Reset link sent to " + userEmail + ". Check your inbox and your spam folder.",
                "success"
            );

            toast("Reset link sent.", "success");

            startResetCooldown();

        } catch (error) {

            console.error("NEXA reset link error:", error);

            setLoading(button, false);

            setMessage("resetMessage", friendlyAuthError(error), "error");
        }
    }

    function showRecoveryCard() {

        const card = $("recoveryCard");

        if (!card || !card.hidden) return;

        card.hidden = false;

        setTimeout(function () {
            card.scrollIntoView({ behavior: "smooth", block: "start" });
            $("recoveryNew").focus();
        }, 250);
    }

    async function saveRecoveryPassword(event) {

        event.preventDefault();

        const next = $("recoveryNew").value;
        const confirm = $("recoveryConfirm").value;

        if (next.length < 8) {
            setMessage("recoveryMessage", "Your new password needs at least 8 characters.", "error");
            return;
        }

        if (next !== confirm) {
            setMessage("recoveryMessage", "The two passwords do not match.", "error");
            return;
        }

        const button = $("recoveryButton");

        setLoading(button, true);
        setMessage("recoveryMessage", "Saving…");

        try {

            const { error } = await sb.auth.updateUser({ password: next });

            if (error) throw error;

            $("recoveryNew").value = "";
            $("recoveryConfirm").value = "";

            setMessage("recoveryMessage", "Your password was changed.", "success");
            toast("Your password was changed.", "success");

            /* Remove the reset code from the address bar. */
            history.replaceState(null, "", window.location.pathname);

            setTimeout(function () {
                $("recoveryCard").hidden = true;
            }, 2200);

        } catch (error) {

            console.error("NEXA recovery password error:", error);

            setMessage("recoveryMessage", friendlyAuthError(error), "error");

        } finally {

            setLoading(button, false);
        }
    }


    /* =====================================================
       LOG OUT
    ===================================================== */

    async function logout() {

        try {
            await sb.auth.signOut();
        } catch (error) {
            console.warn("NEXA sign out:", error);
        }

        try {
            localStorage.removeItem("nexaCurrentUser");
        } catch (_) { }

        window.location.href = "index.html?logout=1";
    }


    /* =====================================================
       TABS (highlight the section you are reading)
    ===================================================== */

    function setupTabs() {

        const tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));

        function mark(id) {
            tabs.forEach(function (tab) {
                tab.classList.toggle("active", tab.dataset.tab === id);
            });
        }

        tabs.forEach(function (tab) {

            tab.addEventListener("click", function (event) {

                event.preventDefault();

                const target = $(tab.dataset.tab);

                if (target) {
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                    mark(tab.dataset.tab);
                }
            });
        });

        if (!("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(function (entries) {

            entries.forEach(function (entry) {
                if (entry.isIntersecting) mark(entry.target.id);
            });

        }, { rootMargin: "-20% 0px -65% 0px" });

        tabs.forEach(function (tab) {
            const section = $(tab.dataset.tab);
            if (section) observer.observe(section);
        });
    }


    /* =====================================================
       START
    ===================================================== */

    function bindEvents() {

        $("profileForm").addEventListener("submit", saveProfile);
        $("passwordForm").addEventListener("submit", changePassword);
        $("recoveryForm").addEventListener("submit", saveRecoveryPassword);

        $("profileBio").addEventListener("input", updateBioCounter);
        $("newPassword").addEventListener("input", paintStrength);

        $("resetButton").addEventListener("click", sendResetLink);

        $("wallpaperUpload").addEventListener("change", handleWallpaperUpload);
        $("wallpaperRemove").addEventListener("click", removeWallpaper);

        document.querySelectorAll(".voice-card").forEach(function (card) {
            card.addEventListener("click", function () {
                chooseVoice(card.dataset.voice);
            });
        });

        document.querySelectorAll("[data-eye]").forEach(function (button) {

            button.addEventListener("click", function () {

                const input = $(button.dataset.eye);
                const show = input.type === "password";

                input.type = show ? "text" : "password";
                button.textContent = show ? "Hide" : "Show";
                button.setAttribute("aria-label", show ? "Hide password" : "Show password");
            });
        });

        $("sessionLogout").addEventListener("click", function () {
            if (window.confirm("Log out of NEXA on this device?")) logout();
        });

        const sidebarLogout = $("logoutButton");

        if (sidebarLogout) sidebarLogout.addEventListener("click", logout);

        window.addEventListener("resize", layout);
        window.addEventListener("orientationchange", layout);
    }

    async function init() {

        /* The theme applies first, so the page never flashes the wrong color. */
        applyTheme(readSettings().theme);

        layout();
        setTimeout(layout, 300);
        setTimeout(layout, 1200);

        renderThemes();
        renderWallpapers();
        renderVoice();
        setupTabs();
        bindEvents();

        if (!sb) {
            toast("NEXA could not connect. Check supabase.js.", "error");
            return;
        }

        /* The reset email link signs the person in for a moment. */
        sb.auth.onAuthStateChange(function (event) {
            if (event === "PASSWORD_RECOVERY") showRecoveryCard();
        });

        let session = null;

        try {
            const result = await sb.auth.getSession();
            session = result.data && result.data.session;
        } catch (error) {
            console.error("NEXA settings session error:", error);
        }

        /* Coming from the email link: give Supabase a moment to sign in. */
        if (!session && window.__nexaRecovery) {

            await new Promise(function (resolve) { setTimeout(resolve, 1500); });

            try {
                const result = await sb.auth.getSession();
                session = result.data && result.data.session;
            } catch (_) { }
        }

        if (!session) {

            if (/error_code=otp_expired|error=access_denied/.test(window.__nexaAuthHash || "")) {
                toast("That reset link is no longer valid. Please ask for a new one.", "error");
                setTimeout(function () { window.location.replace("index.html"); }, 3200);
                return;
            }

            window.location.replace("index.html");
            return;
        }

        me = session.user;
        userEmail = me.email || "";

        await loadProfile();

        paintHeader();
        fillProfileForm();

        if (window.__nexaRecovery) showRecoveryCard();

        console.log("NEXA Settings ready.");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();
