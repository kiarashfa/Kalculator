import type { BrandConfig } from './brand.ts';

/**
 * Social card of Kalculator: the one image used for link previews and for the GitHub social preview.
 * Edit the values below and run `npm run brand`; the layout itself is in brand.ts.
 * Paths are relative to the folder that holds `public/`.
 */
export default {
  name: 'Kalculator',
  // The wordmark as HTML. The families are the ones listed in `fonts`; an accent letter is a coloured span.
  wordmark: `<span style="font-family:Grotesk;font-weight:700;letter-spacing:-.02em">Kalculator</span>`,
  wordmarkSize: 150,
  // One short creative line, specific to this project.
  line: 'Type it, see it as real math.',
  background: '#0a0a0f',
  // Accent: rules, diamonds, first glow and most lights. Secondary: second glow and some lights.
  primary: '#e062c4',
  secondary: '#7a4ce0',
  // The icon tile shown on the card.
  icon: 'public/icons/icon-512.png',
  bodyFont: 'Grotesk',
  fonts: [
    { family: 'Grotesk', file: 'scripts/brand/fonts/space-grotesk-700-normal.woff', weight: 700 },
    { family: 'Grotesk', file: 'scripts/brand/fonts/space-grotesk-500-normal.woff', weight: 500 },
  ],
  output: 'public/og-image.jpg',
} satisfies BrandConfig;
