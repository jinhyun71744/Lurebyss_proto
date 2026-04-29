const lures = [
  {
    id: "jump",
    name: "Jump Response Lure",
    color: "#7ec8ff",
    penalty: { jump: 20 },
    icon: "./assets/sprites/Lure1.png",
  },
  {
    id: "fall",
    name: "Fall Response Lure",
    color: "#b07eff",
    penalty: { fall: 15 },
    icon: "./assets/sprites/Lure2.png",
  },
  {
    id: "land",
    name: "Landing Response Lure",
    color: "#ffd27e",
    penalty: { land: 18 },
    icon: "./assets/sprites/Lure3.png",
  },
  {
    id: "double",
    name: "Double Jump Lure",
    color: "#7effc8",
    ability: "doubleJump",
    penalty: { doubleJump: 25 },
    icon: "./assets/sprites/Lure4.png",
  },
  {
    id: "dash",
    name: "Dash Lure",
    color: "#ff7e8a",
    ability: "dash",
    penalty: { dash: 20 },
    icon: "./assets/sprites/Lure5.png",
  },
  {
    id: "spoon",
    name: "Spoon Lure",
    color: "#dadada",
    ability: "noGravity",
    penalty: { move: 2 },
    icon: "./assets/sprites/Lure6.png",
  },
  {
    id: "moss",
    name: "Moss Lure",
    color: "#7fae62",
    penalty: { jump: 12, land: 10 },
    icon: "./assets/sprites/Lure7.png",
  },
  {
    id: "metal",
    name: "Metal Lure",
    color: "#9aa4ad",
    metal: true,
    penalty: { move: 3 },
    icon: "./assets/sprites/Lure8.png",
  },
];

export default lures;
