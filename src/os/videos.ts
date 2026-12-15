/*
 * Real footage from Pexels (pexels.com/license: free to use, commercial use allowed, no attribution required,
 * credited here and in docs/MEDIA-CREDITS.md). Every moving picture in Amlak OS is original footage streamed from
 * the Pexels CDN, with the clip's own still frame as the poster. Nothing is rendered from photographs.
 */

export type ClipKey =
  | "hero" | "skyline" | "jbr" | "sunset" | "shore" | "creek" | "villa"
  | "p-marina" | "p-sunset" | "p-downtown" | "p-palm" | "p-interior" | "p-keys" | "p-yachts" | "p-sunrise" | "p-couple"
  | "p-apartment" | "p-oceanroom" | "p-jvc" | "p-burj" | "p-marina-day" | "p-waterfront" | "p-drive" | "p-viewing" | "p-handover" | "p-family" | "p-living"
  | "c-axcapital" | "c-farooq" | "c-fam" | "c-dao" | "c-transfer" | "c-dgs";

export interface Clip { id: number; src: string; poster: string; by: string; title: string; portrait?: boolean; /** A creator's own reel with its original sound, hosted with the app (not Pexels). */ creator?: boolean }

const F = (id: number, file: string) => `https://videos.pexels.com/video-files/${id}/${file}`;
const I = (id: number, name: string, w = 1280) => `https://images.pexels.com/videos/${id}/${name}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

/* Creators' reels, shared by the team for the demo with their original sound. Transcoded to H.264 and AAC with fast start
   (public/media/reels). Credits: AX CAPITAL Real Estate, Farooq Syed, Firas Al Msaddi (fäm Properties), DAO Proptech,
   DGS Real Estate Dubai; the transfer explainer's original creator is still to be confirmed. */
const R = (file: string) => `${import.meta.env.BASE_URL}media/reels/${file}`;
export const CLIPS: Record<ClipKey, Clip> = {
  hero: { id: 30481176, src: F(30481176, "13061085_1920_1080_30fps.mp4"), poster: I(30481176, "pexels-photo-30481176"), by: "Nelemson G", title: "Aerial view of Dubai Marina" },
  skyline: { id: 35046256, src: F(35046256, "14845836_1920_1080_30fps.mp4"), poster: I(35046256, "downtown-dubai-dubai-dubai-skyline-dubai-tourism-35046256"), by: "Jude Ferns", title: "Dubai skyline with the Museum of the Future" },
  jbr: { id: 28370729, src: F(28370729, "12368544_1920_1080_30fps.mp4"), poster: I(28370729, "ain-dubai-beach-dubai-jbr-28370729"), by: "Abid Ali", title: "Jumeirah Beach Residence" },
  sunset: { id: 15897486, src: F(15897486, "15897486-uhd_2560_1440_24fps.mp4"), poster: I(15897486, "automobiles-big-city-dubai-uae-15897486"), by: "Matheus De Moraes Gugelmim", title: "Sheikh Zayed Road at sunset" },
  shore: { id: 10567969, src: F(10567969, "10567969-hd_2560_1440_30fps.mp4"), poster: I(10567969, "beach-city-dubai-uae-10567969"), by: "Atif Dar", title: "Dubai Marina from the sea" },
  creek: { id: 9740288, src: F(9740288, "9740288-uhd_2560_1440_30fps.mp4"), poster: I(9740288, "pexels-photo-9740288"), by: "Atif Dar", title: "Dubai skyline across the water at sunset" },
  "p-marina": { id: 29758713, src: F(29758713, "12789429_1080_1920_30fps.mp4"), poster: I(29758713, "dubai-dubai-marina-dubai-uae-uae-29758713", 720), by: "Nelemson G", title: "Dubai Marina towers", portrait: true },
  "p-sunset": { id: 29586631, src: F(29586631, "12734835_1080_1920_30fps.mp4"), poster: I(29586631, "32k-wallpaper-4-k-wallpaper-4k-drone-abstract-sky-29586631", 720), by: "falah al hamondi", title: "Dubai Marina at sunset", portrait: true },
  "p-downtown": { id: 32200851, src: F(32200851, "13733186_1080_1920_30fps.mp4"), poster: I(32200851, "burj-khalifa-city-lights-cityscape-downtown-dubai-32200851", 720), by: "Nelemson G", title: "Downtown Dubai", portrait: true },
  "p-palm": { id: 35355476, src: F(35355476, "14979334_1440_2560_30fps.mp4"), poster: I(35355476, "2025-2025-travel-2026-2026-wallpaper-35355476", 720), by: "A R", title: "Dubai Marina and Palm Jumeirah", portrait: true },
  "p-interior": { id: 37252342, src: F(37252342, "15781362_1440_2560_60fps.mp4"), poster: I(37252342, "pexels-photo-37252342", 720), by: "Misbaa eri", title: "Modern apartment interior", portrait: true },
  "p-keys": { id: 7817154, src: F(7817154, "7817154-hd_1080_1920_25fps.mp4"), poster: I(7817154, "access-adult-barber-blur-7817154", 720), by: "Pavel Danilyuk", title: "Keys handed to new owners", portrait: true },
  "p-yachts": { id: 31873248, src: F(31873248, "13576999_1440_2560_60fps.mp4"), poster: I(31873248, "aerial-boats-city-lights-cityscape-31873248", 720), by: "Nelemson G", title: "Dubai Marina waterfront", portrait: true },
  "p-sunrise": { id: 33335887, src: F(33335887, "14194464_1440_2560_30fps.mp4"), poster: I(33335887, "beautiful-sunrise-burj-khalifa-city-sunset-creative-photography-ideas-33335887", 720), by: "Irshad Ahmad", title: "Burj Khalifa at sunrise", portrait: true },
  "p-couple": { id: 7646762, src: F(7646762, "7646762-uhd_1440_2560_25fps.mp4"), poster: I(7646762, "adult-art-battle-business-7646762", 720), by: "Alena Darmel", title: "A couple receiving their keys", portrait: true },
  // Added 15 Dec 2026: more original footage for reels, stories and the site.
  "p-apartment": { id: 34593442, src: F(34593442, "14659046_1440_2562_60fps.mp4"), poster: I(34593442, "aesthetic-aesthetic-interior-artistic-interior-building-aesthetics-34593442", 720), by: "Wilfred Panakkal", title: "Modern Dubai apartment with a skyline view", portrait: true },
  "p-oceanroom": { id: 35311246, src: F(35311246, "14960671_1440_2560_30fps.mp4"), poster: I(35311246, "pexels-photo-35311246", 720), by: "Misbaa eri", title: "Bedroom with a sea view", portrait: true },
  "p-jvc": { id: 27609025, src: F(27609025, "12185081_1440_2560_60fps.mp4"), poster: I(27609025, "dubai-27609025", 720), by: "Abid Ali", title: "Tower in Jumeirah Village Circle", portrait: true },
  "p-burj": { id: 26804170, src: F(26804170, "12010376_1440_2560_30fps.mp4"), poster: I(26804170, "buildings-burj-khalifa-dubai-sky-26804170", 720), by: "Hom Patel", title: "Burj Khalifa and Downtown from the air", portrait: true },
  "p-marina-day": { id: 35486126, src: F(35486126, "15033218_1440_2560_30fps.mp4"), poster: I(35486126, "aesthetic-cityscape-blue-sky-calm-city-cinematic-city-35486126", 720), by: "Nelemson G", title: "Dubai Marina by day", portrait: true },
  "p-waterfront": { id: 35791083, src: F(35791083, "15174108_1440_2560_30fps.mp4"), poster: I(35791083, "architecture-blue-sky-boats-calm-water-35791083", 720), by: "Nelemson G", title: "Marina waterfront and yachts", portrait: true },
  "p-drive": { id: 18316572, src: F(18316572, "18316572-hd_1080_1920_30fps.mp4"), poster: I(18316572, "dubai-streets-18316572", 720), by: "Tom Shutkin", title: "Driving on Sheikh Zayed Road", portrait: true },
  "p-viewing": { id: 8814190, src: F(8814190, "8814190-uhd_1440_2560_25fps.mp4"), poster: I(8814190, "pexels-photo-8814190", 720), by: "Kampus Production", title: "An agent showing a home", portrait: true },
  "p-handover": { id: 7817162, src: F(7817162, "7817162-hd_1080_1920_25fps.mp4"), poster: I(7817162, "adult-art-buying-a-house-child-7817162", 720), by: "Pavel Danilyuk", title: "Keys handed to a new owner", portrait: true },
  "p-family": { id: 7646363, src: F(7646363, "7646363-uhd_1440_2560_25fps.mp4"), poster: I(7646363, "adult-business-buying-a-house-child-7646363", 720), by: "Alena Darmel", title: "A family viewing a new home", portrait: true },
  "p-living": { id: 37674127, src: F(37674127, "15971334_1080_1920_60fps.mp4"), poster: I(37674127, "apartment-luxury-apartment-37674127", 720), by: "Sajjad Hossen", title: "Living room and lighting", portrait: true },
  villa: { id: 36473810, src: F(36473810, "15466371_2560_1440_30fps.mp4"), poster: I(36473810, "bali-style-villa-dream-villa-holiday-villa-luxury-home-villa-36473810"), by: "Astrella Visuals", title: "Villa with a pool" },
  // Creators' reels (see the note above).
  "c-axcapital": { id: 0, src: R("axcapital-career.mp4"), poster: R("axcapital-career.webp"), by: "AX CAPITAL Real Estate", title: "A high-income career shift", portrait: true, creator: true },
  "c-farooq": { id: 0, src: R("farooq-villa.mp4"), poster: R("farooq-villa.webp"), by: "Farooq Syed", title: "A glimpse of a Dubai villa", portrait: true, creator: true },
  "c-fam": { id: 0, src: R("fam-villa101.mp4"), poster: R("fam-villa101.webp"), by: "Firas Al Msaddi", title: "Villa 101, Nordic by fäm", portrait: true, creator: true },
  "c-dao": { id: 0, src: R("dao-serene-heights.mp4"), poster: R("dao-serene-heights.webp"), by: "DAO Proptech", title: "Serene Heights, Nathiagali", portrait: true, creator: true },
  "c-transfer": { id: 0, src: R("transfer-explained.mp4"), poster: R("transfer-explained.webp"), by: "Original creator to be credited", title: "Your first transfer in Dubai", portrait: true, creator: true },
  "c-dgs": { id: 0, src: R("dgs-branded.mp4"), poster: R("dgs-branded.webp"), by: "DGS Real Estate Dubai", title: "A branded community in Dubai", portrait: true, creator: true },
};

export const clip = (k: ClipKey) => CLIPS[k];
export const pexelsPage = (c: Clip) => `https://www.pexels.com/video/${c.id}/`;
