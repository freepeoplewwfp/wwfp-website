export const shops = [
  {
    slug: 'woascht-wohl',
    name: 'WWFP Tradition & Brennerei',
    nameTranslationKey: 'woaschtWohl',
    city: 'Dornbirn',
    country: 'Österreich',
    image: '/images/woascht-wohl/IMG_20260819_152408.jpg',
    placeholder: true,
    video: '/videos/woascht-wohl-shop.mp4',
    youtubeShort: 'u0-kPH1wsso',
    description: 'Woascht Wohl — Handcrafted Spirits. Traditionelle Schnapsbrennerei aus Dornbirn, Österreich.',
  },
];

export function getShopBySlug(slug) {
  return shops.find(s => s.slug === slug);
}
