// Original AfghanTours icon artwork, drawn to match the existing teal-and-gold activity pins.
import sharp from 'sharp';
import fs from 'node:fs';
const p='public/assets/map-icons/';
const icons={
 'culinary-dining':'<path d="M16 23v12m-3-12v6q3 4 6 0v-6m-3 12v7M31 23q-5 6 0 12v7M31 23v12"/><ellipse cx="24" cy="32" rx="7" ry="9"/>',
 'culinary-experiences':'<path d="M12 34h24l-3 5H15zM15 33q0-10 9-10t9 10M24 23v-3M21 20h6M10 42h28"/>',
 'culinary-dishes':'<ellipse cx="24" cy="33" rx="14" ry="8"/><path d="M14 31q10-12 20 0M20 26l2-5m4 5 3-6m1 10 5-3M16 36h16"/>',
 'culinary-produce':'<path d="M10 31h28l-4 12H14zm6 1 3 10m5-10v10m8-10-3 10M16 30q-4-10 5-10 4 0 4 7M26 29q-2-9 6-9 5 0 2 10M24 22q-3-8 4-10"/>',
 'cultural-carpet':'<path d="M11 22h26v20H11zM14 25h20v14H14zM24 25l8 7-8 7-8-7zM24 29l3 3-3 3-3-3zM13 18v4m7-4v4m8-4v4m7-4v4M13 42v4m7-4v4m8-4v4m7-4v4"/>',
 'cultural-clothing':'<path d="M17 20l7 4 7-4 11 9-6 8-5-4v12H17V33l-5 4-6-8zM24 24v9M20 27l4 4 4-4M19 40h10"/>',
 'cultural-pottery':'<path d="M19 19h10l-2 8q12 7 5 16H16q-7-9 5-16zM18 20h12M15 35q9 5 18 0M16 40h16"/>',
 'cultural-glass':'<path d="M14 19h20l-4 13q-2 5-6 5t-6-5zM24 37v6M17 44h14M18 23l3 8M31 19l5-7M35 12l5 1"/>',
 'cultural-kite':'<path d="M24 16 39 30 24 42 9 30zM24 16v26M9 30h30M24 42q10 4 0 8M28 45l7-1m-7 1 3 4"/>',
 'cultural-kuchi':'<path d="M5 42 23 18 43 42zM23 18v24M23 29l11 13M12 42l11-13M6 45h37M7 32l5-7m23 1 5 7"/>',
};
for(const [name,art] of Object.entries(icons)){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="124" viewBox="0 0 48 60"><path d="M24 58C19 51 2 37 2 23a22 22 0 0 1 44 0c0 14-17 28-22 35Z" fill="#16453d" stroke="#d6a548" stroke-width="2"/><path d="m7 17 9-9 8 7 7-9 10 11" fill="none" stroke="#f7e8c2" stroke-width="1.5" stroke-linejoin="round"/><g stroke="#f7e8c2" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none">${art}</g></svg>`;
 await sharp(Buffer.from(svg)).webp({lossless:true}).toFile(p+'experience-'+name+'.webp');
}
