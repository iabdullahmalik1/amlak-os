/*
 * Real footage from Pexels (pexels.com/license: free to use, commercial use allowed, no attribution required,
 * credited here and in docs/MEDIA-CREDITS.md). Each clip streams from the Pexels CDN; if that address cannot be
 * reached, the player falls back to the clip rendered from Amlak's own photos in public/video.
 */

export type ClipKey =
  | "hero" | "skyline" | "jbr" | "sunset" | "shore" | "creek"
  | "p-marina" | "p-sunset" | "p-downtown" | "p-palm" | "p-interior" | "p-keys" | "p-yachts" | "p-sunrise" | "p-couple";

export interface Clip { id: number; src: string; poster: string; local: string; by: string; title: string; portrait?: boolean }

const F = (id: number, file: string) => `https://videos.pexels.com/video-files/${id}/${file}`;
const I = (id: number, name: string, w = 1280) => `https://images.pexels.com/videos/${id}/${name}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const CLIPS: Record<ClipKey, Clip> = {
  hero: { id: 30481176, src: F(30481176, "13061085_1920_1080_30fps.mp4"), poster: I(30481176, "pexels-photo-30481176"), local: "dubai-hero", by: "Nelemson G", title: "Aerial view of Dubai Marina" },
  skyline: { id: 35046256, src: F(35046256, "14845836_1920_1080_30fps.mp4"), poster: I(35046256, "downtown-dubai-dubai-dubai-skyline-dubai-tourism-35046256"), local: "reel-downtown", by: "Jude Ferns", title: "Dubai skyline with the Museum of the Future" },
  jbr: { id: 28370729, src: F(28370729, "12368544_1920_1080_30fps.mp4"), poster: I(28370729, "ain-dubai-beach-dubai-jbr-28370729"), local: "reel-marina", by: "Abid Ali", title: "Jumeirah Beach Residence" },
  sunset: { id: 15897486, src: F(15897486, "15897486-uhd_2560_1440_24fps.mp4"), poster: I(15897486, "automobiles-big-city-dubai-uae-15897486"), local: "reel-tower", by: "Matheus De Moraes Gugelmim", title: "Sheikh Zayed Road at sunset" },
  shore: { id: 10567969, src: F(10567969, "10567969-hd_2560_1440_30fps.mp4"), poster: I(10567969, "beach-city-dubai-uae-10567969"), local: "reel-skyrise", by: "Atif Dar", title: "Dubai Marina from the sea" },
  creek: { id: 9740288, src: F(9740288, "9740288-uhd_2560_1440_30fps.mp4"), poster: I(9740288, "pexels-photo-9740288"), local: "reel-cover", by: "Atif Dar", title: "Dubai skyline across the water at sunset" },
  "p-marina": { id: 29758713, src: F(29758713, "12789429_1080_1920_30fps.mp4"), poster: I(29758713, "dubai-dubai-marina-dubai-uae-uae-29758713", 720), local: "reel-marina", by: "Nelemson G", title: "Dubai Marina towers", portrait: true },
  "p-sunset": { id: 29586631, src: F(29586631, "12734835_1080_1920_30fps.mp4"), poster: I(29586631, "32k-wallpaper-4-k-wallpaper-4k-drone-abstract-sky-29586631", 720), local: "reel-skyrise", by: "falah al hamondi", title: "Dubai Marina at sunset", portrait: true },
  "p-downtown": { id: 32200851, src: F(32200851, "13733186_1080_1920_30fps.mp4"), poster: I(32200851, "burj-khalifa-city-lights-cityscape-downtown-dubai-32200851", 720), local: "reel-downtown", by: "Nelemson G", title: "Downtown Dubai", portrait: true },
  "p-palm": { id: 35355476, src: F(35355476, "14979334_1440_2560_30fps.mp4"), poster: I(35355476, "2025-2025-travel-2026-2026-wallpaper-35355476", 720), local: "reel-tower", by: "A R", title: "Dubai Marina and Palm Jumeirah", portrait: true },
  "p-interior": { id: 37252342, src: F(37252342, "15781362_1440_2560_60fps.mp4"), poster: I(37252342, "pexels-photo-37252342", 720), local: "reel-interior", by: "Misbaa eri", title: "Modern apartment interior", portrait: true },
  "p-keys": { id: 7817154, src: F(7817154, "7817154-hd_1080_1920_25fps.mp4"), poster: I(7817154, "access-adult-barber-blur-7817154", 720), local: "reel-cover", by: "Pavel Danilyuk", title: "Keys handed to new owners", portrait: true },
  "p-yachts": { id: 31873248, src: F(31873248, "13576999_1440_2560_60fps.mp4"), poster: I(31873248, "aerial-boats-city-lights-cityscape-31873248", 720), local: "reel-marina", by: "Nelemson G", title: "Dubai Marina waterfront", portrait: true },
  "p-sunrise": { id: 33335887, src: F(33335887, "14194464_1440_2560_30fps.mp4"), poster: I(33335887, "beautiful-sunrise-burj-khalifa-city-sunset-creative-photography-ideas-33335887", 720), local: "reel-skyrise", by: "Irshad Ahmad", title: "Burj Khalifa at sunrise", portrait: true },
  "p-couple": { id: 7646762, src: F(7646762, "7646762-uhd_1440_2560_25fps.mp4"), poster: I(7646762, "adult-art-battle-business-7646762", 720), local: "reel-interior", by: "Alena Darmel", title: "A couple receiving their keys", portrait: true },
};

export const clip = (k: ClipKey) => CLIPS[k];
export const pexelsPage = (c: Clip) => `https://www.pexels.com/video/${c.id}/`;
