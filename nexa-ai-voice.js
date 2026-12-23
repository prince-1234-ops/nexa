/* =========================================================
   NEXA — nexa-ai-badge.js

   Puts a small "mic + AI" badge on the NEXA logo so people
   know that tapping it starts a voice chat with Nexa AI.

   - Glowing gold pill with a microphone and the letters AI
   - Turns green while Nexa is speaking
   - A small label says "Tap to talk with Nexa AI" when you
     point at the logo, and shows by itself on the first few
     visits so new people notice it
   - Clicks go straight through to the logo, so the voice
     chat works exactly as before

   Add this line to every page that has the logo, AFTER the
   line that loads your voice script:

   <script src="nexa-ai-badge.js"></script>
========================================================= */

(function () {
    "use strict";

    var LOGO_ID = "nexaAILogo";
    var TIP_TEXT = "Tap to talk with Nexa AI";

    var HINT_KEY = "nexaAIHintCount";
    var HINT_MAX_VISITS = 3;
    var HINT_SHOW_MS = 6000;

    var logo = null;
    var badge = null;
    var tip = null;
    var tipTimer = null;

    function injectStyles() {

        if (document.getElementById("nexa-ai-badge-styles")) {
            return;
        }

        var style = document.createElement("style");
        style.id = "nexa-ai-badge-styles";

        style.textContent = `
            .nexa-ai-badge {
                position: fixed;
                z-index: 99998;
                display: none;
                align-items: center;
                gap: 4px;
                padding: 3px 8px 3px 6px;
                border-radius: 999px;
                background: linear-gradient(145deg, #f3d56b, #b8902a);
                color: #14110a;
                font: 800 11px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
                letter-spacing: 0.06em;
                box-shadow:
                    0 4px 14px rgba(0, 0, 0, 0.5),
                    0 0 0 2px rgba(10, 10, 10, 0.9),
                    0 0 16px rgba(212, 175, 55, 0.55);
                pointer-events: none;
                user-select: none;
                -webkit-user-select: none;
                transition: background 0.25s ease, box-shadow 0.25s ease;
            }

            .nexa-ai-badge svg {
                width: 12px;
                height: 12px;
                flex: none;
            }

            .nexa-ai-badge::before {
                content: "";
                position: absolute;
                inset: -3px;
                border-radius: inherit;
                border: 2px solid rgba(212, 175, 55, 0.6);
                animation: nexaBadgePulse 2.4s ease-out infinite;
            }

            .nexa-ai-badge.is-active::before {
                animation-duration: 1.1s;
            }

            .nexa-ai-badge.is-speaking {
                background: linear-gradient(145deg, #7ff0b0, #2ecc71);
                box-shadow:
                    0 4px 14px rgba(0, 0, 0, 0.5),
                    0 0 0 2px rgba(10, 10, 10, 0.9),
                    0 0 18px rgba(46, 204, 113, 0.7);
            }

            .nexa-ai-badge.is-speaking::before {
                border-color: rgba(46, 204, 113, 0.7);
                animation-duration: 0.8s;
            }

            .nexa-ai-tip {
                position: fixed;
                z-index: 99998;
                display: none;
                max-width: 220px;
                padding: 8px 12px;
                border-radius: 12px;
                background: rgba(12, 12, 16, 0.96);
                border: 1px solid rgba(212, 175, 55, 0.4);
                color: #f5f0df;
                font: 500 13px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif;
                text-align: center;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
                pointer-events: none;
                opacity: 0;
                transform: translateY(4px);
                transition: opacity 0.2s ease, transform 0.2s ease;
            }

            .nexa-ai-tip.is-open {
                opacity: 1;
                transform: translateY(0);
            }

            @keyframes nexaBadgePulse {
                0%   { transform: scale(1);   opacity: 0.75; }
                100% { transform: scale(1.5); opacity: 0; }
            }

            @media (prefers-reduced-motion: reduce) {
                .nexa-ai-badge::before { animation: none; opacity: 0.5; }
                .nexa-ai-tip { transition: none; }
            }
        `;

        document.head.appendChild(style);
    }

    function build() {

        badge = document.createElement("div");

        badge.className = "nexa-ai-badge";
        badge.setAttribute("aria-hidden", "true");

        badge.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="2" width="6" height="12" rx="3"></rect>
                <path d="M5 11a7 7 0 0 0 14 0"></path>
                <path d="M12 18v4"></path>
            </svg>
            <span>AI</span>
        `;

        tip = document.createElement("div");

        tip.className = "nexa-ai-tip";
        tip.setAttribute("aria-hidden", "true");
        tip.textContent = TIP_TEXT;

        document.body.appendChild(badge);
        document.body.appendChild(tip);

        /* Screen readers: describe the logo itself. */
        if (!logo.getAttribute("aria-label")) {
            logo.setAttribute("aria-label", "Talk with Nexa AI");
        }

        if (!logo.getAttribute("title")) {
            logo.setAttribute("title", TIP_TEXT);
        }
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), Math.max(min, max));
    }

    function update() {

        if (!logo || !badge) {
            return;
        }

        var rect = logo.getBoundingClientRect();
        var style = window.getComputedStyle(logo);

        var visible =
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== "none" &&
            style.visibility !== "hidden";

        if (!visible) {
            badge.style.display = "none";
            tip.style.display = "none";
            return;
        }

        badge.style.display = "flex";

        var badgeWidth = badge.offsetWidth || 38;
        var badgeHeight = badge.offsetHeight || 20;

        badge.style.left =
            clamp(rect.right - badgeWidth * 0.7, 4, window.innerWidth - badgeWidth - 4) + "px";

        badge.style.top =
            clamp(rect.bottom - badgeHeight * 0.7, 4, window.innerHeight - badgeHeight - 4) + "px";

        /* The label goes under the logo, or above it near the bottom. */
        if (tip.classList.contains("is-open")) {

            tip.style.display = "block";

            var tipWidth = tip.offsetWidth || 160;
            var tipHeight = tip.offsetHeight || 34;

            var centerX = rect.left + rect.width / 2;

            tip.style.left =
                clamp(centerX - tipWidth / 2, 8, window.innerWidth - tipWidth - 8) + "px";

            var below = rect.bottom + 12;
            var above = rect.top - tipHeight - 12;

            tip.style.top =
                (below + tipHeight > window.innerHeight - 8 && above > 8 ? above : below) + "px";
        }
    }

    function syncState() {

        if (!logo || !badge) {
            return;
        }

        badge.classList.toggle(
            "is-active",
            logo.classList.contains("nexa-voice-active")
        );

        badge.classList.toggle(
            "is-speaking",
            logo.classList.contains("nexa-voice-speaking")
        );
    }

    function showTip(duration) {

        clearTimeout(tipTimer);

        tip.style.display = "block";

        /* Wait one frame so the fade-in plays. */
        requestAnimationFrame(function () {
            tip.classList.add("is-open");
            update();
        });

        if (duration) {
            tipTimer = setTimeout(hideTip, duration);
        }
    }

    function hideTip() {

        clearTimeout(tipTimer);

        tip.classList.remove("is-open");

        setTimeout(function () {
            if (!tip.classList.contains("is-open")) {
                tip.style.display = "none";
            }
        }, 220);
    }

    function maybeShowFirstVisitHint() {

        var count = 0;

        try {
            count = Number(localStorage.getItem(HINT_KEY) || 0);
        } catch (_) {
            count = 0;
        }

        if (count >= HINT_MAX_VISITS) {
            return;
        }

        try {
            localStorage.setItem(HINT_KEY, String(count + 1));
        } catch (_) { }

        setTimeout(function () {
            showTip(HINT_SHOW_MS);
        }, 1200);
    }

    function start() {

        logo = document.getElementById(LOGO_ID);

        if (!logo || badge) {
            return false;
        }

        injectStyles();
        build();
        syncState();
        update();

        logo.addEventListener("mouseenter", function () { showTip(0); });
        logo.addEventListener("mouseleave", hideTip);
        logo.addEventListener("focus", function () { showTip(0); });
        logo.addEventListener("blur", hideTip);
        logo.addEventListener("click", hideTip);

        window.addEventListener("scroll", update, true);
        window.addEventListener("resize", update);
        window.addEventListener("orientationchange", update);

        if (window.MutationObserver) {
            new MutationObserver(syncState).observe(logo, {
                attributes: true,
                attributeFilter: ["class"]
            });
        }

        if (window.ResizeObserver) {
            new ResizeObserver(update).observe(logo);
        }

        /* Safety net for layouts that move without any event. */
        setInterval(update, 500);

        maybeShowFirstVisitHint();

        return true;
    }

    function init() {

        if (start()) {
            return;
        }

        /* The logo may be added to the page a little later. */
        var tries = 0;

        var wait = setInterval(function () {

            tries++;

            if (start() || tries >= 20) {
                clearInterval(wait);
            }

        }, 300);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
