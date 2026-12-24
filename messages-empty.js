/* =========================================================
   NEXA — messages-empty.js
   Fills the empty right side of the Messages page with
   "Your messages" and a circle of people and chat bubbles
   moving around it.

   Add this line to messages.html, AFTER the messages.js line:

   <script src="messages-empty.js"></script>
========================================================= */

(function () {
    "use strict";

    var GOLD = "#d4af37";

    function injectStyles() {

        if (document.getElementById("nexa-empty-styles")) {
            return;
        }

        var style = document.createElement("style");
        style.id = "nexa-empty-styles";

        style.textContent = `
            /* ---------- empty box layout ---------- */

            .messages-shell > #emptyChatState {
                position: relative !important;
                inset: auto !important;
                flex: 1 1 0;
                grid-column: 2 / -1;
                width: 100%;
                height: 100%;
                min-width: 0;
                min-height: 0;
                overflow: hidden;
            }

            #emptyChatState {
                place-content: center;
                place-items: center;
                text-align: center;
            }

            #emptyChatState .empty-chat-content {
                position: relative;
                z-index: 1;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 10px;
            }

            /* On phones the conversation list is the whole screen. */
            @media (max-width: 820px) {
                #emptyChatState {
                    display: none !important;
                }
            }

            /* ---------- orbit hero ---------- */

            .nexa-empty-hero {
                --size: min(380px, 46vh);
                --badge: calc(var(--size) * 0.14);
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 8px;
                padding: 10px 20px;
                text-align: center;
            }

            .nexa-orbit-stage {
                position: relative;
                width: var(--size);
                height: var(--size);
                margin-bottom: 14px;
            }

            .nexa-orbit-path {
                position: absolute;
                top: 50%;
                left: 50%;
                border: 1px dashed rgba(212, 175, 55, 0.28);
                border-radius: 50%;
                transform: translate(-50%, -50%);
            }

            .nexa-orbit-path.path-inner {
                width: calc(var(--size) * 0.57);
                height: calc(var(--size) * 0.57);
            }

            .nexa-orbit-path.path-outer {
                width: calc(var(--size) * 0.89);
                height: calc(var(--size) * 0.89);
                border-color: rgba(212, 175, 55, 0.18);
            }

            .nexa-orbit-ring {
                position: absolute;
                inset: 0;
                animation: nexaOrbitSpin 36s linear infinite;
            }

            .nexa-orbit-ring.ring-outer {
                animation-duration: 50s;
                animation-direction: reverse;
            }

            .nexa-orbit-item {
                position: absolute;
                top: 50%;
                left: 50%;
                width: var(--badge);
                height: var(--badge);
                margin: calc(var(--badge) / -2) 0 0 calc(var(--badge) / -2);
                transform: rotate(var(--a)) translateX(var(--r));
            }

            .ring-inner .nexa-orbit-item { --r: calc(var(--size) * 0.285); }
            .ring-outer .nexa-orbit-item { --r: calc(var(--size) * 0.445); }

            .nexa-orbit-badge {
                width: 100%;
                height: 100%;
                border-radius: 50%;
                box-shadow:
                    0 8px 22px rgba(0, 0, 0, 0.55),
                    0 0 0 2px rgba(212, 175, 55, 0.45),
                    0 0 18px rgba(212, 175, 55, 0.18);
                background: #101010;
                animation: nexaCounterForward 36s linear infinite;
            }

            .ring-outer .nexa-orbit-badge {
                animation-name: nexaCounterBackward;
                animation-duration: 50s;
            }

            .nexa-orbit-badge svg {
                display: block;
                width: 100%;
                height: 100%;
                border-radius: 50%;
            }

            .nexa-dot {
                animation: nexaTypingDot 1.2s ease-in-out infinite;
                transform-origin: center;
                transform-box: fill-box;
            }

            .nexa-dot:nth-of-type(2) { animation-delay: 0.18s; }
            .nexa-dot:nth-of-type(3) { animation-delay: 0.36s; }

            .nexa-orbit-core {
                position: absolute;
                top: 50%;
                left: 50%;
                width: calc(var(--size) * 0.3);
                height: calc(var(--size) * 0.3);
                transform: translate(-50%, -50%);
                display: grid;
                place-items: center;
                border-radius: 50%;
                background: radial-gradient(circle at 30% 25%, #2d2615, #0b0b0b 72%);
                border: 2px solid rgba(212, 175, 55, 0.75);
                box-shadow:
                    0 0 42px rgba(212, 175, 55, 0.28),
                    inset 0 0 24px rgba(212, 175, 55, 0.14);
            }

            .nexa-orbit-core::before,
            .nexa-orbit-core::after {
                content: "";
                position: absolute;
                inset: -2px;
                border-radius: 50%;
                border: 2px solid rgba(212, 175, 55, 0.5);
                animation: nexaCorePulse 3s ease-out infinite;
                pointer-events: none;
            }

            .nexa-orbit-core::after {
                animation-delay: 1.5s;
            }

            .nexa-orbit-core svg {
                width: 52%;
                height: 52%;
                filter: drop-shadow(0 0 8px rgba(212, 175, 55, 0.55));
            }

            .nexa-empty-title {
                margin: 0;
                font-size: 28px;
                font-weight: 700;
                letter-spacing: 0.02em;
                background: linear-gradient(120deg, #b8902a, #f3dc8f 50%, #b8902a);
                -webkit-background-clip: text;
                background-clip: text;
                color: transparent;
            }

            .nexa-empty-text {
                margin: 0;
                max-width: 36ch;
                font-size: 14px;
                line-height: 1.65;
                color: #9a917a;
            }

            @keyframes nexaOrbitSpin {
                from { transform: rotate(0deg); }
                to   { transform: rotate(360deg); }
            }

            @keyframes nexaCounterForward {
                from { transform: rotate(calc(var(--a) * -1)); }
                to   { transform: rotate(calc(var(--a) * -1 - 360deg)); }
            }

            @keyframes nexaCounterBackward {
                from { transform: rotate(calc(var(--a) * -1)); }
                to   { transform: rotate(calc(var(--a) * -1 + 360deg)); }
            }

            @keyframes nexaTypingDot {
                0%, 60%, 100% { transform: translateY(0); opacity: 0.55; }
                30%           { transform: translateY(-3px); opacity: 1; }
            }

            @keyframes nexaCorePulse {
                0%   { transform: scale(1); opacity: 0.6; }
                100% { transform: scale(1.55); opacity: 0; }
            }

            @media (prefers-reduced-motion: reduce) {
                .nexa-orbit-ring,
                .nexa-orbit-badge,
                .nexa-dot,
                .nexa-orbit-core::before,
                .nexa-orbit-core::after {
                    animation: none !important;
                }
            }
        `;

        document.head.appendChild(style);
    }

    /* A person picture drawn as an SVG (no image files needed) */
    function personBadge(id, colorA, colorB) {

        return `
            <svg viewBox="0 0 48 48" aria-hidden="true">
                <defs>
                    <linearGradient id="nexaPerson${id}" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stop-color="${colorA}"/>
                        <stop offset="1" stop-color="${colorB}"/>
                    </linearGradient>
                </defs>
                <circle cx="24" cy="24" r="24" fill="url(#nexaPerson${id})"/>
                <circle cx="24" cy="19" r="8" fill="rgba(255,255,255,0.93)"/>
                <path d="M8 42c2-9 9-13 16-13s14 4 16 13a24 24 0 0 1-32 0z"
                      fill="rgba(255,255,255,0.93)"/>
            </svg>
        `;
    }

    /* A chat bubble with typing dots */
    function bubbleBadge(id, colorA, colorB) {

        return `
            <svg viewBox="0 0 48 48" aria-hidden="true">
                <defs>
                    <linearGradient id="nexaBubble${id}" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stop-color="${colorA}"/>
                        <stop offset="1" stop-color="${colorB}"/>
                    </linearGradient>
                </defs>
                <circle cx="24" cy="24" r="24" fill="url(#nexaBubble${id})"/>
                <path d="M13 14h22a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H25l-7 6v-6h-5a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z"
                      fill="rgba(255,255,255,0.95)"/>
                <circle class="nexa-dot" cx="18" cy="23" r="2.2" fill="${colorB}"/>
                <circle class="nexa-dot" cx="24" cy="23" r="2.2" fill="${colorB}"/>
                <circle class="nexa-dot" cx="30" cy="23" r="2.2" fill="${colorB}"/>
            </svg>
        `;
    }

    function orbitItem(angle, content) {

        return `
            <div class="nexa-orbit-item" style="--a:${angle}deg">
                <div class="nexa-orbit-badge">${content}</div>
            </div>
        `;
    }

    function buildMarkup() {

        var inner = [
            orbitItem(0,   personBadge(1, "#e8c55a", "#a8801f")),
            orbitItem(120, bubbleBadge(2, "#3f9bd8", "#1d5f94")),
            orbitItem(240, personBadge(3, "#5ec28a", "#2a7d52"))
        ].join("");

        var outer = [
            orbitItem(30,  bubbleBadge(4, "#e8c55a", "#a8801f")),
            orbitItem(100, personBadge(5, "#e0709a", "#a33a68")),
            orbitItem(170, personBadge(6, "#7a8ff0", "#3f4fb5")),
            orbitItem(240, bubbleBadge(7, "#5ec28a", "#2a7d52")),
            orbitItem(310, personBadge(8, "#3f9bd8", "#1d5f94"))
        ].join("");

        return `
            <div class="nexa-orbit-stage">

                <div class="nexa-orbit-path path-outer"></div>
                <div class="nexa-orbit-path path-inner"></div>

                <div class="nexa-orbit-ring ring-outer">${outer}</div>
                <div class="nexa-orbit-ring ring-inner">${inner}</div>

                <div class="nexa-orbit-core">
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                        <path d="M10 8h28a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H26l-9 8v-8h-7a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z"
                              fill="none" stroke="${GOLD}" stroke-width="2.4" stroke-linejoin="round"/>
                        <circle class="nexa-dot" cx="17" cy="21" r="2.4" fill="${GOLD}"/>
                        <circle class="nexa-dot" cx="24" cy="21" r="2.4" fill="${GOLD}"/>
                        <circle class="nexa-dot" cx="31" cy="21" r="2.4" fill="${GOLD}"/>
                    </svg>
                </div>

            </div>

            <h2 class="nexa-empty-title">Your messages</h2>

            <p class="nexa-empty-text">
                Pick a friend from the list to start chatting, or create a group to talk with many people at once.
            </p>
        `;
    }

    function init() {

        var emptyState = document.getElementById("emptyChatState");

        if (!emptyState || document.getElementById("nexaEmptyHero")) {
            return;
        }

        /* 1. The empty box sits INSIDE the chat box in messages.html.
              messages.js hides the chat box when no chat is open, so
              the empty box was hidden too. Move it out, right after
              the chat box. */
        var chatSection = document.getElementById("chatSection");
        var shell = document.querySelector(".messages-shell");

        if (shell && chatSection && emptyState.parentElement === chatSection) {
            shell.insertBefore(emptyState, chatSection.nextSibling);
        }

        injectStyles();

        /* 2. Hide the old icon, title and text, but keep the button. */
        var container = emptyState.querySelector(".empty-chat-content") || emptyState;
        var button = document.getElementById("emptyNewMessageButton");

        Array.prototype.forEach.call(container.children, function (child) {

            if (button && (child === button || child.contains(button))) {
                return;
            }

            child.style.display = "none";
        });

        /* 3. Add the new hero at the top. */
        var hero = document.createElement("div");

        hero.id = "nexaEmptyHero";
        hero.className = "nexa-empty-hero";
        hero.innerHTML = buildMarkup();

        container.insertBefore(hero, container.firstChild);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
