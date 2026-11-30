/** Photography. Property photos come from Unsplash (free licence); local files are the fallback. */

const U = (id: string) => `https://images.unsplash.com/photo-${id}`;

export const PHOTOS = {
  // Dubai exteriors and skylines
  c1: U("1544092683-c0c9ebb368e5"), c2: U("1698948684109-01de0994a832"), c3: U("1582120042072-d01e2fc8f3ea"),
  c4: U("1468824357306-a439d58ccb1c"), c5: U("1626227187853-6e334338e437"), c6: U("1617449512807-7401d38e5c29"),
  c7: U("1743819464838-ead29229489e"), c8: U("1640877268187-2fa6b2ed7a5f"), c9: U("1600450575743-43793ba079d3"),
  c10: U("1682410601760-6372fd33ad2b"), c11: U("1745750434535-5943ef2fd31a"), c12: U("1721977568971-f07e1aa58cf9"),
  c13: U("1722502831677-74729ac2eb78"), c14: U("1546412414-c2658fffe7d9"), c15: U("1524234599372-a5bd0194758d"),
  // interiors
  i1: U("1680416124510-5eae1beca412"), i2: U("1512914890251-2f96a9b0bbe2"), i3: U("1768144092684-c1a5dd6c7aad"),
  i4: U("1638454668466-e8dbd5462f20"), i5: U("1741764014072-68953e93cd48"), i6: U("1663811397207-418a92396ad5"),
  i7: U("1738168273959-952fdc961991"), i8: U("1628592102751-ba83b0314276"), i9: U("1758448511322-8bfc73daf606"),
  i10: U("1611094016919-36b65678f3d6"), i11: U("1738168246881-40f35f8aba0a"), i12: U("1713832139688-79676097edde"),
  i13: U("1715985160053-d339e8b6eb94"), i14: U("1738168279272-c08d6dd22002"), i15: U("1757924461488-ef9ad0670978"),
  // villas
  v1: U("1670589953882-b94c9cb380f5"), v2: U("1512917774080-9991f1c4c750"), v3: U("1544984243-ec57ea16fe25"),
  v4: U("1692736933760-8a8a9b8c1b6f"), v5: U("1582268611958-ebfd161ef9cf"), v6: U("1600596542815-ffad4c1539a9"),
  v7: U("1613152184920-bc1c4ab7fd1d"), v8: U("1613977257363-707ba9348227"), v9: U("1717356280846-eaef82389e30"),
  v10: U("1613977257365-aaae5a9817ff"), v11: U("1580587771525-78b9dba3b914"), v12: U("1613977257592-4871e5fcd7c4"),
  v13: U("1602343168117-bb8ffe3e2e9f"), v14: U("1599777560450-e462cffc5368"), v15: U("1613490493576-7fde63acd811"),
} as const;

export type PhotoKey = keyof typeof PHOTOS;

const LOCAL = ["marina-interior", "marina-cover", "marina-skyline", "bing-skyrise", "bing-burj", "tower-abstract"];

/** Sized URL for a photo key, or a local media file name. */
export function photo(key: string, w = 1200): string {
  if (key in PHOTOS) return `${PHOTOS[key as PhotoKey]}?auto=format&fit=crop&w=${w}&q=72`;
  return `${import.meta.env.BASE_URL}media/${key}.webp`;
}

/** A local photo picked by key so a failed remote image always has a stand-in. */
export function fallbackFor(key: string): string {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${import.meta.env.BASE_URL}media/${LOCAL[h % LOCAL.length]}.webp`;
}

export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, "")}`;
export const avatar = (file?: string) => (file ? asset(`people/${file}.webp`) : undefined);
export const logo = (file?: string) => (file ? asset(`logos/${file}${/\.(svg|png)$/.test(file) ? "" : ".png"}`) : undefined);
