import { z } from "zod";
import { CARE_PLANS } from "./care-tips";
import { GROW_BAG_SIZE_GUIDE } from "./catalog-data";

const proofPointSchema = z.object({
  icon: z.enum(["leaf", "shield", "support", "truck"]),
  label: z.string(),
});

const placeSchema = z.object({
  name: z.string(),
  description: z.string(),
  image: z.string(),
  icon: z.enum([
    "home",
    "building",
    "briefcase",
    "store",
    "fitness",
    "hotel",
    "restaurant",
    "school",
    "sun",
  ]),
});

const homeSectionSchemas = {
  offers: z.object({
    careLabel: z.string(),
    careCopy: z.string(),
    careHref: z.string(),
    careAction: z.string(),
    growBagLabel: z.string(),
    growBagCopy: z.string(),
    growBagHref: z.string(),
    growBagAction: z.string(),
  }),
  hero: z.object({
    eyebrow: z.string(),
    headingLead: z.string(),
    headingHighlight: z.string(),
    headingTail: z.string(),
    description: z.string(),
    primaryCtaLabel: z.string(),
    primaryCtaHref: z.string(),
    secondaryCtaLabel: z.string(),
    secondaryCtaHref: z.string(),
    imageUrl: z.string(),
    imageAlt: z.string(),
    proofPoints: z.array(proofPointSchema),
  }),
  products: z.object({
    title: z.string(),
    description: z.string(),
    viewAllLabel: z.string(),
    viewAllHref: z.string(),
  }),
  grow_bag_marquee: z.object({
    types: z.array(z.string()),
    sizes: z.array(z.object({ size: z.string(), plants: z.string() })),
  }),
  grow_bag_sizes: z.object({
    eyebrow: z.string(),
    title: z.string(),
    description: z.string(),
    note: z.string(),
    ctaLabel: z.string(),
    ctaHref: z.string(),
  }),
  spaces_we_serve: z.object({
    eyebrow: z.string(),
    title: z.string(),
    description: z.string(),
    places: z.array(placeSchema),
    viewMoreLabel: z.string(),
    viewLessLabel: z.string(),
    contactLabel: z.string(),
    contactHref: z.string(),
  }),
  about: z.object({
    imageUrl: z.string(),
    imageAlt: z.string(),
    eyebrow: z.string(),
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    ctaLabel: z.string(),
    ctaHref: z.string(),
  }),
  care_guide: z.object({
    imageUrl: z.string(),
    imageAlt: z.string(),
    secondaryImageUrl: z.string(),
    secondaryImageAlt: z.string(),
    badge: z.string(),
    eyebrow: z.string(),
    title: z.string(),
    description: z.string(),
    features: z.array(z.string()),
    buttonLabel: z.string(),
    buttonHref: z.string(),
    paymentNote: z.string(),
    benefits: z.array(z.string()),
  }),
  faq: z.object({
    eyebrow: z.string(),
    title: z.string(),
    description: z.string(),
    helpLabel: z.string(),
    helpHref: z.string(),
  }),
  promo: z.object({
    title: z.string(),
    description: z.string(),
    buttonLabel: z.string(),
    buttonHref: z.string(),
  }),
  blog: z.object({
    title: z.string(),
    viewAllLabel: z.string(),
    viewAllHref: z.string(),
  }),
};

export const HOME_CONTENT_DEFAULTS = {
  offers: {
    careLabel: "Offer",
    careCopy: "Plant care tips guide now just",
    careHref: "/plant-care-tips",
    careAction: "View offer",
    growBagLabel: "Grow bags",
    growBagCopy: "All types available · wholesale & retail ·",
    growBagHref: "/categories/grow-bags",
    growBagAction: "Shop",
  },
  hero: {
    eyebrow: "Bring Nature Home",
    headingLead: "Bring living green into",
    headingHighlight: "every",
    headingTail: "corner.",
    description:
      "Premium quality plants for a healthier, happier, and more beautiful space — delivered directly from our nursery with zero-friction guest checkout.",
    primaryCtaLabel: "Shop All Plants",
    primaryCtaHref: "/shop",
    secondaryCtaLabel: "▶ Learn More",
    secondaryCtaHref: "/about",
    imageUrl: "/calathea plant.jpg",
    imageAlt: "Calathea plant in a pot",
    proofPoints: [
      { icon: "leaf", label: "Premium Quality Plants" },
      { icon: "shield", label: "Trusted by Garden Lovers" },
      { icon: "support", label: "Expert Support" },
      { icon: "truck", label: "Fast & Reliable Delivery" },
    ],
  },
  products: {
    title: "All Plants & Grow Bags",
    description:
      "Choose With Pot (100%), Plastic Cover (60%), or Cuttings (50%) — Grow Bags ₹{{bag_mrp}} → ₹{{bag_offer}}/kg.",
    viewAllLabel: "View All",
    viewAllHref: "/shop",
  },
  grow_bag_marquee: {
    types: [
      "UV-Stabilized HDPE Grow Bags",
      "Nursery Grow Bags",
      "Terrace Garden Grow Bags",
      "Kitchen Garden Grow Bags",
    ],
    sizes: GROW_BAG_SIZE_GUIDE,
  },
  grow_bag_sizes: {
    eyebrow: "Grow bag guide",
    title: "Common grow bag sizes and suitable plants",
    description:
      "An expanded list of common grow bag sizes, including small, medium, large and extra-large variants suitable for home gardening, terrace gardening and commercial farming.",
    note: "These sizes are general guidelines. Match the bag to the plant's mature root depth and spacing needs: herbs and leafy greens do well in 6–10 inch bags, tomatoes and brinjals prefer 12–15 inches, while banana, papaya and fruit plants need 18 inches or more. Always ensure good drainage and use a well-draining potting mix.",
    ctaLabel: "Shop grow bags",
    ctaHref: "/categories/grow-bags",
  },
  spaces_we_serve: {
    eyebrow: "Where We Serve",
    title: "Green spaces for every kind of place",
    description:
      "Homes, villas, offices, gyms, shops, hotels, schools, and rooftops — we help any space grow greener.",
    places: [
      {
        name: "Houses & Apartments",
        description: "Balconies, windowsills, and living rooms turned green.",
        image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=70",
        icon: "home",
      },
      {
        name: "Villas & Bungalows",
        description: "Full garden layouts, lawns, and outdoor living spaces.",
        image: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=70",
        icon: "building",
      },
      {
        name: "Offices & Workspaces",
        description: "Desk plants, reception greenery, and low-maintenance interiors.",
        image: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=70",
        icon: "briefcase",
      },
      {
        name: "Commercial Spaces",
        description: "Shops, showrooms, and malls that want a welcoming green look.",
        image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=70",
        icon: "store",
      },
      {
        name: "Gyms & Fitness Studios",
        description: "Fresh, hardy greenery that handles warm, busy interiors.",
        image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=70",
        icon: "fitness",
      },
      {
        name: "Hotels & Restaurants",
        description: "Lobbies, courtyards, and dining areas styled with plants.",
        image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=70",
        icon: "hotel",
      },
      {
        name: "Cafés & Food Courts",
        description: "Cosy plant corners, herb planters, and terrace greenery.",
        image: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=70",
        icon: "restaurant",
      },
      {
        name: "Schools & Institutions",
        description: "Safe, easy-care plants for classrooms and shared spaces.",
        image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=70",
        icon: "school",
      },
      {
        name: "Terrace & Rooftop Gardens",
        description: "Terrace-ready plants, grow bags, and sun-friendly setups.",
        image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=70",
        icon: "sun",
      },
    ],
    viewMoreLabel: "View More",
    viewLessLabel: "View Less",
    contactLabel: "Plan your green space with us",
    contactHref: "/contact",
  },
  about: {
    imageUrl: "/calathea plant.jpg",
    imageAlt: "About GreenNest botanical nursery",
    eyebrow: "About GreenNest",
    title: "Growing Greener Spaces, One Plant at a Time.",
    description:
      "GreenNest is a plant and gardening destination dedicated to bringing nature closer to everyday life. From nursery-grown indoor and outdoor plants to propagation cuttings and UV-stabilized grow bags, we make it easy to create healthier, greener spaces.",
    tags: [
      "Nursery-Grown Plants",
      "UV-Stabilized Grow Bags (₹{{bag_mrp}} → ₹{{bag_offer}}/kg)",
    ],
    ctaLabel: "Explore Our Story",
    ctaHref: "/about",
  },
  care_guide: {
    imageUrl: "/calathea plant.jpg",
    imageAlt: "GreenNest plant care guide",
    secondaryImageUrl: "/aloevera plant.png",
    secondaryImageAlt: "Aloe vera plant",
    badge: "PDF guide",
    eyebrow: "Plant care PDF",
    title: "Every plant answer, in one beautiful guide.",
    description:
      "Watering, light, repotting, pests, and seasonal care for 25+ plants — plus grow bag sizes. Delivered as a PDF right after payment.",
    features: CARE_PLANS[0].features,
    buttonLabel: "Get the guide",
    buttonHref: "/plant-care-tips",
    paymentNote: "Secure checkout · Instant download",
    benefits: ["Instant PDF download", "Free lifetime updates", "Priority support"],
  },
  faq: {
    eyebrow: "Frequently Asked Questions",
    title: "Answers for every kind of gardener.",
    description:
      "From choosing the right plant to delivery and plant care, here are answers to the questions we hear most often.",
    helpLabel: "Visit the Help Center",
    helpHref: "/support",
  },
  promo: {
    title: "A Greener Home. A Happier You.",
    description: "Let nature be part of your life.",
    buttonLabel: "Shop Now",
    buttonHref: "/shop",
  },
  blog: {
    title: "Gardening Guides & Plant Care",
    viewAllLabel: "View All →",
    viewAllHref: "/blog",
  },
} satisfies {
  [K in keyof typeof homeSectionSchemas]: z.infer<(typeof homeSectionSchemas)[K]>;
};

export type HomepageContent = {
  [K in keyof typeof homeSectionSchemas]: z.infer<(typeof homeSectionSchemas)[K]>;
};
export type ResolvedHomepageContent = HomepageContent & {
  enabled: Record<keyof HomepageContent, boolean>;
};
export type SpacesWeServeContent = HomepageContent["spaces_we_serve"];
export type GrowBagMarqueeContent = HomepageContent["grow_bag_marquee"];

export const HOMEPAGE_SECTION_SEEDS = Object.entries(HOME_CONTENT_DEFAULTS).map(
  ([section_key, content], index) => ({
    section_key,
    title: section_key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
    content,
    display_order: (index + 1) * 10,
    is_active: true,
  })
);

export const HOMEPAGE_FAQ_SEEDS = [
  {
    question: "How do I choose the right plant for my home?",
    answer:
      "Consider the amount of natural light, available space, and how often you can water. Indoor plants such as Aglaonema and Philodendron suit lower-light homes, while outdoor plants and succulents generally need brighter conditions.",
  },
  {
    question: "Do you deliver plants across India?",
    answer:
      "Delivery availability depends on your location and the plant type. Enter your delivery address during checkout to confirm shipping availability and see the applicable delivery charge.",
  },
  {
    question: "How are plants packed for delivery?",
    answer:
      "Plants are securely packed to protect the foliage, soil, and pots during transit. Grow bags and heavier items are packed separately where required.",
  },
  {
    question: "What should I do when my plant arrives?",
    answer:
      "Open the package carefully, remove loose packing material, and place the plant in bright, indirect light for a day. Check the soil moisture and avoid repotting or fertilizing immediately.",
  },
  {
    question: "What is included with a cutting or grow bag order?",
    answer:
      "Each product page lists exactly what is included. A cutting may be offered with or without a pot or growing medium, while grow bags are sold at ₹{{bag_offer}}/kg (MRP ₹{{bag_mrp}}) unless otherwise shown.",
  },
  {
    question: "Can I get help if my plant arrives damaged?",
    answer:
      "Yes. Please contact us through the Help Center and include your order number and clear photos of the package and plant. Our support team will review the issue and guide you on the next steps.",
  },
].map((faq, index) => ({
  ...faq,
  id: `home-faq-${index + 1}`,
  category: "Storefront",
  display_order: (index + 1) * 10,
  is_active: true,
}));

type HomepageSectionRow = {
  section_key: string;
  content: unknown;
  is_active?: boolean | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseSection<T extends z.ZodObject<z.ZodRawShape>>(
  key: string,
  schema: T,
  defaults: z.infer<T>,
  rows: Map<string, unknown>
): z.infer<T> {
  const rawContent = rows.get(key);
  const overrides = isRecord(rawContent) ? rawContent : {};
  const parsed = schema.safeParse({ ...defaults, ...overrides });
  if (!parsed.success) {
    console.error(`Invalid homepage section content for "${key}":`, parsed.error.issues);
    return defaults;
  }
  return parsed.data;
}

export function resolveHomepageContent(rows: HomepageSectionRow[]): ResolvedHomepageContent {
  const contentByKey = new Map(rows.map((row) => [row.section_key, row.content]));
  const enabledByKey = new Map(rows.map((row) => [row.section_key, row.is_active !== false]));
  return {
    offers: parseSection("offers", homeSectionSchemas.offers, HOME_CONTENT_DEFAULTS.offers, contentByKey),
    hero: parseSection("hero", homeSectionSchemas.hero, HOME_CONTENT_DEFAULTS.hero, contentByKey),
    products: parseSection(
      "products",
      homeSectionSchemas.products,
      HOME_CONTENT_DEFAULTS.products,
      contentByKey
    ),
    grow_bag_marquee: parseSection(
      "grow_bag_marquee",
      homeSectionSchemas.grow_bag_marquee,
      HOME_CONTENT_DEFAULTS.grow_bag_marquee,
      contentByKey
    ),
    grow_bag_sizes: parseSection(
      "grow_bag_sizes",
      homeSectionSchemas.grow_bag_sizes,
      HOME_CONTENT_DEFAULTS.grow_bag_sizes,
      contentByKey
    ),
    spaces_we_serve: parseSection(
      "spaces_we_serve",
      homeSectionSchemas.spaces_we_serve,
      HOME_CONTENT_DEFAULTS.spaces_we_serve,
      contentByKey
    ),
    about: parseSection("about", homeSectionSchemas.about, HOME_CONTENT_DEFAULTS.about, contentByKey),
    care_guide: parseSection(
      "care_guide",
      homeSectionSchemas.care_guide,
      HOME_CONTENT_DEFAULTS.care_guide,
      contentByKey
    ),
    faq: parseSection("faq", homeSectionSchemas.faq, HOME_CONTENT_DEFAULTS.faq, contentByKey),
    promo: parseSection("promo", homeSectionSchemas.promo, HOME_CONTENT_DEFAULTS.promo, contentByKey),
    blog: parseSection("blog", homeSectionSchemas.blog, HOME_CONTENT_DEFAULTS.blog, contentByKey),
    enabled: {
      offers: enabledByKey.get("offers") ?? true,
      hero: enabledByKey.get("hero") ?? true,
      products: enabledByKey.get("products") ?? true,
      grow_bag_marquee: enabledByKey.get("grow_bag_marquee") ?? true,
      grow_bag_sizes: enabledByKey.get("grow_bag_sizes") ?? true,
      spaces_we_serve: enabledByKey.get("spaces_we_serve") ?? true,
      about: enabledByKey.get("about") ?? true,
      care_guide: enabledByKey.get("care_guide") ?? true,
      faq: enabledByKey.get("faq") ?? true,
      promo: enabledByKey.get("promo") ?? true,
      blog: enabledByKey.get("blog") ?? true,
    },
  };
}
