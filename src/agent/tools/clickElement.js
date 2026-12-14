// agent/tools/clickElement.js — Click an element on the active page
//
// Supports two targeting modes (at least one required):
//   selector — CSS selector string (e.g. "a[href='/repositories']")
//   text      — visible label text (e.g. "Repositories") — matched
//               case-insensitively against textContent of clickable elements.
//
// SECURITY: The CSS selector and text string are passed as plain data arguments
// to a fixed injected function — no dynamic code is generated or eval'd.

async function execute(state, args) {
  var selector = (args && typeof args.selector === "string") ? args.selector.trim() : "";
  var text     = (args && typeof args.text     === "string") ? args.text.trim()     : "";

  if (!selector && !text) {
    return err("MISSING_ARGS", "Provide 'selector' (CSS) or 'text' (visible label) — or both.");
  }

  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var tab  = tabs && tabs[0];
  if (!tab) return err("NO_TAB", "No active tab found.");

  var results;
  try {
    results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: function (sel, txt) {
        var el = null;

        if (sel) {
          try { el = document.querySelector(sel); } catch (e) { /* bad selector */ }
        }

        if (!el && txt) {
          var lower = txt.toLowerCase();
          // Prefer proper interactive targets. li/span wrappers were dropped
          // because they usually contain the real button and the ancestor
          // ends up receiving the click instead of the inner element.
          var TAGS  = "a, button, [role='button'], [role='tab'], [role='link'], [role='menuitem'], input[type='button'], input[type='submit']";
          var nodes = Array.from(document.querySelectorAll(TAGS));
          var exact = null;
          var starts = null;
          var contains = null;
          for (var i = 0; i < nodes.length; i++) {
            var c = nodes[i];
            if (c.offsetParent === null) continue;
            var tc = c.textContent.trim().toLowerCase();
            if (!tc) continue;
            if (tc === lower) { exact = c; break; }
            if (!starts && tc.indexOf(lower) === 0) starts = c;
            if (!contains && tc.indexOf(lower) !== -1) contains = c;
          }
          el = exact || starts || contains || null;
        }

        if (!el) return { found: false };

        if (el.disabled || el.getAttribute("aria-disabled") === "true") {
          return { found: true, skipped: true, reason: "Target element is disabled." };
        }

        try {
          el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
        } catch (_) {}

        el.click();
        return {
          found:  true,
          tag:    el.tagName,
          label:  el.textContent.trim().slice(0, 80),
        };
      },
      args: [selector, text],
    });
  } catch (e) {
    return err("SCRIPT_FAILED", "Could not inject click script: " + msg(e));
  }

  var r = results && results[0] && results[0].result;
  if (!r || !r.found) {
    return err(
      "NOT_FOUND",
      "No visible element matched" +
        (selector ? " selector='" + selector + "'" : "") +
        (text     ? " text='"     + text     + "'" : "") + "."
    );
  }

  if (r.skipped) {
    return err("ELEMENT_DISABLED", r.reason || "Target element is disabled.");
  }

  return {
    success: true,
    tool:    "click_element",
    result: {
      clicked: true,
      tag:     r.tag,
      label:   r.label,
    },
  };
}

function err(code, message) {
  return { success: false, tool: "click_element", error: { code: code, message: message } };
}
function msg(e) { return (e && e.message) || String(e); }

export const ClickElementTool = { execute };
