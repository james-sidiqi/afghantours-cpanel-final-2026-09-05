import { existsSync } from 'node:fs';
import raw from '../../data/locations.csv?raw';
import { parseCSV } from './csv';

type CrossingDetails = {
  province: string;
  country: string;
  counterpart: string;
  onward: string;
  direction: string;
  context: string;
  photo?: { alt: string; width: number; height: number };
  locationPending?: boolean;
};

// The catalog supplies the reviewed public reference coordinates. The country
// and counterpart descriptions are geographic context, not status reports
// (UN ESCAP EATL Phase II, p. 518; UN in-house study, Annex I; 2021 AP Migration
// Data Report, fig. 32). No live access, travel-time, or passenger service claims.
const entries: Record<string, CrossingDetails> = {
  TRKB: { province: 'Nangarhar', country: 'Pakistan', counterpart: 'Torkham', onward: 'Jalalabad', direction: 'Eastern Afghanistan', context: 'Torkham sits on the eastern frontier in Nangarhar. If this crossing is available for your travel documents and dates, plan onward movement toward Jalalabad with our team.', photo: { alt: 'The Torkham gate and the surrounding mountains', width: 1672, height: 941 } },
  SPBB: { province: 'Kandahar', country: 'Pakistan', counterpart: 'Chaman', onward: 'Kandahar', direction: 'Southern Afghanistan', context: 'Spin Boldak–Wesh is on the southern border opposite Chaman. Arrange the Afghan-side collection and onward journey to Kandahar separately from any travel on the Pakistan side.', photo: { alt: 'The ochre Friendship Gate with blue tilework at Spin Boldak', width: 1536, height: 1024 } },
  ISQB: { province: 'Herat', country: 'Iran', counterpart: 'Dogharoun', onward: 'Herat', direction: 'Western Afghanistan', context: 'Islam Qala is a gateway in western Herat province, opposite Dogharoun in Iran. If you are planning a land arrival instead of a Kabul flight, coordinate onward transport and the first overnight stop in advance.', photo: { alt: 'The blue welcome sign and Iranian flag at Islam Qala', width: 1536, height: 599 } },
  TGRB: { province: 'Herat', country: 'Turkmenistan', counterpart: 'Serhetabat', onward: 'Herat', direction: 'Western Afghanistan', context: 'Torghundi is on the Turkmenistan frontier in Herat province. The presence of a border or freight facility does not establish that passenger entry is available; confirm the exact crossing and your eligibility first.', photo: { alt: 'The entrance at Torghundi Crossing', width: 1536, height: 1152 } },
  GHKB: { province: 'Khost', country: 'Pakistan', counterpart: 'Ghulam Khan, North Waziristan', onward: 'Khost', direction: 'Southeastern Afghanistan', context: 'Ghulam Khan lies on the frontier with Pakistan in the Gurbuz district of Khost province. Discuss any proposed land arrival and onward travel with our team only after the authorities confirm your eligibility and crossing access. The exact reference point is awaiting verification.', locationPending: true, photo: { alt: 'Reference photograph of the road at Ghulam Khan Crossing', width: 1310, height: 736 } },
  AQNB: { province: 'Faryab', country: 'Turkmenistan', counterpart: 'Imam Nazar', onward: 'Faryab and the northern hubs', direction: 'Northern Afghanistan', context: 'Aqina lies on the northern border in Faryab province. This is a geographic reference for a potential overland itinerary, not a confirmed passenger entry point. Discuss the proposed onward route with our team.', photo: { alt: 'The Afghanistan gateway at Aqina Crossing', width: 1392, height: 736 } },
  HRTB: { province: 'Balkh', country: 'Uzbekistan', counterpart: 'Termez', onward: 'Mazar-e-Sharif', direction: 'Northern Afghanistan', context: 'Hairatan is the Afghan-side gateway toward Termez, across the Amu Darya. Our team can discuss onward transport toward Mazar-e-Sharif after the crossing and passenger access have been independently confirmed.' },
  SKBB: { province: 'Kunduz', country: 'Tajikistan', counterpart: 'Panji Poyon', onward: 'Kunduz', direction: 'Northern Afghanistan', context: 'Sher Khan Bandar connects the Kunduz border area with Panji Poyon in Tajikistan. For a proposed overland arrival, verify entry arrangements on both sides, then coordinate onward travel toward Kunduz.', photo: { alt: 'Blue welcome sign above the Sher Khan Bandar border gate', width: 1536, height: 1024 } },
  ISKB: { province: 'Badakhshan', country: 'Tajikistan', counterpart: 'Ishkashim', onward: 'Ishkashim and Faizabad', direction: 'Northeastern Afghanistan', context: 'The Ishkashim crossing is in Badakhshan on the Tajikistan frontier. Confirm the current status and any local access requirements separately from an onward Wakhan itinerary; seasonal travel conditions also matter.' },
};

const locations = new Map(parseCSV(raw)
  .filter(row => row.type === 'border_crossing').map(row => [row.location_code, row]));

export const borderCrossings = Object.entries(entries).map(([code, details]) => {
  const row = locations.get(code);
  if (!row || !row.slug) throw new Error(`Missing border crossing record: ${code}`);
  const latitude = row.latitude ? Number(row.latitude) : null;
  const longitude = row.longitude ? Number(row.longitude) : null;
  const mapAvailable = latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude);
  if (!mapAvailable && !details.locationPending) throw new Error(`Missing reviewed border reference: ${code}`);
  const candidateImage = `/assets/images/border-crossings/${row.slug}.webp`;
  // Owner-supplied review photos are optional until rights have been confirmed.
  // A missing asset must render the geographic reference panel, never a broken image.
  const image = details.photo && existsSync('public' + candidateImage) ? candidateImage : null;
  return {
    ...details, code, name: row.name, slug: row.slug, latitude, longitude, mapAvailable,
    provinceCode: row.parent_code, url: `/border-crossings/${row.slug}/`,
    image,
  };
});

export const borderCrossingsByCode = new Map(borderCrossings.map(entry => [entry.code, entry]));
