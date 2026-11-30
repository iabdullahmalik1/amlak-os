import type { Property, PropertyType } from "../types";

/** Communities and their position on the Amlak map of Dubai (0 to 100). */
export const COMMUNITIES: Record<string, { x: number; y: number; emirate: string }> = {
  "Palm Jumeirah": { x: 20, y: 34, emirate: "Dubai" },
  "Dubai Marina": { x: 15, y: 50, emirate: "Dubai" },
  "Jumeirah Lake Towers": { x: 21, y: 57, emirate: "Dubai" },
  "Jumeirah Village Circle": { x: 35, y: 63, emirate: "Dubai" },
  "Al Furjan": { x: 21, y: 72, emirate: "Dubai" },
  "Dubai Hills Estate": { x: 48, y: 52, emirate: "Dubai" },
  "Downtown Dubai": { x: 65, y: 33, emirate: "Dubai" },
  "Business Bay": { x: 63, y: 41, emirate: "Dubai" },
  "City Walk": { x: 70, y: 27, emirate: "Dubai" },
  "Dubai Creek Harbour": { x: 82, y: 32, emirate: "Dubai" },
  "Sobha Hartland": { x: 70, y: 47, emirate: "Dubai" },
  "Mohammed Bin Rashid City": { x: 60, y: 52, emirate: "Dubai" },
  "Arabian Ranches": { x: 51, y: 75, emirate: "Dubai" },
  "DAMAC Hills": { x: 43, y: 79, emirate: "Dubai" },
  "Town Square": { x: 58, y: 84, emirate: "Dubai" },
  "Trade Centre": { x: 72, y: 22, emirate: "Dubai" },
  "Saadiyat Island": { x: 6, y: 92, emirate: "Abu Dhabi" },
};

type Row = [id: string, community: string, building: string, type: PropertyType, beds: number, baths: number, area: number, value: number, rent: number, sc: number, status: "Ready" | "Off-plan", images: string[], extra?: Partial<Property>];

const ROWS: Row[] = [
  ["pr01", "Dubai Marina", "Marina Gate 1", "Apartment", 2, 3, 1290, 3350000, 210000, 21.5, "Ready", ["c13", "i1", "i7"], { floor: 24, view: "Full marina view", built: 2018 }],
  ["pr02", "Dubai Marina", "Cayan Tower", "Apartment", 1, 2, 880, 1750000, 125000, 18, "Ready", ["c8", "i4", "i10"], { floor: 31, view: "Sea and marina", built: 2013 }],
  ["pr03", "Dubai Marina", "Princess Tower", "Apartment", 3, 4, 2100, 3900000, 230000, 17.5, "Ready", ["c6", "i12", "i3"], { floor: 58, view: "Palm and sea", built: 2012 }],
  ["pr04", "Downtown Dubai", "Burj Royale", "Apartment", 1, 1, 720, 2250000, 150000, 24, "Ready", ["c1", "i5", "i2"], { floor: 37, view: "Burj Khalifa and fountain", built: 2022 }],
  ["pr05", "Downtown Dubai", "Boulevard Point", "Apartment", 2, 3, 1420, 4600000, 260000, 23, "Ready", ["c14", "i11", "i8"], { floor: 41, view: "Boulevard and Burj Khalifa", built: 2018 }],
  ["pr06", "Downtown Dubai", "Act One Act Two", "Apartment", 3, 4, 1980, 5200000, 300000, 22, "Ready", ["c3", "i14", "i6"], { floor: 29, view: "Opera district", built: 2021 }],
  ["pr07", "Dubai Hills Estate", "Park Heights 2", "Apartment", 2, 2, 1130, 2350000, 165000, 16.5, "Ready", ["c9", "i9", "i13"], { floor: 9, view: "Central park", built: 2019 }],
  ["pr08", "Dubai Hills Estate", "Collective 2.0", "Apartment", 0, 1, 420, 820000, 68000, 15.5, "Ready", ["c11", "i15", "i4"], { floor: 6, view: "Pool", built: 2022 }],
  ["pr09", "Dubai Hills Estate", "Golf Suites", "Apartment", 1, 2, 760, 1780000, 120000, 17, "Ready", ["c12", "i7", "i1"], { floor: 4, view: "Golf course", built: 2023 }],
  ["pr10", "Dubai Hills Estate", "Sidra 3", "Villa", 4, 5, 3600, 7800000, 420000, 4.5, "Ready", ["v6", "v11", "i11"], { view: "Park facing", built: 2020 }],
  ["pr11", "Dubai Hills Estate", "Maple 2", "Townhouse", 3, 4, 2300, 3950000, 240000, 4.2, "Ready", ["v2", "v13", "i12"], { view: "Green belt", built: 2020 }],
  ["pr12", "Jumeirah Village Circle", "Bloom Towers", "Apartment", 1, 2, 780, 1050000, 82000, 14, "Ready", ["c15", "i8", "i15"], { floor: 12, view: "Community", built: 2019 }],
  ["pr13", "Jumeirah Village Circle", "Belgravia Heights 1", "Apartment", 0, 1, 450, 640000, 55000, 13.5, "Ready", ["c10", "i2", "i10"], { floor: 7, view: "Pool", built: 2021 }],
  ["pr14", "Jumeirah Village Circle", "Binghatti Gems", "Apartment", 2, 3, 1050, 1350000, 98000, 14.5, "Ready", ["c7", "i6", "i9"], { floor: 10, view: "Community", built: 2022 }],
  ["pr15", "Business Bay", "Peninsula One", "Apartment", 2, 3, 1240, 2950000, 185000, 20, "Ready", ["c2", "i3", "i14"], { floor: 27, view: "Canal and Burj Khalifa", built: 2023 }],
  ["pr16", "Business Bay", "Paramount Tower", "Apartment", 1, 2, 820, 1700000, 118000, 19, "Ready", ["c5", "i13", "i5"], { floor: 44, view: "Canal", built: 2020 }],
  ["pr17", "Business Bay", "Executive Towers", "Apartment", 1, 2, 750, 1450000, 105000, 17, "Ready", ["c4", "i10", "i7"], { floor: 18, view: "Business Bay skyline", built: 2010 }],
  ["pr18", "Palm Jumeirah", "Shoreline Apartments, Al Hatimi", "Apartment", 3, 4, 2050, 6400000, 330000, 21, "Ready", ["c6", "i11", "i1"], { floor: 5, view: "Beach and sea", built: 2007 }],
  ["pr19", "Palm Jumeirah", "Oceana Pacific", "Apartment", 2, 3, 1600, 4900000, 260000, 22, "Ready", ["c8", "i5", "i3"], { floor: 9, view: "Sea and Dubai Marina", built: 2009 }],
  ["pr20", "Palm Jumeirah", "Frond G Signature Villa", "Villa", 5, 7, 7000, 32000000, 1250000, 5.5, "Ready", ["v15", "v8", "v10"], { view: "Private beach", built: 2006 }],
  ["pr21", "Sobha Hartland", "Sobha Creek Vistas", "Apartment", 1, 2, 780, 1450000, 98000, 18, "Ready", ["c9", "i4", "i12"], { floor: 21, view: "Lagoon and Ras Al Khor", built: 2021 }],
  ["pr22", "Sobha Hartland", "Hartland Greens", "Apartment", 2, 3, 1200, 2300000, 150000, 17, "Ready", ["c11", "i2", "i8"], { floor: 8, view: "Greens", built: 2020 }],
  ["pr23", "Dubai Creek Harbour", "Harbour Gate", "Apartment", 2, 3, 1150, 2750000, 165000, 18.5, "Ready", ["c3", "i6", "i11"], { floor: 15, view: "Creek and Downtown skyline", built: 2021 }],
  ["pr24", "Dubai Creek Harbour", "Creek Rise", "Apartment", 1, 2, 800, 1850000, 115000, 18, "Ready", ["c14", "i9", "i4"], { floor: 22, view: "Creek", built: 2020 }],
  ["pr25", "Arabian Ranches", "Alvorada 4", "Villa", 4, 5, 3900, 6200000, 330000, 3.8, "Ready", ["v4", "v12", "i14"], { view: "Golf course", built: 2006 }],
  ["pr26", "Arabian Ranches", "Palmera 2", "Townhouse", 3, 4, 2400, 3100000, 195000, 3.6, "Ready", ["v3", "v9", "i13"], { view: "Pool and park", built: 2005 }],
  ["pr27", "Jumeirah Lake Towers", "Lake Shore Tower", "Apartment", 2, 3, 1300, 1750000, 125000, 16, "Ready", ["c10", "i15", "i6"], { floor: 26, view: "Lake and Marina", built: 2008 }],
  ["pr28", "Town Square", "Safi 1", "Apartment", 1, 1, 690, 720000, 58000, 11.5, "Ready", ["c7", "i3", "i2"], { floor: 3, view: "Town Square park", built: 2019 }],
  ["pr29", "DAMAC Hills", "Golf Promenade", "Apartment", 2, 3, 1350, 1700000, 115000, 13, "Ready", ["c12", "i1", "i9"], { floor: 4, view: "Trump International Golf Club", built: 2018 }],
  ["pr30", "Mohammed Bin Rashid City", "District One Villas", "Villa", 5, 6, 9500, 24000000, 900000, 4.8, "Ready", ["v1", "v7", "v14"], { view: "Crystal lagoon", built: 2019 }],
  ["pr31", "Dubai Marina", "Al Majara", "Apartment", 1, 2, 850, 1650000, 115000, 19, "Ready", ["c13", "i8", "i13"], { floor: 19, view: "Marina", built: 2008 }],
  ["pr32", "Al Furjan", "Azizi Plaza", "Apartment", 1, 2, 700, 950000, 72000, 14, "Ready", ["c5", "i12", "i15"], { floor: 6, view: "Community", built: 2020 }],
  ["pr33", "City Walk", "City Walk Building 13", "Apartment", 2, 3, 1400, 4100000, 230000, 23, "Ready", ["c1", "i7", "i11"], { floor: 4, view: "Boulevard", built: 2017 }],
  ["pr34", "Jumeirah Lake Towers", "Mercer House", "Apartment", 1, 2, 820, 1520000, 105000, 18, "Off-plan", ["c2", "i14", "i5"], { developerId: "ellington", handover: "Q4 2027", floor: 22, view: "JLT lakes and Marina" }],
  ["pr35", "Sobha Hartland", "Sobha One", "Apartment", 1, 2, 750, 1420000, 98000, 17, "Off-plan", ["c4", "i10", "i3"], { developerId: "sobha", handover: "Q2 2027", floor: 30, view: "Golf and Downtown" }],
  ["pr36", "Business Bay", "Binghatti Skyrise", "Apartment", 0, 1, 430, 960000, 70000, 16, "Off-plan", ["c15", "i2", "i8"], { developerId: "binghatti", handover: "Q3 2027", floor: 40, view: "Canal" }],
  ["pr37", "Saadiyat Island", "Saadiyat Grove", "Apartment", 1, 2, 800, 2050000, 120000, 15, "Off-plan", ["c11", "i13", "i7"], { developerId: "aldar", handover: "Q1 2028", floor: 5, view: "Cultural district" }],
  ["pr38", "Trade Centre", "One Central, The Offices 4", "Office", 0, 2, 1500, 4300000, 270000, 26, "Ready", ["c10", "c5", "i4"], { floor: 11, view: "Sheikh Zayed Road", built: 2019 }],
  ["pr39", "Jumeirah Village Circle", "Bloom Towers studio portfolio, 10 units", "Apartment", 0, 1, 4600, 6500000, 525000, 14, "Ready", ["c15", "i15", "i2"], { title: "Ten-studio income portfolio, Bloom Towers", view: "Ten leased studios", built: 2019 }],
];

const OWNERS: Record<string, string> = {
  pr12: "p_ahmed", pr17: "p_ahmed", pr18: "p_ahmed", pr27: "p_ahmed",
  pr07: "c015", pr02: "c025", pr16: "c015", pr24: "c031", pr09: "c003", pr14: "c013",
};

export const PROPERTIES: Property[] = ROWS.map(([id, community, building, type, beds, baths, area, value, rent, sc, status, images, extra], i) => {
  const c = COMMUNITIES[community];
  const jitter = (n: number) => ((n * 9301 + 49297) % 233280) / 233280;
  const label = beds === 0 ? (type === "Office" ? "Office" : "Studio") : `${beds} bed ${type.toLowerCase()}`;
  return {
    id,
    title: `${label}, ${building}`,
    community,
    building,
    type,
    beds,
    baths,
    area,
    value,
    rent,
    serviceCharge: sc,
    status,
    images,
    titleDeed: status === "Ready" ? `${String(100 + i * 37).padStart(4, "0")}-${2026 - (i % 4)}-${String(10000 + i * 731).slice(0, 5)}` : "Oqood pending",
    makani: `${2400 + i * 113} ${String(70000 + i * 4173).slice(0, 5)}`,
    amenities: type === "Villa" || type === "Townhouse"
      ? ["Private garden", "Maid's room", "Covered parking", "Community pool", "Smart home"]
      : ["Pool", "Gym", "Concierge", "Covered parking", i % 2 ? "Balcony" : "Built-in wardrobes", i % 3 ? "Kids' play area" : "Co-working lounge"],
    furnished: i % 3 === 0,
    ...extra,
    ownerId: OWNERS[id],
    x: Math.min(97, Math.max(3, c.x + (jitter(i + 1) - 0.5) * 6)),
    y: Math.min(97, Math.max(3, c.y + (jitter(i + 7) - 0.5) * 6)),
  };
});

export const propertyById = (id?: string) => PROPERTIES.find((p) => p.id === id);
