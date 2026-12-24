/* =========================================================
   NEXA — nexa-theme-apply.js

   Applies the theme chosen in Settings on EVERY page.

   How it works
   Your pages have their gold and blue colors written inside
   their own CSS files. This script reads the theme saved in
   Settings (nexaSettings.theme) and shifts those gold and blue
   colors to the theme color, in the browser, each time a page
   opens. Grays, whites, blacks, green "online" dots and red
   warning colors are left alone. Photos and videos are never
   touched.

   Add this line to the <head> of EVERY page, right after the
   last <link rel="stylesheet"> line:

   <script src="nexa-theme-apply.js"></script>

   Choosing "Classic NEXA" in Settings puts every page back to
   its own original colors.
========================================================= */

(function () {
    "use strict";

    if (window.NexaTheme) {
        return;
    }

    var SETTINGS_KEY = "nexaSettings";

    /* The color (hue, in degrees) each theme moves the page to. */
    var THEME_HUES = {
        gold: 46,
        ocean: 201,
        emerald: 150,
        rose: 343,
        violet: 258
    };

    /* Only these color families are moved: gold and blue. */
    var FAMILIES = [[28, 64], [184, 236]];

    var MIN_SATURATION = 0.2;

    var HEX_RE = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g;

    var RGB_RE = /rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/g;

    var TRIPLET_RE = /^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/;

    var ATTRIBUTES = ["style", "fill", "stroke", "stop-color"];

    var ELEMENT_SELECTOR = "[style],[fill],[stroke],[stop-color]";

    var originals = new WeakMap();
    var currentHue = null;
    var currentId = "original";


    /* =====================================================
       COLOR MATH
    ===================================================== */

    function rgbToHsl(r, g, b) {

        r /= 255;
        g /= 255;
        b /= 255;

        var max = Math.max(r, g, b);
        var min = Math.min(r, g, b);
        var l = (max + min) / 2;
        var h = 0;
        var s = 0;

        if (max !== min) {

            var d = max - min;

            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

            if (max === r) {
                h = (g - b) / d + (g < b ? 6 : 0);
            } else if (max === g) {
                h = (b - r) / d + 2;
            } else {
                h = (r - g) / d + 4;
            }

            h *= 60;
        }

        return [h, s, l];
    }

    function hueToChannel(p, q, t) {

        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;

        return p;
    }

    function hslToRgb(h, s, l) {

        h /= 360;

        var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        var p = 2 * l - q;

        return [
            Math.round(hueToChannel(p, q, h + 1 / 3) * 255),
            Math.round(hueToChannel(p, q, h) * 255),
            Math.round(hueToChannel(p, q, h - 1 / 3) * 255)
        ];
    }

    function inFamily(hue) {

        for (var i = 0; i < FAMILIES.length; i++) {
            if (hue >= FAMILIES[i][0] && hue <= FAMILIES[i][1]) {
                return true;
            }
        }

        return false;
    }

    /* Returns the shifted [r, g, b], or null if this color stays as it is. */
    function shiftRGB(r, g, b, targetHue) {

        if (r > 255 || g > 255 || b > 255) {
            return null;
        }

        var hsl = rgbToHsl(r, g, b);

        if (hsl[1] < MIN_SATURATION || !inFamily(hsl[0])) {
            return null;
        }

        return hslToRgb(targetHue, hsl[1], hsl[2]);
    }

    function toHex(value) {
        var text = value.toString(16);
        return text.length < 2 ? "0" + text : text;
    }


    /* =====================================================
       SHIFT THE COLORS INSIDE ONE CSS VALUE
    ===================================================== */

    function shiftValue(name, value, hue) {

        if (!value) {
            return value;
        }

        /* Values like  --accent-rgb: 212, 175, 55  */
        if (/rgb/i.test(name)) {

            var triplet = value.match(TRIPLET_RE);

            if (triplet) {

                var shifted = shiftRGB(+triplet[1], +triplet[2], +triplet[3], hue);

                return shifted ? shifted.join(", ") : value;
            }
        }

        /* Protect url(...) so file names are never edited. */
        var urls = [];

        var text = value.replace(/url\([^)]*\)/gi, function (match) {
            urls.push(match);
            return "\u0000" + (urls.length - 1) + "\u0000";
        });

        text = text.replace(HEX_RE, function (match, hex) {

            var r;
            var g;
            var b;
            var alpha = "";

            if (hex.length === 3 || hex.length === 4) {

                r = parseInt(hex.charAt(0) + hex.charAt(0), 16);
                g = parseInt(hex.charAt(1) + hex.charAt(1), 16);
                b = parseInt(hex.charAt(2) + hex.charAt(2), 16);

                if (hex.length === 4) {
                    alpha = hex.charAt(3) + hex.charAt(3);
                }

            } else {

                r = parseInt(hex.substr(0, 2), 16);
                g = parseInt(hex.substr(2, 2), 16);
                b = parseInt(hex.substr(4, 2), 16);

                if (hex.length === 8) {
                    alpha = hex.substr(6, 2);
                }
            }

            var out = shiftRGB(r, g, b, hue);

            if (!out) {
                return match;
            }

            return "#" + toHex(out[0]) + toHex(out[1]) + toHex(out[2]) + alpha;
        });

        text = text.replace(RGB_RE, function (match, r, g, b, alpha) {

            var out = shiftRGB(+r, +g, +b, hue);

            if (!out) {
                return match;
            }

            if (alpha !== undefined && alpha !== "") {
                return "rgba(" + out[0] + ", " + out[1] + ", " + out[2] + ", " + alpha + ")";
            }

            return "rgb(" + out[0] + ", " + out[1] + ", " + out[2] + ")";
        });

        return text.replace(/\u0000(\d+)\u0000/g, function (match, index) {
            return urls[+index];
        });
    }

    function hasColor(name, value) {

        if (!value) {
            return false;
        }

        if (/rgb/i.test(name) && TRIPLET_RE.test(value)) {
            return true;
        }

        return /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_-])|rgba?\(/.test(value);
    }


    /* =====================================================
       STYLESHEETS
    ===================================================== */

    function restyleRule(rule, hue) {

        var style = rule.style;

        if (!style) {
            return;
        }

        var saved = originals.get(rule);

        if (!saved) {

            saved = [];

            for (var i = 0; i < style.length; i++) {

                var name = style[i];
                var value = style.getPropertyValue(name);

                if (hasColor(name, value)) {
                    saved.push({
                        name: name,
                        value: value,
                        priority: style.getPropertyPriority(name)
                    });
                }
            }

            originals.set(rule, saved);
        }

        for (var j = 0; j < saved.length; j++) {

            var item = saved[j];

            var next = hue === null
                ? item.value
                : shiftValue(item.name, item.value, hue);

            if (style.getPropertyValue(item.name) !== next) {
                style.setProperty(item.name, next, item.priority);
            }
        }
    }

    function walkRules(rules, hue) {

        for (var i = 0; i < rules.length; i++) {

            var rule = rules[i];

            if (rule.style) {
                restyleRule(rule, hue);
            }

            if (rule.cssRules && rule.cssRules.length) {
                walkRules(rule.cssRules, hue);
            }
        }
    }

    function restyleSheets(hue) {

        var sheets = document.styleSheets;

        for (var i = 0; i < sheets.length; i++) {

            var rules = null;

            try {
                rules = sheets[i].cssRules;
            } catch (_) {
                /* Other websites' sheets (like Google Fonts) cannot be read. */
                continue;
            }

            if (rules) {
                try {
                    walkRules(rules, hue);
                } catch (error) {
                    console.warn("NEXA theme: a stylesheet was skipped.", error);
                }
            }
        }
    }


    /* =====================================================
       INLINE COLORS (style="..." and SVG fill / stroke)
    ===================================================== */

    function restyleElement(element, hue) {

        for (var i = 0; i < ATTRIBUTES.length; i++) {

            var attribute = ATTRIBUTES[i];

            if (!element.hasAttribute(attribute)) {
                continue;
            }

            var key = "nxo" + attribute.replace(/-/g, "");
            var stored = element.dataset ? element.dataset[key] : undefined;

            if (stored === undefined) {

                var current = element.getAttribute(attribute);

                if (!hasColor("", current)) {
                    continue;
                }

                stored = current;

                if (element.dataset) {
                    element.dataset[key] = stored;
                }
            }

            var next = hue === null ? stored : shiftValue("", stored, hue);

            if (element.getAttribute(attribute) !== next) {
                element.setAttribute(attribute, next);
            }
        }
    }

    function restyleElements(root, hue) {

        if (!root || !root.querySelectorAll) {
            return;
        }

        if (root.nodeType === 1 && root.matches && root.matches(ELEMENT_SELECTOR)) {
            restyleElement(root, hue);
        }

        var nodes = root.querySelectorAll(ELEMENT_SELECTOR);

        for (var i = 0; i < nodes.length; i++) {
            restyleElement(nodes[i], hue);
        }
    }


    /* =====================================================
       APPLY
    ===================================================== */

    function savedThemeId() {

        try {

            var settings = JSON.parse(localStorage.getItem(SETTINGS_KEY));

            if (settings && typeof settings.theme === "string") {
                return settings.theme;
            }

        } catch (_) { }

        return "original";
    }

    function hueFor(id) {
        return Object.prototype.hasOwnProperty.call(THEME_HUES, id)
            ? THEME_HUES[id]
            : null;
    }

    function run() {

        try {

            restyleSheets(currentHue);

            if (document.body) {
                restyleElements(document.documentElement, currentHue);
            }

        } catch (error) {
            console.warn("NEXA theme could not be applied:", error);
        }
    }

    function apply(id) {

        currentId = id || "original";
        currentHue = hueFor(currentId);

        document.documentElement.setAttribute("data-nexa-recolor", currentId);

        run();
    }

    var pending = null;

    function schedule() {

        if (pending) {
            return;
        }

        pending = setTimeout(function () {
            pending = null;
            run();
        }, 60);
    }


    /* =====================================================
       START
    ===================================================== */

    apply(savedThemeId());

    document.addEventListener("DOMContentLoaded", run);
    window.addEventListener("load", run);

    /* New <style> or <link> tags, and new elements with colors in them. */
    if (window.MutationObserver) {

        new MutationObserver(function (mutations) {

            var sheetsChanged = false;

            for (var i = 0; i < mutations.length; i++) {

                var added = mutations[i].addedNodes;

                for (var j = 0; j < added.length; j++) {

                    var node = added[j];

                    if (node.nodeType !== 1) {
                        continue;
                    }

                    if (node.tagName === "STYLE" || node.tagName === "LINK") {
                        sheetsChanged = true;
                    }

                    if (currentHue !== null) {
                        restyleElements(node, currentHue);
                    }
                }
            }

            if (sheetsChanged) {
                schedule();
            }

        }).observe(document.documentElement, { childList: true, subtree: true });
    }

    /* A style sheet that finishes loading later. */
    document.addEventListener("load", function (event) {

        var target = event.target;

        if (target && target.tagName === "LINK") {
            schedule();
        }

    }, true);

    /* Another open NEXA tab changed the theme. */
    window.addEventListener("storage", function (event) {

        if (event.key === SETTINGS_KEY) {
            apply(savedThemeId());
        }
    });

    window.NexaTheme = {
        apply: apply,
        current: function () { return currentId; }
    };

})();
