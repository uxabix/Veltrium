-- Component pictures stay on the sites that host them. Packages without a found
-- picture have no image row. Battery pictures are unchanged.

DELETE FROM package_images
WHERE package_profile_id IN (SELECT id FROM package_profiles WHERE kind = 'component');

INSERT INTO package_images (package_profile_id, url, caption)
SELECT profile.id, image.url, image.caption
FROM package_profiles AS profile
JOIN (
  VALUES
    ('SOT-23', 'https://upload.wikimedia.org/wikipedia/commons/5/58/SOT23%2C346%2C323%2C416_voln%C3%BD_pohled.png', 'SOT-23 3D render'),
    ('SOT-323', 'https://upload.wikimedia.org/wikipedia/commons/5/58/SOT23%2C346%2C323%2C416_voln%C3%BD_pohled.png', 'SOT-323 3D render'),
    ('SOT-363', 'https://upload.wikimedia.org/wikipedia/commons/6/66/SOT457%2C363_voln%C3%BD_pohled.png', 'SOT-363 3D render'),
    ('SOT-89', 'https://upload.wikimedia.org/wikipedia/commons/c/ce/SOT89_voln%C3%BD_pohled.png', 'SOT-89 3D render'),
    ('SOT-223', 'https://upload.wikimedia.org/wikipedia/commons/7/73/SOT223_voln%C3%BD_pohled.png', 'SOT-223 3D render'),
    ('SOD-123', 'https://upload.wikimedia.org/wikipedia/commons/c/cc/SOD-123_500_mA_Schottky_diode.jpg', 'SOD-123 diode'),
    ('SMA (DO-214AC)', 'https://upload.wikimedia.org/wikipedia/commons/a/a4/SMA_-_Voln%C3%BD_pohled_shora.png', 'SMA 3D render'),
    ('SOIC-8', 'https://eesemi.com/pkg-soic.jpg', 'SOIC outline'),
    ('SOIC-14', 'https://eesemi.com/pkg-soic.jpg', 'SOIC outline'),
    ('SOIC-16', 'https://eesemi.com/pkg-soic.jpg', 'SOIC outline'),
    ('SOIC-28', 'https://eesemi.com/pkg-soic.jpg', 'SOIC outline'),
    ('MSOP-8', 'https://eesemi.com/pkg-msop.jpg', 'MSOP outline'),
    ('MSOP-10', 'https://eesemi.com/pkg-msop.jpg', 'MSOP outline'),
    ('SSOP-16', 'https://eesemi.com/pkg-ssop.jpg', 'SSOP outline'),
    ('SSOP-20', 'https://eesemi.com/pkg-ssop.jpg', 'SSOP outline'),
    ('TSSOP-8', 'https://eesemi.com/pkg-tssop.jpg', 'TSSOP outline'),
    ('TSSOP-14', 'https://eesemi.com/pkg-tssop.jpg', 'TSSOP outline'),
    ('TSSOP-16', 'https://eesemi.com/pkg-tssop.jpg', 'TSSOP outline'),
    ('HTSSOP-16', 'https://eesemi.com/pkg-tssop.jpg', 'TSSOP outline'),
    ('DIP-8', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('DIP-14', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('DIP-16', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('DIP-20', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('DIP-24', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('DIP-28', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('DIP-40', 'https://eesemi.com/pkg-pdip.jpg', 'DIP outline'),
    ('PDIP-14', 'https://eesemi.com/pkg-pdip.jpg', 'Plastic DIP outline'),
    ('PLCC-28', 'https://eesemi.com/pkg-plcc.jpg', 'PLCC outline'),
    ('PLCC-44', 'https://eesemi.com/pkg-plcc.jpg', 'PLCC outline'),
    ('PLCC-68', 'https://eesemi.com/pkg-plcc.jpg', 'PLCC outline'),
    ('QFN-16', 'https://eesemi.com/pkg-qfn.jpg', 'QFN outline'),
    ('QFN-20', 'https://eesemi.com/pkg-qfn.jpg', 'QFN outline'),
    ('QFN-24', 'https://eesemi.com/pkg-qfn.jpg', 'QFN outline'),
    ('QFN-32', 'https://eesemi.com/pkg-qfn.jpg', 'QFN outline'),
    ('QFN-48', 'https://eesemi.com/pkg-qfn.jpg', 'QFN outline'),
    ('QFN-64', 'https://eesemi.com/pkg-qfn.jpg', 'QFN outline'),
    ('DFN-8', 'https://eesemi.com/pkg-dfn.jpg', 'DFN outline'),
    ('TQFP-32', 'https://eesemi.com/pkg-tqfp.jpg', 'TQFP outline'),
    ('TQFP-44', 'https://eesemi.com/pkg-tqfp.jpg', 'TQFP outline'),
    ('TQFP-64', 'https://eesemi.com/pkg-tqfp.jpg', 'TQFP outline'),
    ('TQFP-100', 'https://eesemi.com/pkg-tqfp.jpg', 'TQFP outline'),
    ('LQFP-48', 'https://eesemi.com/pkg-lqfp.jpg', 'LQFP outline'),
    ('LQFP-64', 'https://eesemi.com/pkg-lqfp.jpg', 'LQFP outline'),
    ('LQFP-100', 'https://eesemi.com/pkg-lqfp.jpg', 'LQFP outline'),
    ('LQFP-144', 'https://eesemi.com/pkg-lqfp.jpg', 'LQFP outline'),
    ('TO-252', 'https://upload.wikimedia.org/wikipedia/commons/6/63/DPACK_voln%C3%BD_pohled.png', 'DPAK 3D render'),
    ('TO-263', 'https://eesemi.com/pkg-ddpak.jpg', 'D2PAK outline')
) AS image(name, url, caption)
  ON image.name = profile.name AND profile.kind = 'component';
