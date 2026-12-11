export interface CarePlan {
  id: string;
  name: string;
  tagline: string;
  price: number;
  originalPrice?: number;
  delivery: string;
  features: string[];
  popular?: boolean;
}

export const CARE_PLANS: CarePlan[] = [
  {
    id: "starter-guide",
    name: "Care Premium Guide",
    tagline: "The complete digital care library for serious plant parents.",
    price: 299,
    originalPrice: 999,
    delivery: "PDF download after successful payment",
    popular: true,
    features: [
      "Complete GreenNest Plant Care Guide with Grow Bag Sizes PDF",
      "Watering, light, feeding & seasonal schedules for 25+ plants",
      "Troubleshooting cheat sheet for common problems",
      "Pest & disease field guide with organic treatments",
      "Monsoon & summer survival care for Indian gardens",
      "Lifetime access with free updates",
      "Priority support from a GreenNest representative",
    ],
  },
];

export function getCarePlan(id: string | null | undefined): CarePlan | null {
  if (!id) return null;
  return CARE_PLANS.find((plan) => plan.id === id) ?? null;
}

/** How many premium library guides each plan unlocks. */
export const PLAN_TIER: Record<string, number> = {
  "starter-guide": 1,
  "personal-plan": 2,
  "expert-consult": 3,
};

export interface FreeTip {
  id: string;
  icon: "droplet" | "sun" | "soil" | "wind" | "bug" | "prune";
  title: string;
  body: string;
}

export const FREE_TIPS: FreeTip[] = [
  {
    id: "watering",
    icon: "droplet",
    title: "Water by feel, not by calendar",
    body: "Push a finger 2 inches into the soil. Water only when it feels dry at that depth — most indoor plants die from overwatering, not thirst.",
  },
  {
    id: "light",
    icon: "sun",
    title: "Match light before you buy",
    body: "Bright indirect light suits most foliage plants. If a spot is too dark to read a book comfortably at noon, it is too dark for a happy plant.",
  },
  {
    id: "soil",
    icon: "soil",
    title: "Drainage saves roots",
    body: "Always use a pot with a drainage hole and a chunky, airy mix. Soggy roots suffocate faster than dry ones recover.",
  },
  {
    id: "humidity",
    icon: "wind",
    title: "Group plants for humidity",
    body: "Clustering plants raises local humidity naturally. Keep them away from AC vents and hot radiators that dry leaves out.",
  },
  {
    id: "pests",
    icon: "bug",
    title: "Check under the leaves weekly",
    body: "Most pests start on the underside of leaves. A five-minute weekly check catches mealybugs and spider mites before they spread.",
  },
  {
    id: "pruning",
    icon: "prune",
    title: "Prune to encourage growth",
    body: "Pinching back leggy stems sends energy into side shoots. Remove yellow leaves early so they do not invite fungus.",
  },
];

export interface CareGuideSection {
  heading: string;
  points: string[];
}

export interface CareGuide {
  id: string;
  title: string;
  summary: string;
  tier: number;
  readTime: string;
  sections: CareGuideSection[];
}

export const CARE_GUIDES: CareGuide[] = [
  {
    id: "watering-rhythm",
    title: "The 7-Day Watering Rhythm",
    summary: "A repeatable weekly loop that removes the guesswork from watering.",
    tier: 1,
    readTime: "6 min read",
    sections: [
      {
        heading: "The weekly loop",
        points: [
          "Day 1: check every pot at 2-inch depth and water only the dry ones thoroughly until water runs out.",
          "Day 3: spot-check small pots and terracotta, which dry fastest.",
          "Day 7: empty saucers, wipe rims, and reset the cycle.",
        ],
      },
      {
        heading: "Signals you should slow down",
        points: [
          "Yellow lower leaves, soft stems, or fungus gnats mean the soil is staying wet too long.",
          "In winter, cut watering frequency roughly in half for most tropicals.",
        ],
      },
    ],
  },
  {
    id: "reading-light",
    title: "Reading Light in Your Home",
    summary: "Map every window and place each plant where it actually wants to live.",
    tier: 1,
    readTime: "5 min read",
    sections: [
      {
        heading: "Direction matters",
        points: [
          "South and west windows: strong light for succulents, flowering plants, and herbs.",
          "East windows: gentle morning light for most foliage plants.",
          "North windows: low light for snake plants, pothos, and ZZ plants.",
        ],
      },
      {
        heading: "Quick tests",
        points: [
          "Cast a shadow with your hand: sharp shadow means bright, soft shadow means medium, no shadow means low.",
          "Rotate pots a quarter turn weekly so growth stays even.",
        ],
      },
    ],
  },
  {
    id: "soil-repotting",
    title: "Soil, Drainage & Repotting",
    summary: "Build a mix that breathes and know exactly when to size up.",
    tier: 1,
    readTime: "7 min read",
    sections: [
      {
        heading: "A reliable base mix",
        points: [
          "60% coco peat or potting soil, 25% perlite, 15% compost for most houseplants.",
          "Add bark and coarse sand for aroids and succulents respectively.",
        ],
      },
      {
        heading: "When to repot",
        points: [
          "Roots circling the surface, water running straight through, or stalled growth means it is time.",
          "Move up one pot size only — usually 2 inches wider — and repot in early spring.",
        ],
      },
    ],
  },
  {
    id: "feeding-calendar",
    title: "Seasonal Feeding Calendar",
    summary: "Feed generously in growth season and back off before dormancy.",
    tier: 2,
    readTime: "8 min read",
    sections: [
      {
        heading: "Spring & summer",
        points: [
          "Feed every 2 weeks with a balanced liquid fertilizer at half strength.",
          "Flowering plants benefit from a higher-phosphorus feed during bud formation.",
        ],
      },
      {
        heading: "Autumn & winter",
        points: [
          "Reduce to once a month, then pause for most plants through the coldest weeks.",
          "Never feed a dry, stressed, or freshly repotted plant.",
        ],
      },
    ],
  },
  {
    id: "pest-field-guide",
    title: "Pest & Disease Field Guide",
    summary: "Identify the six common culprits and treat them without harsh chemicals.",
    tier: 2,
    readTime: "9 min read",
    sections: [
      {
        heading: "Identify fast",
        points: [
          "White cottony clumps: mealybugs. Fine webbing: spider mites. Sticky residue: aphids or scale.",
          "Brown mushy patches: bacterial rot from overwatering. Powdery white film: mildew from poor airflow.",
        ],
      },
      {
        heading: "Treat gently",
        points: [
          "Isolate the plant, wipe pests with neem oil or soapy water, and repeat every 5 days for 3 rounds.",
          "Improve airflow and let the topsoil dry between waterings to stop recurrence.",
        ],
      },
    ],
  },
  {
    id: "monsoon-summer",
    title: "Monsoon & Summer Survival",
    summary: "Indian season care for balcony and terrace gardens.",
    tier: 2,
    readTime: "6 min read",
    sections: [
      {
        heading: "Monsoon",
        points: [
          "Raise pots on bricks so roots never sit in standing water.",
          "Watch for fungal leaf spots and remove affected leaves immediately.",
        ],
      },
      {
        heading: "Peak summer",
        points: [
          "Water early morning, never at noon. Mulch the topsoil to slow evaporation.",
          "Shade afternoon sun for delicate foliage with a 50% shade net.",
        ],
      },
    ],
  },
  {
    id: "building-collection",
    title: "Building a Collection",
    summary: "Choose plants that thrive together and grow with your space.",
    tier: 3,
    readTime: "10 min read",
    sections: [
      {
        heading: "Start with survivors",
        points: [
          "Begin with pothos, snake plant, ZZ plant, and rubber fig — they forgive mistakes.",
          "Add one 'challenge' plant at a time and only after the first group is stable.",
        ],
      },
      {
        heading: "Design for the long run",
        points: [
          "Vary heights and leaf textures rather than buying ten similar plants.",
          "Keep a simple log of watering, feeding, and repotting dates per plant.",
        ],
      },
    ],
  },
  {
    id: "diagnosing-sick-plant",
    title: "Diagnosing a Sick Plant",
    summary: "A symptom-first decision tree for yellowing, dropping, and wilting.",
    tier: 3,
    readTime: "11 min read",
    sections: [
      {
        heading: "Read the symptom",
        points: [
          "Yellow lower leaves: usually overwatering or nitrogen deficiency.",
          "Crispy edges: underwatering, low humidity, or salt build-up.",
          "Sudden leaf drop: cold drafts, repotting shock, or light change.",
        ],
      },
      {
        heading: "Recovery plan",
        points: [
          "Change one variable at a time and wait 10 days before judging results.",
          "Check roots first — healthy white roots make leaf recovery likely.",
        ],
      },
    ],
  },
];

export function planTier(id: string | null | undefined): number {
  if (!id) return 0;
  return PLAN_TIER[id] ?? 0;
}

/** Plan IDs are embedded in the Cashfree order ID so verification still works if the DB row is missing. */
export function planIdFromOrderId(orderId: string): string | null {
  return CARE_PLANS.find((plan) => orderId.startsWith(`CARE-${plan.id}-`))?.id ?? null;
}

export const CARE_PURCHASES_KEY = "gn-care-purchases";

export type CarePurchaseStatus = "pending" | "paid" | "demo" | "failed";

export interface CarePurchase {
  orderId: string;
  planId: string;
  planName: string;
  amount: number;
  status: CarePurchaseStatus;
  createdAt: string;
}

export function readCarePurchases(): CarePurchase[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CARE_PURCHASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CarePurchase[]) : [];
  } catch {
    return [];
  }
}

export function saveCarePurchase(purchase: CarePurchase) {
  if (typeof window === "undefined") return;
  try {
    const existing = readCarePurchases().filter((p) => p.orderId !== purchase.orderId);
    window.localStorage.setItem(
      CARE_PURCHASES_KEY,
      JSON.stringify([purchase, ...existing].slice(0, 25))
    );
  } catch {
    // localStorage can be unavailable (private mode); purchases are still verified server-side.
  }
}

export function updateCarePurchase(
  orderId: string,
  patch: Partial<Pick<CarePurchase, "status" | "planName" | "amount">>
) {
  if (typeof window === "undefined") return;
  try {
    const purchases = readCarePurchases();
    const next = purchases.map((p) => (p.orderId === orderId ? { ...p, ...patch } : p));
    window.localStorage.setItem(CARE_PURCHASES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
