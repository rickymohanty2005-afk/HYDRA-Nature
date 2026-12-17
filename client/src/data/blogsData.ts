export interface BlogSection {
  heading: string;
  body: string[];
  subpoints?: string[];
  quote?: string;
  takeaway?: string;
}

export interface BlogItem {
  _id: string;
  slug: string;
  title: string;
  subtitle?: string;
  category: 'Skincare Tips' | 'Beauty Trends' | 'Wellness' | 'Ingredients' | 'Brand News';
  coverImage: string;
  coverPosition?: string; // CSS object-position, for photos that crop badly
  publishedAt: string;
  readTime: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  tags: string[];
  excerpt: string;
  sections: BlogSection[];
  keyTakeaways: string[];
  recommendedProduct?: {
    name: string;
    slug: string;
    price: number;
    image: string;
    tag?: string;
  };
}

// Blog posts from the Hydra 24n website prototype (Blog page).
// Images: copy the "images/blogs" folder from the zip into your /public folder.
// Products and prices match the Hydra 24n range; slugs match the prototype product ids.
export const PREDEFINED_BLOGS: BlogItem[] = [
  {
    _id: 'blog-day-night-routine-03',
    slug: 'a-simple-day-and-night-routine',
    title: 'A Simple Day and Night Routine',
    subtitle: 'Three steps in the morning, two at night: the Ultra Radiance routine',
    category: 'Skincare Tips',
    coverImage: '/images/home/blog-day.webp',
    publishedAt: '2026-12-11',
    readTime: '2 min read',
    author: {
      name: 'Hydra 24n Team',
      role: 'Zulynz Beauty Global Pvt Ltd',
      avatar: '/images/home/Logo.png',
    },
    tags: ['Routine', 'Ultra Radiance', 'Day Cream', 'Night Cream', 'Sunscreen'],
    excerpt: 'Three steps in the morning, two at night: the Ultra Radiance routine.',
    keyTakeaways: [
      'Morning: Ultra Radiance Face Wash, then Ultra Radiance Day Cream, then Milky Sunscreen SPF 50 PA+++.',
      'Night: Ultra Radiance Face Wash, then Ultra Radiance Night Cream.',
      'Sunscreen is the last step every morning, about 15 minutes before you go out.',
      'The Night Cream contains retinol, so always wear sunscreen the next morning.',
      'The Face Wash + Day + Night Combo brings the whole routine together at 30% off MRP.',
    ],
    recommendedProduct: {
      name: 'Face Wash + Day + Night Combo',
      slug: 'radiance-combo',
      price: 1494,
      image: '/images/herosection/upcoming-dekstop.webp',
      tag: '30% off',
    },
    sections: [
      {
        heading: '1. Morning: Cleanse, Moisturise, Protect',
        body: [
          'Morning: cleanse with Ultra Radiance Face Wash, moisturise with Day Cream and finish with Milky Sunscreen SPF 50 PA+++.',
        ],
        subpoints: [
          'Ultra Radiance Face Wash: wet your face with lukewarm water, work a small amount into a lather, massage over face and neck for 30 to 60 seconds, then rinse and pat dry.',
          'Ultra Radiance Day Cream: dot a pea-sized amount on forehead, cheeks and chin, then spread with upward strokes until absorbed.',
          'Milky Sunscreen SPF 50 PA+++: use about two finger-lengths for face and neck, and reapply every two hours outdoors and after sweating or swimming.',
        ],
      },
      {
        heading: '2. Night: Cleanse and Renew',
        body: [
          'Night: cleanse again and apply Ultra Radiance Night Cream.',
          'Warm a pea-sized amount of Night Cream between your fingertips and massage it in with upward strokes, avoiding the eye area. It works overnight with retinol, peptides and ceramide.',
        ],
        takeaway: 'The Night Cream contains retinol, so wear sunscreen the next morning.',
      },
      {
        heading: '3. Want to Add More?',
        body: [
          'After cleansing, mist Matcha Face Toner two or three times and pat it in. Then press two or three drops of Brightening Face Serum into face and neck before your cream, morning or night.',
        ],
      },
    ],
  },
  {
    _id: 'blog-korean-formula-02',
    slug: 'korean-formula-made-for-indian-skin',
    title: 'Korean Formula, Made for Indian Skin',
    subtitle: 'Why we pair Korean skincare thinking with ingredients chosen for Indian weather',
    category: 'Ingredients',
    coverImage: '/images/home/blog-ko.webp',
    publishedAt: '2026-12-10',
    readTime: '2 min read',
    author: {
      name: 'Hydra 24n Team',
      role: 'Zulynz Beauty Global Pvt Ltd',
      avatar: '/images/home/Logo.png',
    },
    tags: ['Korean Formula', 'Indian Skin', 'Hydration', 'Rice Water', 'Niacinamide'],
    excerpt: 'Why we pair Korean skincare thinking with ingredients chosen for Indian weather.',
    keyTakeaways: [
      'Indian skin lives with heat, humidity and pollution.',
      'Hydra 24n takes the Korean approach to layering and hydration, and builds it for those conditions.',
      'Key ingredients across the range include rice water, matcha, niacinamide, hyaluronic acid and ceramide.',
      'Every product starts with hydration, then works toward a radiant look.',
    ],
    recommendedProduct: {
      name: 'Brightening Face Serum',
      slug: 'face-serum',
      price: 695,
      image: '/images/innovation/serum.webp',
    },
    sections: [
      {
        heading: '1. Built for Heat, Humidity and Pollution',
        body: [
          'Indian skin lives with heat, humidity and pollution. Hydra 24n takes the Korean approach to layering and hydration, and builds it for those conditions.',
          'Hydra 24n Professional Beauty is fusion skincare, specially designed for Indian climate, weather and lifestyle.',
        ],
      },
      {
        heading: '2. The Korean Way: Hydration First, in Layers',
        body: [
          'Korean skincare builds a routine in light layers rather than one heavy cream: cleanse, tone, treat, moisturise and protect.',
        ],
        subpoints: [
          'Cleanse: Ultra Radiance Face Wash or Brightening Face Wash.',
          'Tone: Matcha Face Toner.',
          'Treat: Brightening Face Serum.',
          'Moisturise: Ultra Radiance Day Cream in the morning, Ultra Radiance Night Cream at night.',
          'Protect: Milky Sunscreen SPF 50 PA+++.',
        ],
        quote: 'Every product starts with hydration, then works toward a radiant look.',
      },
      {
        heading: '3. The Ingredients We Chose',
        body: [
          'Each ingredient was chosen for what it does for skin in Indian weather.',
        ],
        subpoints: [
          'Rice water: a traditional brightener that softens and soothes.',
          'Matcha and green tea: antioxidant-rich leaves that refresh tired-looking skin.',
          'Niacinamide: vitamin B3 that helps skin look more even and refined.',
          'Hyaluronic acid: holds water in the skin for lasting hydration.',
          'Ceramide: a skin-identical lipid that supports the barrier.',
        ],
        takeaway: 'Where Hydration Meets Radiance.',
      },
    ],
  },
  {
    _id: 'blog-grand-launch-01',
    slug: 'hydra24n-launches-in-bhubaneswar',
    title: 'Hydra 24n Launches in Bhubaneswar',
    subtitle: 'The full range arrives together: home care, salon care and the six-step Brightening Facial Kit',
    category: 'Brand News',
    coverImage: '/images/home/blog-lunch.jpeg',
    coverPosition: '50% 30%',
    publishedAt: '2026-11-27',
    readTime: '2 min read',
    author: {
      name: 'Hydra 24n Team',
      role: 'Zulynz Beauty Global Pvt Ltd',
      avatar: '/images/home/Logo.png',
    },
    tags: ['Launch', 'Hydra 24n', 'Brightening Facial Kit', 'Bhubaneswar'],
    excerpt: 'The full range came out together: ten products and the Brightening Facial Kit.',
    keyTakeaways: [
      'Hydra 24n Professional Beauty is the first brand of Zulynz Beauty Global Pvt Ltd.',
      'The launch introduced ten products and the six-step Brightening Facial Kit.',
      'Home-care products start at ₹495; the Brightening Facial Kit is ₹2,999.',
      'Shop on hydra24n.com or at partner salons.',
    ],
    recommendedProduct: {
      name: 'Brightening Facial Kit',
      slug: 'facial-kit',
      price: 2999,
      image: '/images/herosection/launching-dekstop.webp',
      tag: 'New',
    },
    sections: [
      {
        heading: '1. A Brand Made for Indian Skin',
        body: [
          'Our grand launch in Bhubaneswar introduced the complete Hydra 24n range for the first time: the Ultra Radiance home-care line, the Brightening salon line and the six-step Brightening Facial Kit.',
          'Hydra 24n is a female-founded brand from Odisha, part of Startup India and Startup Odisha, made by a team of experienced professional-beauty people.',
        ],
        quote: 'Where Hydration Meets Radiance.',
      },
      {
        heading: '2. The Home-Care Range',
        body: ['Six products for every day, at home.'],
        subpoints: [
          'Ultra Radiance Face Wash, 100 ml: ₹495',
          'Milky Sunscreen SPF 50 PA+++, 50 gm: ₹795',
          'Matcha Face Toner, 100 ml: ₹595',
          'Ultra Radiance Day Cream, 50 gm: ₹745',
          'Brightening Face Serum, 30 ml: ₹695',
          'Ultra Radiance Night Cream, 50 gm: ₹895',
        ],
      },
      {
        heading: '3. The Brightening Salon Range',
        body: ['Made for salon facials, with rice, milk and alpha arbutin across every step.'],
        subpoints: [
          'Brightening Face Wash, 100 ml: ₹845',
          'Brightening Face Gel, 50 gm: ₹585',
          'Brightening Massage Cream, 50 gm: ₹595',
          'Brightening Face Mask, 50 gm: ₹595',
        ],
      },
      {
        heading: '4. The Six-Step Brightening Facial Kit',
        body: ['One red and gold box with everything for a complete brightening facial, for salons and home rituals.'],
        subpoints: [
          'Step 1, Face Wash: cleanse and pat dry.',
          'Step 2, Face Toner: mist and pat in.',
          'Step 3, Face Serum: press in two or three drops.',
          'Step 4, Face Gel: smooth a thin layer.',
          'Step 5, Massage Cream: massage for 8 to 10 minutes, then wipe off.',
          'Step 6, Face Mask: leave on for 10 to 15 minutes, then rinse.',
        ],
        takeaway: 'Six products, one ritual: wash, tone, serum, gel, massage, mask.',
      },
      {
        heading: '5. Where to Buy',
        body: [
          'Shop on hydra24n.com with cash on delivery or online payment through Razorpay, or visit a partner salon. Every order has a 3-day return window from delivery.',
          'Thank you to everyone who joined us.',
        ],
      },
    ],
  },
];

export const getStaticBlogBySlug = (slug: string): BlogItem | undefined => {
  return PREDEFINED_BLOGS.find((b) => b.slug === slug || b._id === slug);
};

export const getRelatedBlogs = (currentSlug: string, count: number = 3): BlogItem[] => {
  return PREDEFINED_BLOGS.filter((b) => b.slug !== currentSlug).slice(0, count);
};
