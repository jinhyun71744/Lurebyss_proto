const lures = [
  {
    id: "jump",
    name: "Jump Response Lure",
    color: "#7ec8ff",
    penalty: { jump: 20 },
  },
  {
    id: "fall",
    name: "Fall Response Lure",
    color: "#b07eff",
    penalty: { fall: 15 },
  },
  {
    id: "land",
    name: "Landing Response Lure",
    color: "#ffd27e",
    penalty: { land: 18 },
  },
  {
    id: "double",
    name: "Double Jump Lure",
    color: "#7effc8",
    ability: "doubleJump",
    penalty: { doubleJump: 25 },
  },
  {
    id: "dash",
    name: "Dash Lure",
    color: "#ff7e8a",
    ability: "dash",
    penalty: { dash: 20 },
  },
  {
    id: "spoon",
    name: "Spoon Lure",
    color: "#dadada",
    ability: "noGravity",
    penalty: { move: 2 },
  },
  {
    id: "moss",
    name: "Moss Lure",
    color: "#7fae62",
    penalty: { jump: 12, land: 10 },
  },
  {
    id: "metal",
    name: "Metal Lure",
    color: "#9aa4ad",
    metal: true,
    penalty: { move: 3 },
  },
];

export default lures;
