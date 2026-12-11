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
  {
    slug: 'grapheneos-phones',
    name: 'GrapheneOS Phones',
    nameTranslationKey: 'grapheneShop',
    city: 'Dornbirn',
    country: 'Österreich',
    image: '/images/grapheneos-short-thumb.jpg',
    placeholder: true,
    video: '/videos/grapheneos-shop.mp4',
    youtubeShort: '4NPKSs7-kfI',
    description: 'Custom Firmware für dein Android-Handy — z. B. GrapheneOS. Wir flashen dein eigenes Telefon: keine Google-Trackings, kein Bloatware. Freiheit in deiner Tasche.',
    customLayout: 'grapheneos-phones',
  },
];

export function getShopBySlug(slug) {
  return shops.find(s => s.slug === slug);
}
