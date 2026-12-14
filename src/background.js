// background.js — Manifest V3 service worker
//
// Responsibility: make the toolbar icon open Chrome's Side Panel.
// Using setPanelBehavior is the officially recommended way to open the
// side panel on action-icon click without needing an onClicked handler.

// Set once at service-worker start. This covers both fresh install (the
// worker spins up anyway) and restart. Registering an onInstalled handler
// too would double-call the API on first install and double-log any error.
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error("sidePanel.setPanelBehavior failed:", error));
