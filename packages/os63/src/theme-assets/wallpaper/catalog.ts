import type { WallpaperCategory, WallpaperConfig } from './types'

/**
 * Add wallpaper entries here.
 * The `src` field is a filename relative to the category folder.
 * Consuming apps resolve the full URL via `resolveWallpaperSrc`.
 */
export const WALLPAPER_CATALOG: WallpaperConfig[] = [
  // --- Abstract ---
  // Ours, drawn by scripts/wallpapers/daybreak.py. The first entry is the default.
  {
    id: 'abstract-daybreak',
    name: 'Daybreak',
    src: 'atom63-daybreak-light.webp',
    darkSrc: 'atom63-daybreak-dark.webp',
    category: 'abstract',
    tone: 'cool',
  },
  {
    id: 'abstract-aperture',
    name: 'Aperture',
    src: 'aperture-vintage-NrAvSjyW3D4-unsplash.webp',
    category: 'abstract',
    tone: 'warm',
  },
  {
    id: 'abstract-korpa',
    name: 'Lava',
    src: 'jr-korpa-k9TDpGMDavs-unsplash.webp',
    category: 'abstract',
    tone: 'warm',
  },
  {
    id: 'abstract-martz',
    name: 'Fluid',
    src: 'martin-martz-W0NRebXbsjM-unsplash.webp',
    category: 'abstract',
    tone: 'cool',
  },
  {
    id: 'abstract-berg',
    name: 'Silk',
    src: 'maxim-berg-ANuuRuCRRAc-unsplash.webp',
    category: 'abstract',
    tone: 'neutral',
  },
  {
    id: 'abstract-fakurian-1',
    name: 'Swirl',
    src: 'milad-fakurian-4x3jVxe0PiM-unsplash.webp',
    category: 'abstract',
    tone: 'vibrant',
  },
  {
    id: 'abstract-fakurian-2',
    name: 'Glow',
    src: 'milad-fakurian-E8Ufcyxz514-unsplash.webp',
    category: 'abstract',
    tone: 'warm',
  },
  {
    id: 'abstract-czerwinski-1',
    name: 'Ripple',
    src: 'pawel-czerwinski-ERcQ81KaX9g-unsplash (1).webp',
    category: 'abstract',
    tone: 'cool',
  },
  {
    id: 'abstract-czerwinski-2',
    name: 'Gradient',
    src: 'pawel-czerwinski-FAlYVtV1kRg-unsplash.webp',
    category: 'abstract',
    tone: 'vibrant',
  },
  {
    id: 'abstract-czerwinski-3',
    name: 'Marble',
    src: 'pawel-czerwinski-tMbQpdguDVQ-unsplash.webp',
    category: 'abstract',
    tone: 'cool',
  },

  // --- Floral ---
  {
    id: 'floral-humphries',
    name: 'Peony',
    src: 'amy-humphries-S5wUMrXdq1M-unsplash.webp',
    category: 'floral',
    tone: 'warm',
  },
  {
    id: 'floral-delanoix',
    name: 'Sunflower',
    src: 'anthony-delanoix-urUdKCxsTUI-unsplash.webp',
    category: 'floral',
    tone: 'warm',
  },
  {
    id: 'floral-gorlee',
    name: 'Bouquet',
    src: 'esther-gorlee--uGmFjqkHFU-unsplash.webp',
    category: 'floral',
    tone: 'vibrant',
  },
  {
    id: 'floral-henderson',
    name: 'Rose',
    src: 'micheile-henderson-ROsXqvRzhiQ-unsplash.webp',
    category: 'floral',
    tone: 'warm',
  },
  {
    id: 'floral-leko',
    name: 'Bloom',
    src: 'niksa-leko-RkNClZYKvGM-unsplash.webp',
    category: 'floral',
    tone: 'vibrant',
  },
  {
    id: 'floral-kadaksoo',
    name: 'Petal',
    src: 'oskar-kadaksoo-E8nD9oBGIkk-unsplash.webp',
    category: 'floral',
    tone: 'warm',
  },
  {
    id: 'floral-bullan',
    name: 'Garden',
    src: 'pascal-bullan-MF2vao-A1TU-unsplash.webp',
    category: 'floral',
    tone: 'vibrant',
  },
  {
    id: 'floral-shmidt',
    name: 'Tulip',
    src: 'sergey-shmidt-koy6FlCCy5s-unsplash.webp',
    category: 'floral',
    tone: 'vibrant',
  },

  // --- Minimal ---
  {
    id: 'minimal-vandijk',
    name: 'Stone',
    src: 'david-van-dijk-3LTht2nxd34-unsplash.webp',
    category: 'minimal',
    tone: 'neutral',
  },
  {
    id: 'minimal-dziubak',
    name: 'Cloud',
    src: 'jakub-dziubak-XtUd5SiX464-unsplash.webp',
    category: 'minimal',
    tone: 'neutral',
  },
  {
    id: 'minimal-woblick',
    name: 'Drift',
    src: 'kevin-woblick-wun-rWHut60-unsplash.webp',
    category: 'minimal',
    tone: 'cool',
  },
  {
    id: 'minimal-leo',
    name: 'Mist',
    src: 'leo-l5o7DMdvnlM-unsplash.webp',
    category: 'minimal',
    tone: 'cool',
  },
  {
    id: 'minimal-martz',
    name: 'Haze',
    src: 'martin-martz-xjd0WUkltQo-unsplash.webp',
    category: 'minimal',
    tone: 'neutral',
  },
  {
    id: 'minimal-chatel',
    name: 'Sand',
    src: 'pierre-chatel-innocenti-pxoZSTdAzeU-unsplash.webp',
    category: 'minimal',
    tone: 'warm',
  },
  {
    id: 'minimal-dorweiler',
    name: 'Linen',
    src: 'sarah-dorweiler-x2Tmfd1-SgA-unsplash.webp',
    category: 'minimal',
    tone: 'neutral',
  },
  {
    id: 'minimal-webb',
    name: 'Grain',
    src: 'scott-webb-GQD3Av_9A88-unsplash.webp',
    category: 'minimal',
    tone: 'neutral',
  },
  {
    id: 'minimal-svenson',
    name: 'Frost',
    src: 'sebastian-svenson-35hyf3T1-14-unsplash.webp',
    category: 'minimal',
    tone: 'cool',
  },

  // --- Nature ---
  {
    id: 'nature-saha',
    name: 'Misty Hills',
    src: 'arindam-saha-PwzISwC2kLs-unsplash.webp',
    category: 'nature',
    tone: 'cool',
  },
  {
    id: 'nature-schwarz',
    name: 'Waterfall',
    src: 'daniel-j-schwarz-YipG-uV1wrg-unsplash.webp',
    category: 'nature',
    tone: 'cool',
  },
  {
    id: 'nature-ungaro',
    name: 'Coral Reef',
    src: 'francesco-ungaro-p3NOK6MhvKQ-unsplash.webp',
    category: 'nature',
    tone: 'vibrant',
  },
  {
    id: 'nature-montez',
    name: 'Desert Dusk',
    src: 'hannah-montez-05KFkDsxDjk-unsplash.webp',
    category: 'nature',
    tone: 'warm',
  },
  {
    id: 'nature-piwnicki',
    name: 'Twilight',
    src: 'marek-piwnicki-DgdJ_0us5SE-unsplash.webp',
    category: 'nature',
    tone: 'cool',
  },
  {
    id: 'nature-himi',
    name: 'Shore',
    src: 'nir-himi-A94bN7z4w0E-unsplash.webp',
    category: 'nature',
    tone: 'cool',
  },
  {
    id: 'nature-ismoilov',
    name: 'Meadow',
    src: 'otabek-ismoilov-mBhyvZJRMnk-unsplash.webp',
    category: 'nature',
    tone: 'vibrant',
  },
  {
    id: 'nature-pineda',
    name: 'Tropical',
    src: 'tristan-pineda-v2f2l0MVHdk-unsplash.webp',
    category: 'nature',
    tone: 'vibrant',
  },
  {
    id: 'nature-solomon',
    name: 'Golden Hour',
    src: 'vincentiu-solomon-Z4wF0h47fy8-unsplash.webp',
    category: 'nature',
    tone: 'warm',
  },

  // --- Space ---
  {
    id: 'space-boliviainteligente',
    name: 'Nebula',
    src: 'boliviainteligente-ry7YdbD5gIA-unsplash.webp',
    category: 'space',
    tone: 'vibrant',
  },
  {
    id: 'space-ferla',
    name: 'Milky Way',
    src: 'guillermo-ferla-Oze6U2m1oYU-unsplash.webp',
    category: 'space',
    tone: 'cool',
  },
  {
    id: 'space-nasa-1',
    name: 'Earth',
    src: 'nasa-Yj1M5riCKk4-unsplash.webp',
    category: 'space',
    tone: 'cool',
  },
  {
    id: 'space-nasa-2',
    name: 'Orbit',
    src: 'nasa-yZygONrUBe8-unsplash.webp',
    category: 'space',
    tone: 'cool',
  },
  {
    id: 'space-spacex',
    name: 'Launch',
    src: 'spacex--p-KCm6xB9I-unsplash.webp',
    category: 'space',
    tone: 'monochrome',
  },
  {
    id: 'space-henry',
    name: 'Starfield',
    src: 'wallace-henry-AJZ_75RTpL0-unsplash.webp',
    category: 'space',
    tone: 'cool',
  },

  // --- Texture ---
  {
    id: 'texture-kovalev',
    name: 'Slate',
    src: 'alexander-kovalev-45RmFDUG-PE-unsplash.webp',
    category: 'texture',
    tone: 'neutral',
  },
  {
    id: 'texture-ridley',
    name: 'Weave',
    src: 'andrew-ridley-jR4Zf-riEjI-unsplash.webp',
    category: 'texture',
    tone: 'vibrant',
  },
  {
    id: 'texture-ilpadre',
    name: 'Concrete',
    src: 'ilpadre-2WPPsbqu8G0-unsplash.webp',
    category: 'texture',
    tone: 'neutral',
  },
  {
    id: 'texture-rra',
    name: 'Wave',
    src: 'r-ra-O-8Fmpx7HqQ-unsplash.webp',
    category: 'texture',
    tone: 'cool',
  },
  {
    id: 'texture-rodgerson',
    name: 'Rust',
    src: 'scott-rodgerson-lRtzEExP0H8-unsplash.webp',
    category: 'texture',
    tone: 'warm',
  },
  {
    id: 'texture-tienvu',
    name: 'Grain',
    src: 'tien-vu-ngoc-igfm52IlArU-unsplash.webp',
    category: 'texture',
    tone: 'neutral',
  },
  {
    id: 'texture-mossholder',
    name: 'Bark',
    src: 'tim-mossholder-1NnP799xWDw-unsplash.webp',
    category: 'texture',
    tone: 'warm',
  },
  {
    id: 'texture-apostol',
    name: 'Tile',
    src: 'voicu-apostol-kSbEFTT0t-M-unsplash.webp',
    category: 'texture',
    tone: 'neutral',
  },
  {
    id: 'texture-perera',
    name: 'Marble',
    src: 'yasintha-perera-BLq6nS1nc_c-unsplash.webp',
    category: 'texture',
    tone: 'neutral',
  },
]

export function resolveWallpaperSrc(
  { category, darkSrc, src }: WallpaperConfig,
  colorMode: 'dark' | 'light' = 'light'
): string {
  return `/wallpaper/${category}/${colorMode === 'dark' ? (darkSrc ?? src) : src}`
}

export function getWallpapersByCategory(category: WallpaperCategory): WallpaperConfig[] {
  return WALLPAPER_CATALOG.filter(w => w.category === category)
}

export function getWallpaperById(id: string): WallpaperConfig | undefined {
  return WALLPAPER_CATALOG.find(w => w.id === id)
}
