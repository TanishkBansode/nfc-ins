const DEST_KEY = "i2it_gf_dest";
const DEST_TTL = 30 * 60 * 1000;

const overlay = document.getElementById("floorOverlay");
const noTagMsg = document.getElementById("noTagMsg");
const navBox = document.getElementById("navBox");
const currentLoc = document.getElementById("currentLoc");
const endSel = document.getElementById("endSelect");

let startId = new URLSearchParams(location.search).get("tag");
let currentPath = [];
let nfc = null;

function findShortestPath(fromId, toId) {
  const dist = Object.fromEntries(Object.keys(NODES).map((id) => [id, Infinity]));
  const prev = {};
  const unvisited = new Set(Object.keys(NODES));
  dist[fromId] = 0;

  while (unvisited.size) {
    let curr = null;
    for (const id of unvisited) {
      if (curr === null || dist[id] < dist[curr]) curr = id;
    }
    if (curr === null || curr === toId) break;
    unvisited.delete(curr);

    for (const edge of GRAPH[curr]) {
      const alt = dist[curr] + edge.dist;
      if (unvisited.has(edge.to) && alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = curr;
      }
    }
  }

  const path = [];
  for (let step = toId; step; step = prev[step]) path.unshift(step);
  return path;
}

const isLocation = (id) => Boolean(id && NODES[id] && NODES[id].type !== "path");

function parseTag(raw) {
  const clean = (raw || "").trim();
  if (!clean) return "";
  try {
    const tag = new URL(clean, location.href).searchParams.get("tag");
    if (isLocation(tag)) return tag;
  } catch {}
  return isLocation(clean) ? clean : "";
}

function saveDest(id) {
  try {
    if (id) localStorage.setItem(DEST_KEY, JSON.stringify({ id, time: Date.now() }));
    else localStorage.removeItem(DEST_KEY);
  } catch {}
}

function loadDest() {
  try {
    const data = JSON.parse(localStorage.getItem(DEST_KEY) || "null");
    if (!data || Date.now() - data.time > DEST_TTL || !NODES[data.id]) {
      localStorage.removeItem(DEST_KEY);
      return "";
    }
    return data.id;
  } catch { return ""; }
}

function renderOverlay() {
  const hasStart = Boolean(startId && NODES[startId]);
  const endId = currentPath.length ? currentPath[currentPath.length - 1] : null;
  let html = `
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#2563eb" />
      </marker>
    </defs>`;

  for (const [id, n] of Object.entries(NODES)) {
    if (!n.box && !n.poly) continue;
    const state = id === startId ? " is-start" : id === endId ? " is-end" : "";
    const cls = `hit${hasStart ? " clickable" : ""}${state}`;
    html += n.box
      ? `<rect data-id="${id}" class="${cls}" x="${n.box[0]}" y="${n.box[1]}" width="${n.box[2]}" height="${n.box[3]}" />`
      : `<polygon data-id="${id}" class="${cls}" points="${n.poly}" />`;
  }

  if (currentPath.length > 1) {
    const d = "M " + currentPath.map((id) => `${NODES[id].x} ${NODES[id].y}`).join(" L ");
    html += `<path pointer-events="none" d="${d}" fill="none" stroke="#fff" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" />`;
    html += `<path pointer-events="none" d="${d}" fill="none" stroke="#2563eb" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrow)" />`;
  }

  for (const [id, n] of Object.entries(NODES)) {
    if (!n.tagNum) continue;
    const active = id === startId || id === endId;
    const fill = id === startId ? "#16a34a" : id === endId ? "#dc2626" : "#fff";
    html += `<g pointer-events="none">
      <circle cx="${n.x}" cy="${n.y}" r="${active ? 10 : 8.5}" fill="${fill}" stroke="${active ? "#fff" : "#475569"}" stroke-width="${active ? 2.5 : 1.5}" />
      <text x="${n.x}" y="${n.y + 3.5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${active ? "#fff" : "#334155"}">${n.tagNum}</text>
    </g>`;
  }

  for (const [id, color] of [[hasStart ? startId : null, "#16a34a"], [endId !== startId ? endId : null, "#dc2626"]]) {
    if (id && !NODES[id].tagNum) {
      html += `<circle pointer-events="none" cx="${NODES[id].x}" cy="${NODES[id].y}" r="8.5" fill="${color}" stroke="#fff" stroke-width="2.5" />`;
    }
  }

  overlay.innerHTML = html;
}

function applyTag(tagId, sync = true) {
  if (!isLocation(tagId)) return;
  startId = tagId;
  try { history.replaceState(null, "", "?tag=" + encodeURIComponent(startId)); } catch {}
  if (sync) nfc?.broadcastTag(startId);

  noTagMsg.hidden = true;
  navBox.hidden = false;

  let destId = endSel.value || loadDest();
  const arrived = Boolean(destId && destId === startId);
  if (arrived) { destId = ""; endSel.value = ""; saveDest(""); }
  else if (destId && NODES[destId]) endSel.value = destId;

  currentLoc.textContent = NODES[startId].label + (arrived ? " ✓" : "");
  currentPath = destId ? findShortestPath(startId, destId) : [];
  renderOverlay();
}

function navigate() {
  const endId = endSel.value;
  saveDest(endId);
  if (endId && endId === startId) { applyTag(startId, false); return; }
  if (startId && NODES[startId]) {
    currentLoc.textContent = NODES[startId].label;
    currentPath = endId ? findShortestPath(startId, endId) : [];
  }
  renderOverlay();
  nfc?.startScan(true);
}

for (const [id, n] of Object.entries(NODES)) {
  if (n.type !== "path") endSel.add(new Option(n.label, id));
}

overlay.addEventListener("click", (e) => {
  const hit = e.target.closest("[data-id]");
  if (!hit || !startId || !NODES[startId]) return;
  endSel.value = hit.dataset.id;
  navigate();
});

endSel.addEventListener("change", navigate);

nfc = initNfc(document.getElementById("nfcBadge"), parseTag, applyTag);
if (isLocation(startId)) applyTag(startId);
else { noTagMsg.hidden = false; renderOverlay(); }
