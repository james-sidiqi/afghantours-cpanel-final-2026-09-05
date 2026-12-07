import raw from '../../data/locations.csv?raw';
import { parseCSV } from './csv';

const entries = {
  SPBB: { province: 'Kandahar', country: 'Pakistan', counterpart: 'Chaman', alt: 'The ochre Friendship Gate with blue tilework at Spin Boldak', width: 1536, height: 1024 },
  ISQB: { province: 'Herat', country: 'Iran', counterpart: 'Dogharoun', alt: 'The blue welcome sign and Iranian flag at Islam Qala', width: 1536, height: 599 },
  TRKB: { province: 'Nangarhar', country: 'Pakistan', counterpart: 'Torkham', alt: 'The Torkham gate and the surrounding mountains', width: 1672, height: 941 },
  SKBB: { province: 'Kunduz', country: 'Tajikistan', counterpart: 'Panji Poyon', alt: 'Blue welcome sign above the Sher Khan Bandar border gate', width: 1536, height: 1024 },
} as const;

const locations = new Map(parseCSV(raw)
  .filter(row => row.type === 'border_crossing').map(row => [row.location_code, row]));

export const borderCrossings = Object.entries(entries).map(([code, details]) => {
  const row = locations.get(code);
  if (!row || !row.slug || !row.latitude || !row.longitude) throw new Error(`Missing border crossing reference: ${code}`);
  const latitude = Number(row.latitude), longitude = Number(row.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error(`Invalid border coordinates: ${code}`);
  return {
    ...details, code, name: row.name, slug: row.slug, latitude, longitude,
    url: `/border-crossings/${row.slug}/`,
    image: `/assets/images/border-crossings/${row.slug}.webp`,
  };
});

export const borderCrossingsByCode = new Map(borderCrossings.map(entry => [entry.code, entry]));
