// Ground floor rooms, entrances, walkway nodes, and graph edges
const NODES = {
  // West wing (Tags 1-5)
  A_003: { tagNum: 1, label: "A-003 Admin Office", x: 244, y: 396, type: "room", box: [120, 357, 120, 78] },
  A_004A: { tagNum: 2, label: "A-004 (A) Lab", x: 244, y: 336, type: "room", box: [120, 315, 120, 42] },
  A_005: { tagNum: 3, label: "A-005 Drawing Hall", x: 244, y: 275, type: "room", box: [120, 220, 120, 95] },
  A_006: { tagNum: 4, label: "A-006 (A)/(B) Labs", x: 244, y: 182, type: "room", box: [120, 143, 120, 77] },
  A_007: { tagNum: 5, label: "A-007", x: 244, y: 104, type: "room", box: [120, 65, 120, 78] },

  // East wing (Tags 6-9 + stairs & exit)
  A_010: { tagNum: 6, label: "A-010 Classroom", x: 576, y: 135, type: "room", box: [580, 65, 120, 105] },
  A_011: { tagNum: 7, label: "A-011 R&D Lab", x: 576, y: 218, type: "room", box: [580, 170, 120, 82] },
  STAIRS_EAST: { label: "Way to First Floor", x: 580, y: 276, type: "room", box: [580, 252, 228, 48] },
  WASHROOM: { tagNum: 8, label: "Washroom", x: 598, y: 302, type: "room", box: [580, 300, 120, 50] },
  EAST_EXIT: { label: "Exit", x: 580, y: 378, type: "room", box: [580, 350, 120, 55] },
  PRINCIPAL: { tagNum: 9, label: "Principal Office", x: 576, y: 455, type: "room", box: [580, 405, 120, 100] },

  // Entrances & main stairs
  MAIN_ENT: { label: "Main Entrance", x: 410, y: 505, type: "anchor", box: [368, 505, 84, 20] },
  SIDE_ENT: { label: "Side Entrance (Stair)", x: 186, y: 474, type: "anchor", poly: "120,435 230,505 204,530 94,460" },
  STAIRS_MAIN: { label: "Stairs to First Floor", x: 410, y: 130, type: "anchor", poly: "325,65 495,65 470,182 350,182" },

  // Atrium walkway ring
  S_MID: { x: 410, y: 472, type: "path" },
  N_MID: { x: 410, y: 208, type: "path" },
  W_S: { x: 300, y: 472, type: "path" },
  W_1: { x: 300, y: 396, type: "path" },
  W_2: { x: 300, y: 336, type: "path" },
  W_3: { x: 300, y: 275, type: "path" },
  W_4: { x: 300, y: 208, type: "path" },
  W_5: { x: 300, y: 182, type: "path" },
  W_6: { x: 300, y: 104, type: "path" },
  E_1: { x: 524, y: 135, type: "path" },
  E_2: { x: 524, y: 208, type: "path" },
  E_3: { x: 524, y: 218, type: "path" },
  E_4: { x: 524, y: 276, type: "path" },
  E_STAIRS: { x: 598, y: 276, type: "path" },
  E_5: { x: 524, y: 325, type: "path" },
  E_6: { x: 524, y: 378, type: "path" },
  E_7: { x: 524, y: 455, type: "path" },
  E_S: { x: 524, y: 472, type: "path" }
};

const EDGES = [
  ["MAIN_ENT", "S_MID"], ["SIDE_ENT", "W_S"], ["W_S", "S_MID"], ["S_MID", "E_S"],
  ["W_S", "W_1"], ["W_1", "W_2"], ["W_2", "W_3"], ["W_3", "W_4"], ["W_4", "W_5"], ["W_5", "W_6"],
  ["W_4", "N_MID"], ["N_MID", "STAIRS_MAIN"], ["N_MID", "E_2"],
  ["E_1", "E_2"], ["E_2", "E_3"], ["E_3", "E_4"], ["E_4", "E_5"], ["E_5", "E_6"], ["E_6", "E_7"], ["E_7", "E_S"],
  ["A_003", "W_1"], ["A_004A", "W_2"], ["A_005", "W_3"], ["A_006", "W_5"], ["A_007", "W_6"],
  ["A_010", "E_1"], ["A_011", "E_3"], ["STAIRS_EAST", "E_4"],
  ["STAIRS_EAST", "E_STAIRS"], ["E_STAIRS", "WASHROOM"], ["EAST_EXIT", "E_6"], ["PRINCIPAL", "E_7"]
];

const GRAPH = Object.fromEntries(Object.keys(NODES).map((id) => [id, []]));
for (const [u, v] of EDGES) {
  const dist = Math.hypot(NODES[u].x - NODES[v].x, NODES[u].y - NODES[v].y);
  GRAPH[u].push({ to: v, dist });
  GRAPH[v].push({ to: u, dist });
}
