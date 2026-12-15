export type Collection = {
  slug: string;
  number: string;
  name: string;
  headline: string;
  description: string;
  /** darkest, mid, light brand colours from the collection palette */
  palette: [string, string, string];
  decor: string;
  materials: { clasp: string; stitching: string; handle: string; leather: string };
  bag: string;
  model: string;
  /** full-bleed collection backdrop (generated); the palette gradient shows if it is missing */
  background: string;
  /** optional generated particle PNGs (single objects, transparent). Empty = CSS petals. */
  particles: string[];
};

const asset = (kind: 'bags' | 'models', name: string) => `/assets/${kind}/${name}.png`;

export const COLLECTIONS: Collection[] = [
  {
    slug: 'crimson-muse',
    number: '01',
    name: 'Crimson Muse',
    headline: 'Elegance with an attitude.',
    description:
      'Burgundy satin and red leather, finished with warm gold chain. A night-time silhouette built to be noticed.',
    palette: ['#490D1C', '#8B2338', '#D4AF70'],
    decor: 'Red rose petals, burgundy satin, gold chains',
    materials: {
      clasp: 'Gold-tone turn lock with buckle strap',
      stitching: 'Tonal saddle stitch along every edge',
      handle: 'Structured top handle with gold rings',
      leather: 'Full-grain red leather, softly pebbled',
    },
    bag: asset('bags', 'bag-crimson'),
    model: asset('models', 'model-crimson'),
    background: '/assets/backgrounds/crimson-muse.jpg',
    particles: [],
  },
  {
    slug: 'emerald-envy',
    number: '02',
    name: 'Emerald Envy',
    headline: 'Naturally extraordinary.',
    description:
      'Deep green leather with a woven handle and quiet gold hardware. Botanical, calm, and unmistakably precise.',
    palette: ['#063B2C', '#38765B', '#D4AF70'],
    decor: 'Botanical leaves, green silk, lily petals, woven leather',
    materials: {
      clasp: 'Brushed gold lock with a flat tab',
      stitching: 'Edge-painted, double-row stitch',
      handle: 'Plaited leather top handle',
      leather: 'Emerald pebbled calfskin',
    },
    bag: asset('bags', 'bag-emerald'),
    model: asset('models', 'model-emerald'),
    background: '/assets/backgrounds/emerald-envy.jpg',
    particles: [],
  },
  {
    slug: 'ivory-grace',
    number: '03',
    name: 'Ivory Grace',
    headline: 'The beauty of simplicity.',
    description:
      'Ivory satin and champagne hardware with a single pearl detail. Light, airy, and effortlessly composed.',
    palette: ['#C8B69B', '#F5EBDD', '#FFF9F0'],
    decor: 'White petals, pearls, ivory satin, champagne gold',
    materials: {
      clasp: 'Champagne-gold lock with pearl cluster',
      stitching: 'Fine cream topstitch, hand-finished',
      handle: 'Rounded ivory top handle',
      leather: 'Smooth ivory calfskin with soft sheen',
    },
    bag: asset('bags', 'bag-ivory'),
    model: asset('models', 'model-ivory'),
    background: '/assets/backgrounds/ivory-grace.jpg',
    particles: [],
  },
  {
    slug: 'midnight-icon',
    number: '04',
    name: 'Midnight Icon',
    headline: 'Power in every detail.',
    description:
      'Black leather, a gold buckle, and a chain strap. Tailored, architectural, and built for after dark.',
    palette: ['#090909', '#343434', '#C5A46D'],
    decor: 'Black silk, gold buckles, chains, metallic arcs',
    materials: {
      clasp: 'Gold arched buckle, polished',
      stitching: 'Black contrast stitch with gold accents',
      handle: 'Flat leather top handle, gold ring mounts',
      leather: 'Matte black leather, structured',
    },
    bag: asset('bags', 'bag-midnight'),
    model: asset('models', 'model-midnight'),
    background: '/assets/backgrounds/midnight-icon.jpg',
    particles: [],
  },
  {
    slug: 'rose-affair',
    number: '05',
    name: 'Rosé Affair',
    headline: 'Serene in a statement.',
    description:
      'Blush leather with rose-gold hardware and a pearl charm. Soft, romantic, and quietly confident.',
    palette: ['#B76E79', '#ECA8BA', '#FFE8ED'],
    decor: 'Peony petals, pink organza, pearls, rose-gold charms',
    materials: {
      clasp: 'Rose-gold turn lock with rosette',
      stitching: 'Tonal stitch in blush thread',
      handle: 'Rounded blush top handle, pearl charm',
      leather: 'Blush pebbled leather, supple',
    },
    bag: asset('bags', 'bag-rose'),
    model: asset('models', 'model-rose'),
    background: '/assets/backgrounds/rose-affair.jpg',
    particles: [],
  },
  {
    slug: 'golden-heritage',
    number: '06',
    name: 'Golden Heritage',
    headline: 'Crafted to be remembered.',
    description:
      'Cognac leather, leather tassels and vintage brass buckles. Heritage craft, carried forward.',
    palette: ['#61351E', '#B77B43', '#E7C99E'],
    decor: 'Golden leaves, bronze satin, leather tassels, vintage buckles',
    materials: {
      clasp: 'Antique brass buckle and strap',
      stitching: 'Saddle stitch, hand-waxed thread',
      handle: 'Cognac top handle with tassel',
      leather: 'Cognac vegetable-tanned leather',
    },
    bag: asset('bags', 'bag-golden'),
    model: asset('models', 'model-golden'),
    background: '/assets/backgrounds/golden-heritage.jpg',
    particles: [],
  },
];
