// Per-attraction presentation overrides (t271). Keep facts out of here; copy lives in src/content/attractions.
export type AttractionOverride = {
  seoTitle?: string;
  seoDescription?: string;
  ctaLabel?: string;
  heroLayout?: 'panorama';
  heroAlt?: string;
  panorama?: { src: string; caption: string; width: number; height: number };
  heroSrcset?: string;
  regionLabel?: string;
  categoryLabel?: string;
  secondaryCategory?: string;
  inquiryOnly?: boolean;
  bestTime?: string;
  seasonLabel?: string;
  hideDuration?: boolean;
  accessLabel?: string; // shown as 'Access: …' (not a fitness level)
  popupAbout?: string; // plain-text About copy for the card popup
  durationLabel?: string; // replaces visit length on page facts and cards
  facts?: { label: string; value: string }[]; // full facts-panel replacement
};

export const ATTRACTION_OVERRIDES: Record<string, AttractionOverride> = {
  'british-cemetery': { panorama: { src: '/assets/images/attractions/british-cemetery/gallery/memorial-wall.webp', caption: 'Memorial plaques at the British Cemetery, Sherpur', width: 1320, height: 438 } },
  'qargha-lake': { panorama: { src: '/assets/images/attractions/qargha-lake/gallery/gallery-05.webp', caption: 'Sunset over Qargha Lake', width: 2000, height: 459 } },
  'nuristan-national-park': {
    seoTitle: 'Nuristan National Park | Nature & Mountain Landscapes | AfghanTours',
    seoDescription: "Explore Nuristan National Park's forested mountains, river valleys, and natural landscapes. Plan a locally coordinated visit with AfghanTours.",
    ctaLabel: 'Ask About Visiting Nuristan',
    heroLayout: 'panorama',
    heroSrcset: '/assets/images/attractions/nuristan-national-park/sizes/hero-800w.webp 800w, /assets/images/attractions/nuristan-national-park/hero.webp 2172w',
    regionLabel: 'Eastern Afghanistan / Hindu Kush',
    categoryLabel: 'Nature & Wildlife',
    secondaryCategory: 'Mountain Landscapes',
    inquiryOnly: true,
    // James t273: seasonal wording; no fixed visit length.
    bestTime: 'Late spring to autumn (May–Oct)',
    seasonLabel: 'Late spring to autumn (May–Oct)',
    hideDuration: true,
  },
  // t276: replaces Bashgal Valley (301 from /attractions/bashgal-valley/).
  // Image is TEMPORARY (a2a23243); James's photo pending. To swap: replace
  // public/assets/images/attractions/nuristan-river-valleys-villages/hero.webp (+ its alt in imageAlts.ts).
  'nuristan-river-valleys-villages': {
    seoTitle: 'Nuristan River Valleys & Villages | AfghanTours',
    seoDescription: "Discover Nuristan's traditional wooden villages, mountain rivers, forested valleys, and distinctive architecture with AfghanTours.",
    ctaLabel: 'Explore Nuristan with AfghanTours',
    regionLabel: 'Eastern Afghanistan / Hindu Kush',
    categoryLabel: 'Culture & Heritage',
    secondaryCategory: 'Scenic Landscapes, Architecture, Nature',
    durationLabel: '4–8 hours',
    accessLabel: 'By arrangement',
    popupAbout: "Nuristan is home to some of Afghanistan's most distinctive mountain settlements. Villages cling to steep hillsides above rushing rivers, with traditional multi-story wooden and stone houses built into the terrain. Narrow pathways, terraced fields, forested slopes, and mountain streams create a remarkable landscape where architecture and nature are closely connected. Traveling through Nuristan's valleys offers an opportunity to appreciate the region's scenery, traditional craftsmanship, and the ways local communities have adapted to life in the Hindu Kush.",
    bestTime: 'May–October',
    seasonLabel: 'May–October',
    facts: [
      { label: 'Province', value: 'Nuristan' },
      { label: 'Region', value: 'Eastern Afghanistan / Hindu Kush' },
      { label: 'Category', value: 'Culture & Heritage · Scenic Landscapes, Architecture, Nature' },
      { label: 'Visit length', value: '4–8 hours (excludes travel to and from Nuristan)' },
      { label: 'Best time', value: 'May–October' },
      { label: 'Transport', value: 'Road' },
      { label: 'Access', value: 'By arrangement' },
    ],
  },
};
