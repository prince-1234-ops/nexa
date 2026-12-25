/* =========================================================
   NEXA — people.js
   Followers. Each row in nexa_friends means:
   user_id follows friend_id.
========================================================= */

(function () {
    "use strict";

    /* ---------- Supabase client ---------- */
    function getClient() {
        try {
            if (typeof nexaSupabase !== "undefined" && nexaSupabase.from) {
                return nexaSupabase;
            }
        } catch (e) {}

        try {
            if (typeof supabaseClient !== "undefined" && supabaseClient.from) {
                return supabaseClient;
            }
        } catch (e) {}

        return null;
    }

    const client = getClient();

    /* ---------- DOM ---------- */
    const $ = (id) => document.getElementById(id);

    const els = {
        sidebarAvatar: $("sidebarAvatar"),
        sidebarUserName: $("sidebarUserName"),
        sidebarUsername: $("sidebarUsername"),
        miniAvatar: $("miniAvatar"),
        mobileProfileAvatar: $("mobileProfileAvatar"),
        myProfileAvatar: $("myProfileAvatar"),
        myProfileName: $("myProfileName"),
        myProfileUsername: $("myProfileUsername"),
        myProfileBio: $("myProfileBio"),
        searchInput: $("searchInput"),
        searchButton: $("searchPeopleButton"),
        clearButton: $("clearSearchButton"),
        searchStatus: $("searchStatus"),
        peopleCount: $("peopleCount"),
        usersList: $("usersList"),
        emptyPeople: $("emptyPeople"),
        loading: $("peopleLoading"),
        notifications: $("notificationArea"),
        logout: $("logoutButton")
    };

    /* ---------- State ---------- */
    const state = {
        me: null,
        myProfile: null,
        people: [],
        iFollow: new Set(),
        followsMe: new Set(),
        followers: new Map(),   // person id -> number of followers
        busy: new Set(),
        query: ""
    };

    /* ---------- Helpers ---------- */
    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function personName(person) {
        return (
            person.full_name ||
            person.name ||
            person.display_name ||
            person.username ||
            "NEXA User"
        );
    }

    function personUsername(person) {
        return person.username
            ? "@" + String(person.username).replace(/^@/, "")
            : "";
    }

    function personAvatarUrl(person) {
        return (
            person.profile_picture ||
            person.avatar_url ||
            person.avatar ||
            person.photo_url ||
            person.profile_image ||
            ""
        );
    }

    function initial(person) {
        return personName(person).trim().charAt(0).toUpperCase() || "N";
    }

    function followerText(id) {
        const count = state.followers.get(id) || 0;
        return count.toLocaleString("en") +
            (count === 1 ? " follower" : " followers");
    }

    function setAvatar(element, person) {
        if (!element) return;

        const url = personAvatarUrl(person);

        if (url) {
            element.textContent = "";
            element.style.backgroundImage =
                'url("' + url.replace(/"/g, "%22") + '")';
            element.style.backgroundSize = "cover";
            element.style.backgroundPosition = "center";
        } else {
            element.style.backgroundImage = "";
            element.textContent = initial(person);
        }
    }

    function notify(message, type) {
        if (!els.notifications) return;

        const item = document.createElement("div");
        item.className = "notification " + (type || "info");
        item.textContent = message;

        els.notifications.appendChild(item);

        window.setTimeout(() => item.remove(), 3200);
    }

    function setLoading(isLoading) {
        if (els.loading) {
            els.loading.hidden = !isLoading;
        }
    }

    /* ---------- Authentication ---------- */
    async function requireUser() {
        const { data, error } = await client.auth.getSession();

        if (error || !data || !data.session) {
            window.location.href = "index.html";
            return null;
        }

        return data.session.user;
    }

    /* ---------- Data ---------- */
    async function loadMyProfile() {
        const { data, error } = await client
            .from("profiles")
            .select("*")
            .eq("id", state.me.id)
            .maybeSingle();

        if (error) {
            console.error("NEXA my profile error:", error.message, error.code);
        }

        state.myProfile = data || {
            id: state.me.id,
            full_name:
                (state.me.user_metadata &&
                    state.me.user_metadata.full_name) ||
                "NEXA User",
            username: state.me.email
                ? state.me.email.split("@")[0]
                : "nexauser"
        };

        const profile = state.myProfile;

        if (els.sidebarUserName) {
            els.sidebarUserName.textContent = personName(profile);
        }

        if (els.sidebarUsername) {
            els.sidebarUsername.textContent =
                personUsername(profile) || "@nexauser";
        }

        if (els.myProfileName) {
            els.myProfileName.textContent = personName(profile);
        }

        if (els.myProfileBio) {
            els.myProfileBio.textContent = profile.bio || "No bio yet.";
        }

        setAvatar(els.sidebarAvatar, profile);
        setAvatar(els.miniAvatar, profile);
        setAvatar(els.mobileProfileAvatar, profile);
        setAvatar(els.myProfileAvatar, profile);
    }

    async function loadPeople() {
        const { data, error } = await client
            .from("profiles")
            .select("*")
            .neq("id", state.me.id)
            .limit(500);

        if (error) {
            console.error("NEXA people load error:", error.message, error.code);
            notify("Couldn't load people.", "error");
            state.people = [];
            return;
        }

        state.people = data || [];
    }

    async function loadFollows() {
        const me = state.me.id;
        const rows = [];
        const pageSize = 1000;

        // Read in pages so counts stay right after 1,000 follows
        for (let from = 0; ; from += pageSize) {
            const { data, error } = await client
                .from("nexa_friends")
                .select("user_id, friend_id")
                .order("user_id")
                .order("friend_id")
                .range(from, from + pageSize - 1);

            if (error) {
                console.error("NEXA followers load error:", error.message, error.code);
                notify("Couldn't load followers.", "error");
                return;
            }

            rows.push(...data);

            if (data.length < pageSize) break;
        }

        state.iFollow = new Set();
        state.followsMe = new Set();
        state.followers = new Map();

        rows.forEach((row) => {
            state.followers.set(
                row.friend_id,
                (state.followers.get(row.friend_id) || 0) + 1
            );

            if (row.user_id === me) state.iFollow.add(row.friend_id);
            if (row.friend_id === me) state.followsMe.add(row.user_id);
        });
    }

    /* ---------- Follow / Unfollow ---------- */
    function setFollowing(id, following) {
        if (state.iFollow.has(id) === following) return;

        const count = state.followers.get(id) || 0;

        if (following) {
            state.iFollow.add(id);
            state.followers.set(id, count + 1);
        } else {
            state.iFollow.delete(id);
            state.followers.set(id, Math.max(0, count - 1));
        }
    }

    async function toggleFollow(targetId) {
        if (!targetId || state.busy.has(targetId)) return;

        state.busy.add(targetId);

        const me = state.me.id;
        const wasFollowing = state.iFollow.has(targetId);

        // Update the screen first, then save
        setFollowing(targetId, !wasFollowing);
        render();

        let error = null;

        if (wasFollowing) {
            ({ error } = await client
                .from("nexa_friends")
                .delete()
                .eq("user_id", me)
                .eq("friend_id", targetId));
        } else {
            ({ error } = await client
                .from("nexa_friends")
                .insert({ user_id: me, friend_id: targetId }));

            if (error && error.code === "23505") {
                error = null;
            }
        }

        state.busy.delete(targetId);

        if (error) {
            console.error("NEXA follow error:", error.message, error.code);
            setFollowing(targetId, wasFollowing);
            render();
            notify("Couldn't update follow. Try again.", "error");
            return;
        }

        const person = state.people.find((item) => item.id === targetId);
        const name = person ? personName(person) : "this person";

        notify(
            (wasFollowing ? "You unfollowed " : "You're following ") + name + "."
        );
    }

    /* ---------- Rendering ---------- */
    function buttonLabel(id) {
        if (state.iFollow.has(id)) return "Following ✓";
        if (state.followsMe.has(id)) return "Follow back";
        return "Follow";
    }

    function filteredPeople() {
        const query = state.query.trim().toLowerCase();

        if (!query) return state.people;

        return state.people.filter((person) => {
            return (
                personName(person).toLowerCase().includes(query) ||
                String(person.username || "").toLowerCase().includes(query) ||
                String(person.bio || "").toLowerCase().includes(query)
            );
        });
    }

    function cardHTML(person) {
        const avatarUrl = personAvatarUrl(person);

        const avatarStyle = avatarUrl
            ? ' style="background-image:url(&quot;' +
              esc(avatarUrl) +
              '&quot;);background-size:cover;background-position:center;"'
            : "";

        const avatarText = avatarUrl ? "" : esc(initial(person));
        const profileUrl = "profile.html?id=" + encodeURIComponent(person.id);
        const messageUrl = "messages.html?user=" + encodeURIComponent(person.id);
        const followsYou = state.followsMe.has(person.id)
            ? " · Follows you"
            : "";

        return (
            '<article class="user-card person-card" data-id="' + esc(person.id) + '">' +
                '<a class="user-avatar person-avatar" href="' + profileUrl + '"' +
                avatarStyle + ">" + avatarText + "</a>" +
                '<div class="user-info person-info">' +
                    '<a class="user-name" href="' + profileUrl + '">' +
                        esc(personName(person)) +
                    "</a> " +
                    '<span class="user-username">' +
                        esc(personUsername(person)) +
                    "</span>" +
                    '<p class="user-bio">' +
                        followerText(person.id) + followsYou +
                    "</p>" +
                    '<p class="user-bio">' +
                        esc(person.bio || "No bio yet.") +
                    "</p>" +
                "</div>" +
                '<div class="user-actions person-actions">' +
                    '<button type="button" class="follow-button" data-action="follow" data-id="' +
                    esc(person.id) + '">' +
                        buttonLabel(person.id) +
                    "</button> " +
                    '<a class="message-button" href="' + messageUrl + '">Message</a>' +
                "</div>" +
            "</article>"
        );
    }

    function render() {
        // People waiting for a follow back come first
        const waiting = (p) =>
            state.followsMe.has(p.id) && !state.iFollow.has(p.id) ? 1 : 0;
        const people = [...filteredPeople()].sort(
            (a, b) => waiting(b) - waiting(a)
        );

        if (els.myProfileUsername && state.myProfile) {
            els.myProfileUsername.textContent =
                (personUsername(state.myProfile) || "@nexauser") +
                " · " + followerText(state.me.id);
        }

        if (els.peopleCount) {
            els.peopleCount.textContent =
                state.people.length +
                (state.people.length === 1 ? " person" : " people");
        }

        if (els.searchStatus) {
            els.searchStatus.textContent = state.query.trim()
                ? people.length +
                  (people.length === 1 ? " result" : " results") +
                  ' for "' + state.query.trim() + '"'
                : "";
        }

        if (els.clearButton) {
            els.clearButton.hidden = !state.query;
        }

        if (els.emptyPeople) {
            els.emptyPeople.hidden = people.length > 0;
        }

        if (els.usersList) {
            els.usersList.innerHTML = people.map(cardHTML).join("");
        }
    }

    /* ---------- Events ---------- */
    function bindEvents() {
        if (els.usersList) {
            els.usersList.addEventListener("click", (event) => {
                const button = event.target.closest('[data-action="follow"]');

                if (!button) return;

                toggleFollow(button.getAttribute("data-id"));
            });
        }

        const search = () => {
            state.query = els.searchInput ? els.searchInput.value : "";
            render();
        };

        let searchTimer = null;

        if (els.searchInput) {
            els.searchInput.addEventListener("input", () => {
                window.clearTimeout(searchTimer);
                searchTimer = window.setTimeout(search, 150);
            });

            els.searchInput.addEventListener("keydown", (event) => {
                if (event.key === "Enter") search();
            });
        }

        if (els.searchButton) {
            els.searchButton.addEventListener("click", search);
        }

        if (els.clearButton) {
            els.clearButton.addEventListener("click", () => {
                if (els.searchInput) {
                    els.searchInput.value = "";
                    els.searchInput.focus();
                }

                search();
            });
        }

        if (els.logout) {
            els.logout.addEventListener("click", async () => {
                if (client) {
                    await client.auth.signOut();
                }

                window.location.href = "index.html";
            });
        }
    }

    /* ---------- Initialize ---------- */
    async function init() {
        if (!client) {
            console.error("NEXA: Supabase client not found. Check supabase.js.");
            notify("Supabase isn't connected.", "error");
            return;
        }

        bindEvents();
        setLoading(true);

        try {
            state.me = await requireUser();

            if (!state.me) return;

            await Promise.all([
                loadMyProfile(),
                loadPeople(),
                loadFollows()
            ]);

            render();
        } catch (error) {
            console.error("NEXA people init error:", error);
            notify("Something went wrong loading people.", "error");
        } finally {
            setLoading(false);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
