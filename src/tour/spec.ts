/* Floor plans for the 3D tour, worked out from a listing's bedrooms, bathrooms and area. Pure data, no three.js, so it
   can be tested and drawn as a 2D plan. Units are metres. The facade (floor-to-ceiling glass) runs along z = 0, the
   unit's front door is on the back wall (z = depth). x runs from the living room (left) to the master bedroom (right). */

export type RoomKind = "living" | "kitchen" | "entry" | "bedroom" | "master" | "bath" | "ensuite" | "corridor" | "store" | "balcony";
export interface Room { id: string; name: string; kind: RoomKind; x: number; z: number; w: number; d: number; floor: "wood" | "stone" }
export interface Opening { t: number; w: number; h: number; kind: "door" | "slide" | "arch" }
export interface Wall { a: [number, number]; b: [number, number]; kind: "ext" | "int" | "glass"; openings: Opening[] }
export interface Plan {
  width: number; depth: number; height: number;
  rooms: Room[]; walls: Wall[];
  /** Where a person stands in each room. The tour turns the view to suit the room (towards the glass for rooms on the
      facade, towards the fittings for kitchens and bathrooms). */
  spots: { id: string; room: string; x: number; z: number; yaw: number }[];
  door: { x: number; z: number };
  areaSqm: number;
}

export interface PlanInput { beds: number; baths: number; areaSqft: number; type?: string }

const r2 = (n: number) => Math.round(n * 100) / 100;

export function makePlan({ beds, baths, areaSqft, type }: PlanInput): Plan {
  const areaSqm = areaSqft * 0.0929;
  const net = Math.max(28, areaSqm * (type === "Villa" || type === "Townhouse" ? 0.55 : 0.9)); // villas: ground floor only
  const H = type === "Penthouse" ? 3.4 : 2.85;
  let W = Math.sqrt(net * 1.7);
  let D = net / W;
  if (D < 7) { D = 7; W = net / D; }
  if (D > 11) { D = 11; W = net / D; }
  W = Math.max(W, beds === 0 ? 6.4 : 7.2 + beds * 1.6);
  D = Math.max(7, Math.min(12, net / W + 0.6));
  W = r2(W); D = r2(D);

  const Df = r2(Math.max(4.2, D * 0.56)); // front band, behind the glass
  const corridor = 1.25;
  const rooms: Room[] = [];
  const walls: Wall[] = [];
  const spots: Plan["spots"] = [];
  const add = (room: Room, spot?: [number, number, number]) => { rooms.push(room); spots.push({ id: room.id, room: room.id, x: spot?.[0] ?? room.x + room.w / 2, z: spot?.[1] ?? room.z + room.d / 2, yaw: spot?.[2] ?? Math.PI }); };

  // Bedroom widths, master on the far right.
  const bedW = beds === 0 ? [] : [Math.min(4.4, Math.max(3.6, W * 0.26)), ...Array.from({ length: beds - 1 }, () => 3.4)];
  let bedTotal = bedW.reduce((a, b) => a + b, 0);
  const minLiving = beds === 0 ? W : 4.6;
  if (W - bedTotal < minLiving) { const k = (W - minLiving) / bedTotal; for (let i = 0; i < bedW.length; i++) bedW[i] = r2(bedW[i] * k); bedTotal = bedW.reduce((a, b) => a + b, 0); }
  const Wl = r2(W - bedTotal); // living section width

  // Living section: living and dining in front, kitchen and entry behind, open plan.
  add({ id: "living", name: beds === 0 ? "Living and sleeping" : "Living and dining", kind: "living", x: 0, z: 0, w: Wl, d: Df, floor: "wood" }, [Wl * 0.55, Df * 0.72, Math.PI * 0.92]);
  const Wk = r2(Math.min(3.6, Math.max(2.6, Wl * 0.58)));
  add({ id: "kitchen", name: "Kitchen", kind: "kitchen", x: 0, z: Df, w: Wk, d: r2(D - Df), floor: "stone" }, [Wk * 0.5, Df + 0.2, 0.1]);
  add({ id: "entry", name: "Entrance", kind: "entry", x: Wk, z: Df, w: r2(Wl - Wk), d: r2(D - Df), floor: "stone" }, [Wk + (Wl - Wk) / 2, D - 1.1, 0]);
  // Balcony outside the living room.
  add({ id: "balcony", name: "Balcony", kind: "balcony", x: 0.3, z: -1.9, w: r2(Math.min(Wl - 0.6, 5.2)), d: 1.9, floor: "stone" }, [0.3 + Math.min(Wl - 0.6, 5.2) / 2, -0.8, Math.PI]);

  // Bedroom section.
  let x = Wl;
  const masterX = r2(W - bedW[0] || 0);
  const others = bedW.slice(1); // left to right, before the master
  if (beds === 0) {
    // Studio: bathroom behind, at the right of the entry.
    const e = rooms.find((r) => r.id === "entry")!;
    const bw = r2(Math.min(2.4, e.w * 0.5));
    e.w = r2(e.w - bw);
    add({ id: "bath", name: "Bathroom", kind: "bath", x: r2(e.x + e.w), z: Df, w: bw, d: r2(D - Df), floor: "stone" });
  } else {
    if (others.length) {
      const cw = r2(others.reduce((a, b) => a + b, 0));
      add({ id: "corridor", name: "Hallway", kind: "corridor", x: Wl, z: Df, w: cw, d: corridor, floor: "wood" }, [Wl + cw / 2, Df + corridor / 2, Math.PI / 2]);
      let bathsLeft = Math.max(1, baths - 1); // the master has its own
      others.forEach((w, i) => {
        add({ id: `bed${i + 2}`, name: `Bedroom ${i + 2}`, kind: "bedroom", x, z: 0, w, d: Df, floor: "wood" }, [x + w / 2, Df - 0.9, Math.PI]);
        const back = r2(D - Df - corridor);
        if (bathsLeft > 0) { add({ id: `bath${i + 2}`, name: i === 0 ? "Bathroom" : `Bathroom ${i + 1}`, kind: "bath", x, z: r2(Df + corridor), w, d: back, floor: "stone" }); bathsLeft--; }
        else add({ id: `store${i + 2}`, name: "Laundry and storage", kind: "store", x, z: r2(Df + corridor), w, d: back, floor: "stone" });
        x = r2(x + w);
      });
    }
    const mw = bedW[0];
    const ensD = r2(Math.min(3, D - Df - corridor + 0.4));
    add({ id: "master", name: beds === 1 ? "Bedroom" : "Main bedroom", kind: "master", x: masterX, z: 0, w: mw, d: r2(D - ensD), floor: "wood" }, [masterX + mw * 0.35, (D - ensD) * 0.8, Math.PI * 0.85]);
    add({ id: "ensuite", name: "Ensuite", kind: "ensuite", x: masterX, z: r2(D - ensD), w: mw, d: ensD, floor: "stone" });
  }

  /* ----------------------------- walls ----------------------------- */
  const wall = (a: [number, number], b: [number, number], kind: Wall["kind"], openings: Opening[] = []) => walls.push({ a, b, kind, openings });
  const door = (t: number, w = 0.9): Opening => ({ t: r2(t), w, h: 2.1, kind: "door" });
  // Facade: glass across the whole front, with a sliding door to the balcony.
  const bal = rooms.find((r) => r.id === "balcony")!;
  wall([0, 0], [Wl, 0], "glass", [{ t: r2(bal.x + bal.w / 2 - 0.9), w: 1.8, h: H - 0.15, kind: "slide" }]);
  if (beds > 0) wall([Wl, 0], [W, 0], "glass");
  // Outer walls.
  wall([0, 0], [0, D], "ext");
  wall([W, 0], [W, D], "ext");
  wall([0, D], [W, D], "ext", [door(rooms.find((r) => r.id === "entry")!.x + 0.4, 1.0)]);
  // Kitchen and entry are open to the living room; a short nib marks the kitchen.
  if (beds === 0) {
    const b = rooms.find((r) => r.id === "bath")!;
    wall([b.x, Df], [b.x, D], "int", [door(0.25)]);
    wall([b.x, Df], [b.x + b.w, Df], "int");
  } else {
    // Bedrooms and their doors.
    const bedrooms = rooms.filter((r) => r.kind === "bedroom");
    const corr = rooms.find((r) => r.id === "corridor");
    // Wall between the living section and the bedroom section, in front of the corridor.
    wall([Wl, 0], [Wl, Df], "int");
    bedrooms.forEach((b, i) => {
      wall([b.x, Df], [b.x + b.w, Df], "int", [door(b.w - 1.15)]);
      if (i > 0) wall([b.x, 0], [b.x, Df], "int");
      const back = rooms.find((r) => r.x === b.x && r.z > Df + 0.1 && (r.kind === "bath" || r.kind === "store"))!;
      wall([back.x, back.z], [back.x + back.w, back.z], "int", [door(0.3, 0.8)]);
      if (i > 0) wall([back.x, back.z], [back.x, D], "int");
    });
    if (corr) wall([Wl, Df + corridor], [Wl, D], "int");
    const m = rooms.find((r) => r.id === "master")!;
    const e = rooms.find((r) => r.id === "ensuite")!;
    // Master: wall on its left with the door from the hallway (or from the entrance in a one bed).
    const doorZ = corr ? Df + 0.15 : Df + 0.3;
    wall([m.x, 0], [m.x, D], "int", [door(doorZ)]);
    wall([e.x, e.z], [e.x + e.w, e.z], "int", [door(e.w - 1.1, 0.8)]);
  }
  // Kitchen side nib so the kitchen reads as a room from the living area.
  const k = rooms.find((r) => r.id === "kitchen")!;
  walls.push({ a: [k.x + k.w, D - 0.9], b: [k.x + k.w, D], kind: "int", openings: [] });

  const entry = rooms.find((r) => r.id === "entry")!;
  return { width: W, depth: D, height: H, rooms, walls, spots, door: { x: entry.x + 0.9, z: D - 0.6 }, areaSqm: r2(areaSqm) };
}

/** Which room a point is in, for the plan cursor and walking. */
export function roomAt(plan: Plan, x: number, z: number) {
  return plan.rooms.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
}
