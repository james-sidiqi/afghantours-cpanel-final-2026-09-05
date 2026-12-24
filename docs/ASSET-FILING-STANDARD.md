# AfghanTours public asset filing standard

One canonical file per distinct photo/encoding. Keep real high-resolution hero and small thumbnail variants, with meaningful differences in size or crop. Use category/entity folders, hero.webp, thumb.webp, gallery/gallery-NN.webp, and sizes/ for responsive variants.
No duplicate flat gallery files, copies in map directory, or new singular/plural parallel categories. Use canonical public URLs in catalogs and page components. Originals, rejected photographs and historical backups are private. Preserve owner photo locks. Build guards forbid new duplicate files and restored rejected photos.
Legacy role-specific or cross-entity paths that are necessary in source discovery are deduplicated in dist after byte equality and reference rewrite. Remove explicit stale release paths during authorized deployment.
