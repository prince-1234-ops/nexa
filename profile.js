/* Turns "friends" into "followers" on the profile page.
   Load this right after profile.js. */
(function () {
    let following = false;
    let followsMe = false;
    let busy = false;

    const me = () => String(currentUser.id);
    const other = () => String(profileUser.id);

    // Change the word "Friends" under the number
    let box = profileFriendsCount;
    for (let i = 0; box && i < 2; i++) {
        box = box.parentElement;
        const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        let found = false;
        while (walker.nextNode()) {
            const text = walker.currentNode;
            if (/friends?/i.test(text.nodeValue)) {
                text.nodeValue = text.nodeValue.replace(/friends?/i, "Followers");
                found = true;
            }
        }
        if (found) break;
    }

    function showButton() {
        const button = addFriendProfileButton;
        if (!button) return;
        button.hidden = isOwnProfile;
        button.disabled = busy;
        const label = following ? "Following" : followsMe ? "Follow back" : "Follow";
        const icon = following ? "fa-check" : "fa-user-plus";
        button.innerHTML = `<i class="fa-solid ${icon}"></i><span>${label}</span>`;
    }

    async function exists(userId, friendId) {
        const { data, error } = await nexaSupabase
            .from("nexa_friends")
            .select("user_id")
            .eq("user_id", userId)
            .eq("friend_id", friendId)
            .limit(1);
        if (error) throw error;
        return data.length > 0;
    }

    async function loadFollowers() {
        if (!profileUser) return;
        try {
            const { count, error } = await nexaSupabase
                .from("nexa_friends")
                .select("user_id", { count: "exact", head: true })
                .eq("friend_id", other());
            if (error) throw error;
            if (profileFriendsCount) profileFriendsCount.textContent = formatCount(count || 0);

            if (!isOwnProfile) {
                following = await exists(me(), other());
                followsMe = await exists(other(), me());
                showButton();
            }
        } catch (error) {
            console.error("NEXA followers error:", error);
        }
    }

    // Use these in place of the old friend functions
    window.renderFriendButton = showButton;
    window.loadFriendInfo = loadFollowers;

    document.addEventListener("click", async (event) => {
        if (!event.target.closest("#addFriendProfileButton")) return;
        event.stopPropagation();
        if (busy || !profileUser || isOwnProfile) return;

        busy = true;
        showButton();

        const table = nexaSupabase.from("nexa_friends");
        const { error } = following
            ? await table.delete().eq("user_id", me()).eq("friend_id", other())
            : await table.insert({ user_id: me(), friend_id: other() });

        busy = false;
        if (error && error.code !== "23505") toast("Couldn't update follow.");

        await loadFollowers();
        showButton();
    }, true);

    if (profileUser) {
        showButton();
        loadFollowers();
    }
})();
