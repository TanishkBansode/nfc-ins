// Web NFC reader lifecycle and cross-tab tag sync
function initNfc(badgeEl, parseTag, onTag) {
  const LOC_KEY = "i2it_gf_loc";
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("i2it_nfc_nav") : null;
  const hasNfc = "NDEFReader" in window;

  let abort = null;
  let active = false;
  let starting = false;
  let perm = "unknown";
  let lastRead = { id: "", time: 0 };

  function setBadge(label, state) {
    if (!badgeEl || !hasNfc) return;
    badgeEl.hidden = false;
    badgeEl.className = "nfc-pill " + state;
    badgeEl.setAttribute("aria-label", label);
    badgeEl.title = label;
  }

  function refreshBadge() {
    if (active) setBadge("Live NFC On", "on");
    else if (perm === "denied") setBadge("NFC Blocked (Check Site Settings)", "off");
    else setBadge("Tap to Keep Scans in Same Tab", "warn");
  }

  function stopScan() {
    if (abort) {
      try { abort.abort(); } catch {}
      abort = null;
    }
    active = false;
    starting = false;
  }

  async function startScan(fromGesture = false) {
    if (!hasNfc || document.hidden || active || starting) return;
    if (!fromGesture && perm !== "granted") { refreshBadge(); return; }

    starting = true;
    try {
      abort = new AbortController();
      const ndef = new NDEFReader();
      await ndef.scan({ signal: abort.signal });
      active = true;
      perm = "granted";
      refreshBadge();

      const dec = new TextDecoder();
      ndef.onreading = ({ message }) => {
        for (const rec of message.records) {
          if (rec.recordType !== "url" && rec.recordType !== "text") continue;
          const tag = parseTag(dec.decode(rec.data));
          if (!tag) continue;
          const now = Date.now();
          if (lastRead.id !== tag || now - lastRead.time >= 1500) {
            lastRead = { id: tag, time: now };
            onTag(tag, true);
          }
          return;
        }
      };

      ndef.onreadingerror = () => {
        setBadge("Hold phone steady on tag", "warn");
        setTimeout(refreshBadge, 2000);
      };
    } catch (err) {
      active = false;
      abort = null;
      if (err?.name === "NotSupportedError") setBadge("Turn On Phone NFC", "warn");
      else refreshBadge();
    } finally {
      starting = false;
    }
  }

  function broadcastTag(tagId) {
    try { localStorage.setItem(LOC_KEY, tagId); } catch {}
    try { channel?.postMessage({ tag: tagId }); } catch {}
  }

  window.addEventListener("storage", (e) => {
    if (e.key === LOC_KEY && e.newValue) onTag(e.newValue, false);
  });
  if (channel) {
    channel.onmessage = ({ data }) => {
      if (data?.tag) onTag(data.tag, false);
    };
  }

  if (hasNfc) {
    refreshBadge();
    navigator.permissions?.query({ name: "nfc" }).then((status) => {
      perm = status.state;
      status.onchange = () => {
        perm = status.state;
        if (perm === "granted") startScan(false);
        else { stopScan(); refreshBadge(); }
      };
      startScan(false);
    }).catch(refreshBadge);

    badgeEl?.addEventListener("click", () => startScan(true));
    document.addEventListener("click", () => startScan(true), { passive: true });
    document.addEventListener("keydown", () => startScan(true), { passive: true });
    document.addEventListener("visibilitychange", () => (document.hidden ? stopScan() : startScan(false)));
    window.addEventListener("focus", () => startScan(false));
  }

  return { broadcastTag, startScan };
}
