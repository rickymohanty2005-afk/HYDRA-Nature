import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { productService } from '../services/productService';
import { Product } from '../types';
import { getImageUrl } from '../utils/imageUrl';


const SHOW_PCT = false;

type Origin = 'Plant-based extract' | 'Nature-derived' | 'Science-based' | '';

interface Ingredient {
  layout: 'radial' | 'left' | 'right';
  name: string;
  pct: string; // hidden while SHOW_PCT is false
  img: string; // file in /images/innovation/ingridant/
  sub: string; // INCI / chemical name
  origin: Origin;
  role: string;
  why: string;
  benefit: string;
  works: string;
  with: string;
}

interface Formula {
  id: string;
  name: string;
  query: string; // used to find the product in the catalog
  img: string;
  tagline: string;
  intro: string;
  madeFor: string;
  water: string; // kept from the filed formula, not shown on the page
  hyd: { name: string; pct: string }[];
  ingredients: Ingredient[];
}

/* Fonts and colours of the prototype (day / night) */
const HEAD = "font-['Marcellus',Georgia,'Times_New_Roman',serif]";
const DETAIL = "font-['Inter',system-ui,-apple-system,'Segoe_UI',sans-serif]";
const TECH = "font-['Chakra_Petch','Segoe_UI',system-ui,sans-serif]";
const INK = 'text-[#0b0b0b] dark:text-[#f2f2f2]';
const MUTE = 'text-[#6b6b6b] dark:text-[#9a9a9a]';
const LINE = 'border-[#e6e6e6] dark:border-[#262626]';
const INKB = 'border-[#0b0b0b] dark:border-[#f2f2f2]';
const BG = 'bg-white dark:bg-[#0b0b0b]';
const TILE = 'bg-[#f3f3f1] dark:bg-[#171717]';
const DET = `${DETAIL} text-[12px] font-medium uppercase leading-[1.4] tracking-[0.09em] ${MUTE}`;
const WRAP = 'mx-auto w-full max-w-[1440px] px-[max(4vw,16px)]';
const LEAD = 'm-0 max-w-[32em] text-[clamp(18px,1.6vw,22px)] leading-[1.5]';
const SCROLL = 'scroll-mt-16 min-[981px]:scroll-mt-[84px]'; // header height
const FALLBACK_IMAGE = '/images/placeholder.svg';
const ING_DIR = '/images/innovation/ingridant/';

/* ============================== CONTENT ============================== */

const INNOVATION = {
  title: 'Innovation',
  tagline: 'A Fusion Skincare Made with Love',
  intro: 'Every Hydra 24n formula starts with hydration. Here is each one, with its hydrating and hero ingredients.',
  formulasTitle: 'The formulas',
  note: 'Percentages are taken from the product formulas as filed with the Food and Drugs Administration, Haryana. Only hero and hydrating ingredients are shown. Botanicals are named by their INCI names and grouped as plant-based extract, nature-derived or science-based.',
  noteNoPct: 'Hero and hydrating ingredients are taken from the product formulas as filed with the Food and Drugs Administration, Haryana. Botanicals are named by their INCI names and grouped as plant-based extract, nature-derived or science-based.',
};

const LABELS = {
  why: 'Why we use it',
  benefit: 'Benefits',
  works: 'How it works',
  with: 'Works with',
  shop: 'Shop this product',
  hyd: 'Hydration profile',
  made: 'Designed for',
  water: 'Water base',
  hydi: 'Hydrating ingredients',
  found: 'Found in',
  product: 'Product',
  hero: 'Hero ingredient',
  ings: 'Hero ingredients',
  formula: 'Formula',
  all: 'All formulas',
  soon: 'Coming soon',
};

/* Face wash heroes as in the licence endorsement (Annexure A). */
const FORMULAS: Formula[] = [
  {
    id: "ur-face-wash",
    name: "Ultra Radiance Face Wash",
    query: "Ultra Radiance Face Wash",
    img: "/images/innovation/fw.webp",
    tagline: "Cleanser · Hydration",
    intro: "A gentle daily cleanser that washes away sweat, oil and everyday grime without leaving skin tight. Niacinamide leads, with sodium hyaluronate and sodium PCA to keep skin feeling soft.",
    madeFor: "All skin types",
    water: "72.4%",
    hyd: [{ name: "Glycerin", pct: "2%" }],
    ingredients: [
      {
        layout: "radial", name: "Niacinamide", pct: "0.1%",
        img: "ingr_niacinamide.webp",
        sub: "C₆H₆N₂O",
        origin: "Science-based", role: "Hero ingredient · Vitamin B3",
        why: "Part of the face wash’s daily care for an even-looking complexion.",
        benefit: "Supports an even-looking, radiant complexion.",
        works: "A form of vitamin B3, well known in skincare for supporting the skin barrier.",
        with: "Sodium hyaluronate, glutathione",
      },
      {
        layout: "left", name: "Sodium Hyaluronate", pct: "0.1%",
        img: "ingr_hyaluronic-acid.webp",
        sub: "Hyaluronic acid salt",
        origin: "Science-based", role: "Hydration",
        why: "Helps the cleanse feel gentle, not tight.",
        benefit: "Skin feels soft and comfortable after washing.",
        works: "Holds water at the skin’s surface.",
        with: "Sodium PCA",
      },
      {
        layout: "right", name: "Willow Bark Extract", pct: "0.1%",
        img: "ingr_willow-bark-extract.webp",
        sub: "Salix alba bark extract",
        origin: "Plant-based extract", role: "Fresh feel",
        why: "A plant extract known in skincare for gentle clarifying.",
        benefit: "Leaves skin feeling fresh and clean.",
        works: "White willow bark is a natural source of salicin. Native to Europe and Asia.",
        with: "Niacinamide",
      },
      {
        layout: "left", name: "Glutathione", pct: "0.1%",
        img: "ingr_glutathione.webp",
        sub: "C₁₀H₁₇N₃O₆S",
        origin: "Science-based", role: "Antioxidant",
        why: "Adds antioxidant care to your daily cleanse.",
        benefit: "Supports a radiant-looking complexion.",
        works: "An antioxidant tripeptide that the body also makes naturally.",
        with: "Niacinamide",
      },
      {
        layout: "right", name: "Sodium PCA", pct: "0.3%",
        img: "Sodium PCA.webp",
        sub: "Sodium pyrrolidone carboxylate",
        origin: "Science-based", role: "Moisture",
        why: "Part of the skin’s own natural moisturising factor.",
        benefit: "Helps skin stay comfortable and soft after cleansing.",
        works: "Draws water to the skin’s surface and helps hold it there.",
        with: "Sodium hyaluronate",
      },
    ],
  },
  {
    id: "day-cream",
    name: "Ultra Radiance Day Cream",
    query: "Day Cream",
    img: "/images/innovation/day.webp",
    tagline: "Moisturiser · Hydration",
    intro: "A light day cream that keeps skin hydrated and comfortable through Indian heat. Ayurvedic ashwagandha leads, with ceramide, hyaluronate and a peptide complex.",
    madeFor: "All skin types",
    water: "68.6%",
    hyd: [{ name: "Glycerin", pct: "3%" }, { name: "Sodium PCA", pct: "1.5%" }, { name: "Sodium hyaluronate", pct: "1%" }],
    ingredients: [
      {
        layout: "radial", name: "Ashwagandha", pct: "1%",
        img: "ingr_ashwagandha.webp",
        sub: "Withania somnifera root extract",
        origin: "Plant-based extract", role: "Hero ingredient · Ayurvedic root",
        why: "An Ayurvedic root native to India, chosen for skin that faces heat, sun and a busy day.",
        benefit: "Helps skin look firmer, rested and calm.",
        works: "Listed in the formula as a skin-firming agent. The root extract is known for its antioxidants.",
        with: "Ceramide NP, peptide complex",
      },
      {
        layout: "left", name: "Ceramide NP", pct: "1%",
        img: "ingr_ceramide-np.webp",
        sub: "Ceramide NP · skin-identical lipid",
        origin: "Science-based", role: "Barrier",
        why: "Supports the skin barrier so hydration stays in.",
        benefit: "Helps strengthen the skin barrier, so skin feels smoother and more comfortable.",
        works: "Fills the gaps between skin cells, like mortar between bricks, so less water escapes.",
        with: "Sodium hyaluronate",
      },
      {
        layout: "right", name: "Sodium Hyaluronate", pct: "1%",
        img: "ingr_hyaluronic-acid.webp",
        sub: "Hyaluronic acid salt",
        origin: "Science-based", role: "Hydration",
        why: "The hydration core of the Ultra Radiance range.",
        benefit: "Helps keep skin hydrated through the day.",
        works: "Holds water at the skin’s surface.",
        with: "Ceramide NP",
      },
      {
        layout: "left", name: "Peptide Complex", pct: "1%",
        img: "ingr_peptide-complex.webp",
        sub: "Palmitoyl tripeptide-1 · palmitoyl tetrapeptide-7",
        origin: "Science-based", role: "Firming",
        why: "Adds firming care to a daily moisturiser.",
        benefit: "Helps skin look firmer and smoother.",
        works: "Signal peptides: short chains of amino acids used in skincare for a firmer look.",
        with: "Ashwagandha",
      },
      {
        layout: "right", name: "Sunflower & Jojoba Oils", pct: "",
        img: "ingr_sunflower-jojoba-oils.webp",
        sub: "Helianthus annuus seed oil · Simmondsia chinensis seed oil",
        origin: "Plant-based extract", role: "Nourishment",
        why: "Nourish without a heavy feel.",
        benefit: "Skin feels soft, smooth and supple.",
        works: "Sunflower seed oil is rich in linoleic acid; jojoba is a liquid wax similar to skin’s own oils. Native to the Americas.",
        with: "Ceramide NP",
      },
    ],
  },
  {
    id: "night-cream",
    name: "Ultra Radiance Night Cream",
    query: "Night Cream",
    img: "/images/innovation/night.webp",
    tagline: "Night cream · Renewal",
    intro: "An overnight cream that works while you sleep: retinol and Ayurvedic bakuchi for renewal, with ceramide and peptides for the skin barrier and a firmer look.",
    madeFor: "All skin types",
    water: "79.4%",
    hyd: [{ name: "Glycerin", pct: "3%" }, { name: "Sodium PCA", pct: "0.7%" }, { name: "Panthenol", pct: "0.25%" }],
    ingredients: [
      {
        layout: "radial", name: "Retinol", pct: "0.2%",
        img: "ingr_retinol.webp",
        sub: "C₂₀H₃₀O · Vitamin A",
        origin: "Science-based", role: "Hero ingredient · Vitamin A",
        why: "The night-time renewal active.",
        benefit: "Helps improve the look of fine lines and texture over time.",
        works: "Vitamin A that supports the skin’s natural renewal while you sleep.",
        with: "Bakuchi, ceramide NP, peptide complex",
      },
      {
        layout: "left", name: "Bakuchi", pct: "2%",
        img: "ingr_bakuchi.webp",
        sub: "Psoralea corylifolia fruit extract",
        origin: "Plant-based extract", role: "Ayurvedic botanical · babchi",
        why: "A traditional Ayurvedic plant that works alongside retinol at night.",
        benefit: "Helps skin look firmer and more even.",
        works: "Native to India and used in Ayurveda. A natural source of bakuchiol. Use sunscreen during the day.",
        with: "Retinol",
      },
      {
        layout: "right", name: "Ceramide NP", pct: "1%",
        img: "ingr_ceramide-np.webp",
        sub: "Skin-identical lipid",
        origin: "Science-based", role: "Barrier repair",
        why: "Supports the barrier while you sleep.",
        benefit: "Skin feels softer and more comfortable by morning.",
        works: "Fills the gaps between skin cells so less water escapes overnight.",
        with: "Panthenol",
      },
      {
        layout: "left", name: "Peptide Complex", pct: "1%",
        img: "ingr_peptide-complex.webp",
        sub: "Palmitoyl tripeptide-1 · palmitoyl tetrapeptide-7",
        origin: "Science-based", role: "Firming",
        why: "Adds firming care overnight.",
        benefit: "Helps skin look firmer and smoother.",
        works: "Signal peptides: short chains of amino acids used in skincare for a firmer look.",
        with: "Retinol",
      },
      {
        layout: "right", name: "Ylang Ylang Oil", pct: "0.1%",
        img: "ingr_ylang-ylang-oil.webp",
        sub: "Cananga odorata flower oil",
        origin: "Plant-based extract", role: "Balancing oil",
        why: "Adds a calming evening scent.",
        benefit: "Helps skin feel balanced, not oily.",
        works: "A floral essential oil listed in the formula for oil control. Native to Southeast Asia.",
        with: "",
      },
    ],
  },
  {
    id: "face-serum",
    name: "Brightening Face Serum",
    query: "Face Serum",
    img: "/images/innovation/serum.webp",
    tagline: "Serum · Hydration and glow",
    intro: "A light serum led by niacinamide, layered with hyaluronate and rice bran for hydration and glow.",
    madeFor: "All skin types",
    water: "82.5%",
    hyd: [{ name: "Sodium hyaluronate", pct: "3%" }, { name: "Glycerin", pct: "2%" }, { name: "Rice bran extract", pct: "2%" }],
    ingredients: [
      {
        layout: "radial", name: "Niacinamide", pct: "5%",
        img: "ingr_niacinamide.webp",
        sub: "C₆H₆N₂O · Vitamin B3",
        origin: "Science-based", role: "Hero ingredient · Vitamin B3",
        why: "The hero of the serum.",
        benefit: "Supports an even-looking, radiant complexion.",
        works: "Vitamin B3 that strengthens the skin barrier and helps even out tone.",
        with: "Sodium hyaluronate, rice bran",
      },
      {
        layout: "left", name: "Sodium Hyaluronate", pct: "3%",
        img: "ingr_hyaluronic-acid.webp",
        sub: "Hyaluronic acid salt",
        origin: "Science-based", role: "Hydration",
        why: "Gives the serum its hydrating feel.",
        benefit: "Hydrates for a plumper-looking feel.",
        works: "Holds water at the skin’s surface.",
        with: "Niacinamide",
      },
      {
        layout: "right", name: "Rice Bran Extract", pct: "2%",
        img: "ingr_rice-bran-extract.webp",
        sub: "Oryza sativa bran extract",
        origin: "Plant-based extract", role: "Hydration · Glow",
        why: "Rice is a signature of Asian skincare, and of Odisha’s food tradition.",
        benefit: "Helps keep skin hydrated and glowing.",
        works: "Rice bran naturally contains antioxidants such as ferulic acid and gamma-oryzanol.",
        with: "Niacinamide",
      },
      {
        layout: "left", name: "Jojoba & Sweet Almond Oils", pct: "",
        img: "ingr_jojoba-sweet-almond-oils.webp",
        sub: "Simmondsia chinensis seed oil · Prunus amygdalus dulcis oil",
        origin: "Plant-based extract", role: "Moisture",
        why: "A touch of plant oil to keep skin soft.",
        benefit: "Soft skin without a greasy feel.",
        works: "Light plant oils that moisturise and balance.",
        with: "",
      },
    ],
  },
  {
    id: "sunscreen",
    name: "Milky Sunscreen SPF 50 PA+++",
    query: "Sunscreen",
    img: "/images/innovation/sun.webp",
    tagline: "Sunscreen · SPF 50 PA+++",
    intro: "A milky, broad-spectrum SPF 50 PA+++ sunscreen with hydrating botanicals, light enough for humid days.",
    madeFor: "All skin types",
    water: "70.8%",
    hyd: [{ name: "Glycerin", pct: "1%" }, { name: "Sodium hyaluronate", pct: "1%" }, { name: "Watermelon extract", pct: "1%" }, { name: "Rice water", pct: "1%" }, { name: "Milk extract", pct: "1%" }],
    ingredients: [
      {
        layout: "radial", name: "Broad-Spectrum UV Filters", pct: "",
        img: "ingr_uv-filters.webp",
        sub: "UVA + UVB filter system",
        origin: "Science-based", role: "Hero · SPF 50 PA+++",
        why: "The core of the sunscreen: protection from both UVA and UVB rays.",
        benefit: "Helps protect skin from sunburn and tanning when used as directed.",
        works: "A blend of UVA and UVB filters that absorb UV rays.",
        with: "Watermelon, sodium hyaluronate",
      },
      {
        layout: "left", name: "Watermelon", pct: "1%",
        img: "ingr_watermelon.webp",
        sub: "Citrullus lanatus fruit extract",
        origin: "Plant-based extract", role: "Hydration",
        why: "Keeps the milky texture light and hydrating for Indian heat.",
        benefit: "Helps keep skin hydrated and refreshed.",
        works: "A water-rich fruit extract that works in the formula as a hydrating agent.",
        with: "Sodium hyaluronate, rice water",
      },
      {
        layout: "right", name: "Sodium Hyaluronate", pct: "1%",
        img: "ingr_hyaluronic-acid.webp",
        sub: "Hyaluronic acid salt",
        origin: "Science-based", role: "Hydration",
        why: "Keeps skin comfortable under SPF.",
        benefit: "Helps keep skin hydrated.",
        works: "Holds water at the skin’s surface.",
        with: "Watermelon",
      },
      {
        layout: "left", name: "Rice Water", pct: "1%",
        img: "ingr_rice-water.webp",
        sub: "Oryza sativa (rice) water",
        origin: "Plant-based extract", role: "Hydration",
        why: "A classic of Asian skincare.",
        benefit: "Softens and hydrates.",
        works: "Rice water has long been used for soft, smooth skin.",
        with: "Milk extract",
      },
      {
        layout: "right", name: "Milk Extract", pct: "1%",
        img: "ingr_milk-extract.webp",
        sub: "Lac (milk) extract",
        origin: "Nature-derived", role: "Hydration",
        why: "Adds a soft, milky finish.",
        benefit: "Gentle hydration and a soft finish.",
        works: "Milk proteins and lipids that condition skin.",
        with: "Rice water",
      },
      {
        layout: "left", name: "Vitamin E", pct: "0.1%",
        img: "ingr_vitamin-e.webp",
        sub: "Tocopherol · C₂₉H₅₀O₂",
        origin: "Nature-derived", role: "Conditioning",
        why: "A conditioning antioxidant.",
        benefit: "Conditions and softens.",
        works: "A fat-soluble antioxidant that conditions skin.",
        with: "",
      },
    ],
  },
  {
    id: "matcha-toner",
    name: "Matcha Face Toner",
    query: "Toner",
    img: "/images/innovation/toner.webp",
    tagline: "Toner · Matcha",
    intro: "A refreshing mist of Japanese matcha and green tea, with fermented rice and witch hazel, for skin that faces city air every day.",
    madeFor: "All skin types",
    water: "88.9%",
    hyd: [{ name: "Glycerin", pct: "3%" }, { name: "Fermented rice complex", pct: "1%" }, { name: "Panthenol", pct: "1%" }, { name: "Sodium PCA", pct: "0.5%" }],
    ingredients: [
      {
        layout: "radial", name: "Matcha", pct: "1%",
        img: "ingr_matcha.webp",
        sub: "Camellia sinensis (matcha) leaf extract",
        origin: "Plant-based extract", role: "Hero ingredient · Japanese green tea",
        why: "The heart of the Matcha project. Matcha comes from the Japanese green tea tradition.",
        benefit: "Soothes and refreshes skin that faces city air every day.",
        works: "Rich in polyphenols such as EGCG, antioxidants well known in skincare.",
        with: "Green tea, witch hazel",
      },
      {
        layout: "left", name: "Green Tea", pct: "1%",
        img: "ingr_green-tea.webp",
        sub: "Camellia sinensis (green) leaf extract",
        origin: "Plant-based extract", role: "Soothing",
        why: "Doubles the green tea care.",
        benefit: "Soothes and calms.",
        works: "Listed in the formula as a soothing agent.",
        with: "Matcha",
      },
      {
        layout: "right", name: "Fermented Rice Complex", pct: "1%",
        img: "ingr_fermented-rice-complex.webp",
        sub: "Oryza sativa (rice) extract · saccharomyces ferment lysate filtrate",
        origin: "Plant-based extract", role: "Hydration",
        why: "A classic of Korean and Japanese skincare.",
        benefit: "Helps hydrate for a smooth, glowing look.",
        works: "Rice extract fermented with yeast. Listed in the formula as a hydrating agent.",
        with: "Panthenol",
      },
      {
        layout: "left", name: "Witch Hazel", pct: "1%",
        img: "ingr_witch-hazel.webp",
        sub: "Hamamelis virginiana extract",
        origin: "Plant-based extract", role: "Soothing",
        why: "Helps skin feel clean and balanced.",
        benefit: "Refreshes and soothes.",
        works: "Listed in the formula as a soothing agent. Native to North America.",
        with: "Matcha",
      },
      {
        layout: "right", name: "Panthenol", pct: "1%",
        img: "ingr_panthenol.webp",
        sub: "Pro-vitamin B5 · D-panthenol",
        origin: "Nature-derived", role: "Moisture",
        why: "Adds comfort after cleansing.",
        benefit: "Moisturises and comforts.",
        works: "Pro-vitamin B5, listed in the formula as a moisturising agent.",
        with: "Fermented rice complex",
      },
      {
        layout: "left", name: "Dragon Fruit", pct: "0.5%",
        img: "ingr_dragon-fruit.webp",
        sub: "Hylocereus undatus fruit extract",
        origin: "Plant-based extract", role: "Soothing",
        why: "A fresh fruit finish.",
        benefit: "Soothes and refreshes a dull look.",
        works: "Listed in the formula as a soothing agent. Native to Central America.",
        with: "",
      },
    ],
  },
];

/* ============================== HELPERS ============================== */

const pad = (n: number) => String(n).padStart(2, '0');
const pctNum = (v: string) => {
  const n = parseFloat(String(v || '').replace(',', '.'));
  return Number.isNaN(n) ? 0 : n;
};
const hydTotal = (list: { pct: string }[]) => {
  const t = list.reduce((a, x) => a + pctNum(x.pct), 0);
  return t ? `${Math.round(t * 100) / 100}%` : '';
};
const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/* Table, hero column: plant botanical names are left out; a science-based
   INCI name is shown (today only Sodium PCA, "Sodium pyrrolidone carboxylate"),
   as in the prototype. */
const botan = (sub: string) =>
  String(sub || '')
    .split(' · ')
    .map((x) => {
      const m = x.match(/^([A-Z][a-z]+ (?:\([a-z]+\) )?[a-z]{3,})(?= |$)/);
      return m && !/^(Hyaluronic|Palmitoyl|Ceramide|Skin|Pro|Tocopherol|Lac|UVA)/.test(m[1])
        ? m[1].replace(/ \([a-z]+\)/, '')
        : '';
    })
    .filter(Boolean)
    .join(', ');
const tableSub = (x: Ingredient) => {
  const b0 = /^science/i.test(x.origin) ? botan(x.sub) : '';
  return b0 && x.sub.startsWith(b0) && !x.sub.includes(' · ') ? x.sub : b0;
};

const ORIGIN_ICON: Record<Exclude<Origin, ''>, string> = {
  'Plant-based extract': 'M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7',
  'Nature-derived': 'M12 3.5c3.5 4.5 6 7.6 6 10.5a6 6 0 01-12 0c0-2.9 2.5-6 6-10.5z',
  'Science-based':
    'M9 3.5h6M10 3.5v6L4.8 18.3A1.5 1.5 0 006.1 20.5h11.8a1.5 1.5 0 001.3-2.2L14 9.5v-6M7.5 14.5h9',
};
const ORIGINS = Object.keys(ORIGIN_ICON) as Exclude<Origin, ''>[];

/* Dial ring: two circles and 60 ticks (longer every 30°) */
const DIAL_TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i * 6 * Math.PI) / 180;
  const l = (i * 6) % 30 === 0 ? 1.12 : 1.07;
  return {
    x1: (Math.cos(a) * 1.03).toFixed(3),
    y1: (Math.sin(a) * 1.03).toFixed(3),
    x2: (Math.cos(a) * l).toFixed(3),
    y2: (Math.sin(a) * l).toFixed(3),
  };
});
const RADIAL_LINES = [-150, -30, 150, 30].map((deg) => {
  const r = (deg * Math.PI) / 180;
  return {
    x1: (Math.cos(r) * 1.13).toFixed(3),
    y1: (Math.sin(r) * 1.13).toFixed(3),
    x2: (Math.cos(r) * 1.5).toFixed(3),
    y2: (Math.sin(r) * 1.5).toFixed(3),
  };
});

/* ============================ SMALL PIECES ============================ */

/* Round picture with the slowly turning dial. White behind the picture in
   both modes (the prototype keeps the orb white in night mode). */
const Orb: React.FC<{ ing: Ingredient }> = ({ ing }) => (
  <div className="relative aspect-square w-full">
    <div
      className="absolute inset-0 overflow-hidden rounded-full bg-white dark:!bg-white"
      style={{ backgroundColor: '#ffffff' }}
    >
      <img
        src={ing.img ? ING_DIR + ing.img : FALLBACK_IMAGE}
        alt={ing.name}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full select-none object-cover mix-blend-multiply dark:brightness-100"
      />
    </div>
    <svg
      viewBox="-1.2 -1.2 2.4 2.4"
      aria-hidden="true"
      className={`pointer-events-none absolute -left-[9%] -top-[9%] h-[118%] w-[118%] animate-[spin_120s_linear_infinite] overflow-visible ${INK} motion-reduce:animate-none`}
    >
      <circle r="1.02" fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      <circle r="1.16" fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.35} />
      {DIAL_TICKS.map((t, i) => (
        <line key={i} {...t} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  </div>
);

const OriginBadge: React.FC<{ origin: Origin; count?: number }> = ({ origin, count }) =>
  origin ? (
    <span
      className={`${TECH} inline-flex items-center gap-[7px] whitespace-nowrap rounded-full border ${INKB} py-[5px] pl-[9px] pr-3 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] ${INK}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]">
        <path d={ORIGIN_ICON[origin]} />
      </svg>
      {count !== undefined ? `${count} ${origin}` : origin}
    </span>
  ) : null;

/* Solid black in day mode; in dark mode no filled background, outline only. */
const FoundIn: React.FC<{ name: string; to: string }> = ({ name, to }) => (
  <span
    className={`${TECH} inline-flex items-center gap-[7px] rounded-full border ${INKB} bg-[#0b0b0b] py-[5px] pl-[9px] pr-3 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-white dark:bg-transparent dark:text-[#f2f2f2]`}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6] [stroke-linejoin:round]">
      <path d="M9 2h6v3l2 3v13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8l2-3z" />
      <path d="M7 12h10" />
    </svg>
    {LABELS.found}{' '}
    <Link to={to} className="border-b border-current font-bold text-inherit no-underline">
      {name}
    </Link>
  </span>
);

const Callout: React.FC<{ label: string; text: string; className?: string }> = ({ label, text, className = '' }) =>
  text ? (
    <div className={`border-t ${INKB} pt-3.5 ${className}`}>
      <span className={`${DET} mb-1.5 block`}>{label}</span>
      <p className="m-0 text-[16px] leading-[1.55]">{text}</p>
    </div>
  ) : (
    <div className={className} />
  );

/* ========================= INGREDIENT SECTION ========================= */

const IngredientSection: React.FC<{
  ing: Ingredient;
  index: number;
  count: number;
  formula: Formula;
  productLink: string;
}> = ({ ing, index, count, formula, productLink }) => {
  const radial = ing.layout === 'radial';
  const center = radial ? 'min-[901px]:justify-center' : '';
  const head = (
    <>
      <div className={`${TECH} flex items-baseline gap-3.5 text-[12px] font-medium uppercase tracking-[0.12em] ${MUTE} ${center}`}>
        <b className={`text-[14px] font-semibold ${INK}`}>
          {pad(index + 1)} / {pad(count)}
        </b>
        {ing.role && <span>{ing.role}</span>}
      </div>
      <div className={`mt-3 flex flex-wrap gap-2 ${center}`}>
        <OriginBadge origin={ing.origin} />
        <FoundIn name={formula.name} to={productLink} />
      </div>
      <h3 className={`${HEAD} mb-2.5 mt-3 text-[clamp(34px,4vw,60px)] font-normal uppercase leading-none [text-wrap:balance]`}>
        {ing.name}
      </h3>
      <div className={`flex flex-wrap items-baseline gap-4 ${radial ? `mb-0 ${center}` : 'mb-[26px]'}`}>
        {SHOW_PCT && ing.pct && (
          <span className={`${TECH} text-[clamp(34px,3.6vw,54px)] font-medium leading-none tracking-[-0.01em]`}>{ing.pct}</span>
        )}
        {ing.sub && <span className={`${TECH} text-[15px] font-medium ${MUTE}`}>{ing.sub}</span>}
      </div>
    </>
  );

  const id = `i-${formula.id}-${index}`;
  const sec = `${WRAP} ${SCROLL} border-t ${LINE} py-[clamp(56px,7vw,112px)]`;

  if (radial) {
    return (
      <section id={id} className={sec}>
        <div className="grid grid-cols-1 gap-6 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] min-[901px]:items-start min-[901px]:gap-x-[5vw] min-[901px]:gap-y-11">
          <div className="order-2 min-[901px]:col-span-3 min-[901px]:row-start-1 min-[901px]:text-center">{head}</div>
          <div className="relative order-1 w-[min(76%,360px)] justify-self-center min-[901px]:col-start-2 min-[901px]:row-span-2 min-[901px]:row-start-2 min-[901px]:w-[min(100%,420px)] min-[901px]:self-center">
            <Orb ing={ing} />
            <svg
              viewBox="-1.96 -1.96 3.92 3.92"
              aria-hidden="true"
              className={`pointer-events-none absolute -left-[48%] -top-[48%] hidden h-[196%] w-[196%] overflow-visible ${INK} min-[901px]:block`}
            >
              {RADIAL_LINES.map((l, i) => (
                <line key={i} {...l} stroke="currentColor" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          </div>
          <Callout label={LABELS.why} text={ing.why} className="order-3 min-[901px]:col-start-1 min-[901px]:row-start-2" />
          <Callout label={LABELS.benefit} text={ing.benefit} className="order-4 min-[901px]:col-start-3 min-[901px]:row-start-2" />
          <Callout label={LABELS.works} text={ing.works} className="order-5 min-[901px]:col-start-1 min-[901px]:row-start-3 min-[901px]:self-end" />
          <Callout label={LABELS.with} text={ing.with} className="order-6 min-[901px]:col-start-3 min-[901px]:row-start-3 min-[901px]:self-end" />
        </div>
      </section>
    );
  }

  const rev = ing.layout === 'right';
  return (
    <section id={id} className={sec}>
      <div
        className={`grid grid-cols-1 items-center gap-[7vw] ${
          rev ? 'min-[901px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : 'min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]'
        }`}
      >
        <div className={`w-[min(76%,360px)] justify-self-center min-[901px]:w-[min(100%,440px)] ${rev ? 'min-[901px]:order-2' : ''}`}>
          <Orb ing={ing} />
        </div>
        <div>
          {head}
          <div className="grid grid-cols-1 gap-x-8 gap-y-[22px] min-[561px]:grid-cols-2">
            {ing.why && <Callout label={LABELS.why} text={ing.why} />}
            {ing.benefit && <Callout label={LABELS.benefit} text={ing.benefit} />}
            {ing.works && <Callout label={LABELS.works} text={ing.works} />}
            {ing.with && <Callout label={LABELS.with} text={ing.with} />}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ========================= HYDRATION PROFILE ========================= */
/* As in the prototype: "Designed for" on the left, the hydrating
   ingredients on the right. No water base block. */

const HydrationProfile: React.FC<{ f: Formula }> = ({ f }) => {
  if (!f.hyd.length && !f.madeFor) return null;
  return (
    <section
      className={`${WRAP} grid grid-cols-1 items-start gap-[6vw] border-t ${LINE} py-[clamp(48px,6vw,88px)] min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]`}
    >
      <div>
        <span className={DET}>{LABELS.hyd}</span>
        <h2 className={`${HEAD} mb-4 mt-2.5 text-[clamp(30px,3.4vw,50px)] font-normal uppercase leading-none`}>{LABELS.made}</h2>
        {f.madeFor && <p className={LEAD}>{f.madeFor}</p>}
      </div>
      <div className="grid grid-cols-1 gap-8 min-[641px]:grid-cols-2">
        {f.hyd.length > 0 && (
          <div className={`border-t ${INKB} pt-4`}>
            {SHOW_PCT && (
              <b className={`${TECH} block text-[clamp(44px,5vw,76px)] font-medium leading-none tracking-[-0.02em]`}>{hydTotal(f.hyd)}</b>
            )}
            <span className={`${DET} mb-3.5 mt-2 block`}>{LABELS.hydi}</span>
            <ul className="m-0 list-none p-0">
              {f.hyd.map((h) => (
                <li key={h.name} className={`${TECH} flex justify-between gap-3 border-b ${LINE} py-[9px] text-[15px] font-medium`}>
                  <span>{h.name}</span>
                  {SHOW_PCT && <b className="font-semibold">{h.pct}</b>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};

/* ================================ PAGE ================================ */

export const Innovation: React.FC = () => {
  const [catalog, setCatalog] = useState<Product[]>([]);
  const location = useLocation();

  useEffect(() => {
    productService
      .getAll({ limit: 40 })
      .then((res) => {
        if (Array.isArray(res.data)) setCatalog(res.data);
      })
      .catch(() => {
        /* links fall back to a shop search */
      });
  }, []);

  /* /innovation#day-cream opens the page at that formula */
  useEffect(() => {
    let id = '';
    try {
      id = decodeURIComponent(location.hash.replace('#', ''));
    } catch {
      id = location.hash.replace('#', '');
    }
    if (!id) {
      window.scrollTo({ top: 0 });
      return;
    }
    const t = window.setTimeout(() => {
      const el = document.getElementById(`f-${id}`) || document.getElementById(id);
      el?.scrollIntoView();
    }, 60);
    return () => window.clearTimeout(t);
  }, [location.hash]);

  const findProduct = (f: Formula) => {
    const n = f.name.toLowerCase();
    const q = f.query.toLowerCase();
    return (
      catalog.find((p) => p.name.toLowerCase() === n) ||
      catalog.find((p) => p.name.toLowerCase().includes(n)) ||
      catalog.find((p) => p.name.toLowerCase().includes(q))
    );
  };
  const productLink = (f: Formula) => {
    const p = findProduct(f);
    return p ? `/shop/${p.slug || p._id}` : `/shop?search=${encodeURIComponent(f.query)}`;
  };
  const onImgError = (f: Formula) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const p = findProduct(f);
    const alt = p && p.images && p.images[0] ? getImageUrl(p.images[0]) : '';
    if (alt && img.src !== alt) img.src = alt;
    else if (!img.src.endsWith(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
  };

  const n = FORMULAS.length;
  const COLS = 'min-[901px]:grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,1.3fr)_minmax(0,1.9fr)]';
  const mobileLabel = `${DETAIL} mb-1.5 block text-[11px] font-medium not-italic uppercase tracking-[0.09em] ${MUTE} min-[901px]:hidden`;
  const soon = <em className={`${TECH} text-[13px] font-medium not-italic ${MUTE}`}>{LABELS.soon}</em>;

  return (
    <div className={`${DETAIL} w-full ${BG} ${INK}`}>
      {/* 1. Title + tagline */}
      <section
        className={`${WRAP} grid grid-cols-1 items-end gap-6 border-b ${LINE} pb-[22px] pt-[52px] min-[561px]:grid-cols-[minmax(0,1fr)_auto]`}
      >
        <h1 className={`${HEAD} m-0 mt-1.5 text-[clamp(40px,5vw,72px)] font-normal uppercase leading-none tracking-[0.01em] [text-wrap:balance]`}>
          {INNOVATION.title}
        </h1>
        {INNOVATION.tagline && (
          <p className={`${HEAD} m-0 mb-1.5 text-[clamp(18px,2vw,30px)] uppercase leading-none tracking-[0.05em] min-[561px]:text-right`}>
            {INNOVATION.tagline}
          </p>
        )}
      </section>

      {/* 2. Intro */}
      <section className={`${WRAP} pb-11 pt-[30px]`}>
        <p className={`${LEAD} max-w-[62ch]`}>{INNOVATION.intro}</p>
      </section>

      {/* 3. The formulas: all products at a glance. A row jumps to the
            formula's first hero ingredient picture. */}
      <section id="formulas" className={`${WRAP} ${SCROLL} pb-[clamp(56px,7vw,104px)]`}>
        <h2 className={`${HEAD} m-0 mb-[22px] text-[clamp(30px,3.4vw,50px)] font-normal uppercase leading-none`}>
          {INNOVATION.formulasTitle}
        </h2>
        <div className={`border-t ${INKB}`}>
          <div aria-hidden="true" className={`${DET} hidden border-b ${LINE} px-2.5 py-3 min-[901px]:grid ${COLS} min-[901px]:gap-7`}>
            <span>{LABELS.product}</span>
            <span>{LABELS.made}</span>
            <span>{LABELS.hydi}</span>
            <span>{LABELS.ings}</span>
          </div>
          {FORMULAS.map((f, j) => {
            const target = f.ingredients.length ? `i-${f.id}-0` : `f-${f.id}`;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => scrollToId(target)}
                aria-label={`${f.name}: see its ingredients`}
                className={`group grid w-full cursor-pointer grid-cols-2 gap-x-5 gap-y-3.5 border-0 border-b ${LINE} bg-transparent px-1 py-5 text-left text-inherit transition-colors hover:bg-[#f3f3f1] dark:hover:bg-[#171717] ${COLS} min-[901px]:items-center min-[901px]:gap-7 min-[901px]:px-2.5 min-[901px]:py-[18px]`}
              >
                <span className="col-span-2 flex items-center gap-4 min-[901px]:col-span-1">
                  <img
                    src={f.img}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={onImgError(f)}
                    className={`h-[68px] w-[68px] flex-none rounded-[5px] ${TILE} object-contain p-[5px] group-hover:bg-white dark:group-hover:bg-[#0b0b0b]`}
                  />
                  <span>
                    <span className={`${DET} mb-[5px] block`}>
                      {LABELS.formula} {pad(j + 1)}
                    </span>
                    <b className={`${HEAD} block text-[19px] font-normal uppercase leading-[1.15]`}>{f.name}</b>
                  </span>
                </span>
                <span className={`${TECH} col-span-2 text-[14px] font-medium leading-[1.45] ${MUTE} min-[901px]:col-span-1`}>
                  <i className={mobileLabel}>{LABELS.made}</i>
                  {f.madeFor}
                </span>
                <span>
                  <i className={mobileLabel}>{LABELS.hydi}</i>
                  {f.hyd.length ? (
                    SHOW_PCT ? (
                      <>
                        <b className={`${TECH} mb-2 block text-[28px] font-medium leading-none tracking-[-0.01em]`}>{hydTotal(f.hyd)}</b>
                        <small className={`${TECH} block text-[12px] font-medium leading-[1.45] ${MUTE}`}>
                          {f.hyd.map((h) => `${h.name} ${h.pct}`).join(' · ')}
                        </small>
                      </>
                    ) : (
                      <small className={`${TECH} block text-[15px] font-medium leading-[1.45] ${MUTE}`}>
                        {f.hyd.map((h) => h.name).join(' · ')}
                      </small>
                    )
                  ) : (
                    soon
                  )}
                </span>
                <span className="col-span-2 min-[901px]:col-span-1">
                  <i className={mobileLabel}>{LABELS.ings}</i>
                  {f.ingredients.length ? (
                    <ul className={`${TECH} m-0 grid list-none gap-[3px] p-0 text-[13px] font-medium leading-[1.35]`}>
                      {f.ingredients.map((x, i) => {
                        const bn = tableSub(x);
                        return (
                          <li key={x.name + i}>
                            <b className="font-semibold">{x.name}</b>
                            {bn && <i className={MUTE}> {bn}</i>}
                            {SHOW_PCT && x.pct && <span className="whitespace-nowrap font-semibold"> {x.pct}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    soon
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. One block per formula */}
      {FORMULAS.map((f, j) => {
        const link = productLink(f);
        const counts = ORIGINS.map((o) => [o, f.ingredients.filter((x) => x.origin === o).length] as const).filter(
          ([, c]) => c > 0
        );
        return (
          <React.Fragment key={f.id}>
            {/* Product intro */}
            <section
              id={`f-${f.id}`}
              className={`${WRAP} ${SCROLL} grid grid-cols-1 items-center gap-[5vw] border-t ${INKB} pb-[72px] pt-[clamp(56px,7vw,104px)] min-[901px]:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]`}
            >
              <div className={`relative aspect-square overflow-hidden rounded-[4px] ${TILE}`}>
                <img
                  src={f.img}
                  alt={f.name}
                  loading="lazy"
                  decoding="async"
                  onError={onImgError(f)}
                  className="absolute inset-[8%] h-[84%] w-[84%] object-contain"
                />
              </div>
              <div>
                <p className={`${TECH} m-0 mb-3.5 inline-block border-b ${INKB} pb-1 text-[13px] font-semibold uppercase tracking-[0.14em]`}>
                  {LABELS.formula} {pad(j + 1)} / {pad(n)}
                </p>
                <span className={`${DET} block`}>{f.tagline}</span>
                <h2 className={`${HEAD} mb-[18px] mt-2 text-[clamp(36px,4.4vw,64px)] font-normal uppercase leading-none [text-wrap:balance]`}>
                  {f.name}
                </h2>
                <p className={`${LEAD} mb-[26px]`}>{f.intro}</p>
                {counts.length > 0 && (
                  <div className="mb-[22px] flex flex-wrap gap-2">
                    {counts.map(([o, c]) => (
                      <OriginBadge key={o} origin={o} count={c} />
                    ))}
                  </div>
                )}
                {f.ingredients.length > 0 && (
                  <>
                    <p className={`${DET} m-0 mb-2.5`}>{LABELS.ings}</p>
                    <div className="mb-7 flex flex-wrap gap-2">
                      {f.ingredients.map((ing, i) => (
                        <button
                          key={ing.name + i}
                          type="button"
                          onClick={() => scrollToId(`i-${f.id}-${i}`)}
                          className={`${TECH} min-h-[40px] cursor-pointer rounded-full border ${LINE} ${BG} px-3.5 text-[13px] font-medium ${INK} hover:border-[#0b0b0b] dark:hover:border-[#f2f2f2]`}
                        >
                          {ing.name}
                          {SHOW_PCT && ing.pct ? ` · ${ing.pct}` : ''}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <Link
                  to={link}
                  className={`${TECH} inline-flex min-h-[52px] items-center justify-center rounded-[10px] border ${INKB} bg-[#0b0b0b] px-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-white no-underline transition-colors hover:bg-transparent hover:text-[#0b0b0b] dark:bg-[#f2f2f2] dark:text-[#0b0b0b] dark:hover:bg-transparent dark:hover:text-[#f2f2f2]`}
                >
                  {LABELS.shop}
                </Link>
              </div>
            </section>

            {/* Hydration profile */}
            <HydrationProfile f={f} />

            {/* Hero ingredients */}
            {f.ingredients.map((ing, i) => (
              <IngredientSection
                key={ing.name + i}
                ing={ing}
                index={i}
                count={f.ingredients.length}
                formula={f}
                productLink={link}
              />
            ))}

            {/* Back to the table */}
            <div className={`${WRAP} flex justify-center pb-[clamp(40px,5vw,72px)] pt-1`}>
              <button
                type="button"
                onClick={() => scrollToId('formulas')}
                className={`${TECH} min-h-[40px] cursor-pointer border-0 border-b ${INKB} bg-transparent px-0 py-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] ${INK}`}
              >
                ↑ {LABELS.all}
              </button>
            </div>
          </React.Fragment>
        );
      })}

      {/* 5. Note */}
      <div className={`${WRAP} pt-7`}>
        <p className={`m-0 pb-10 pt-2 text-[13px] ${MUTE}`}>{SHOW_PCT ? INNOVATION.note : INNOVATION.noteNoPct}</p>
      </div>
    </div>
  );
};

export default Innovation;
