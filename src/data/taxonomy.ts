import type { Category, ViewKind } from "./types";

/**
 * Default category tree. Subcategories can be edited in the app;
 * user edits are persisted separately and merged at runtime (see store.ts).
 */
export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: "restaurantes",
    name: "Restaurants",
    color: "rest",
    view: "restaurantes",
    hint: "Map, cuisine, price, signature dishes, and visited status",
    subcategories: [
      "Spanish & Tapas",
      "Italian",
      "Japanese",
      "Asian",
      "Mexican & Latin",
      "Middle Eastern & Mediterranean",
      "Burgers",
      "Grill & Steak",
      "Seafood",
      "Vegetarian & Vegan",
      "Fine Dining",
    ],
  },
  {
    id: "cafes-bares",
    name: "Cafés & Bars",
    color: "bares",
    view: "restaurantes",
    hint: "Coffee, breakfast, cocktails, or working spots",
    subcategories: [
      "Specialty Coffee",
      "Breakfast & Brunch",
      "Bakery & Sweets",
      "Cocktail Bars",
      "Wine & Vermouth",
      "Craft Beer",
      "Rooftops & Patios",
      "Work-friendly",
    ],
  },
  {
    id: "viajes",
    name: "Places & Travel",
    color: "viajes",
    view: "destinos",
    hint: "Organized into your own trip groups",
    subcategories: [
      "Destinations",
      "Beaches & Coves",
      "Nature & Hikes",
      "Charming Towns",
      "Viewpoints",
      "Museums & Landmarks",
      "Stays",
      "Weekend Trips",
      "Travel Tips",
    ],
  },
  {
    id: "experiencias",
    name: "Experiences",
    color: "exp",
    view: "retos",
    hint: "Activities and things to do",
    subcategories: [
      "Adventure & Outdoors",
      "Workshops & Classes",
      "Concerts & Festivals",
      "Date Ideas",
      "Group Plans",
      "Wellness & Spa",
      "Seasonal",
    ],
  },
  {
    id: "ver",
    name: "Watch / Listen / Read",
    color: "ver",
    view: "carteles",
    hint: "Poster grid with watched/read status",
    subcategories: ["TV Shows", "Movies", "Documentaries", "Books", "Music", "Podcasts", "Creators & Channels"],
  },
  {
    id: "recetas",
    name: "Recipes",
    color: "rec",
    view: "recetas",
    hint: "Prep time, difficulty, and ingredients",
    subcategories: [
      "Breakfast",
      "Quick (under 20 min)",
      "Mains",
      "Airfryer",
      "Healthy & Meal Prep",
      "Desserts",
      "Drinks & Cocktails",
      "Sauces & Basics",
    ],
  },
  {
    id: "wishlist",
    name: "Wishlist",
    color: "wish",
    view: "escaparate",
    hint: "Price, store link, and bought status",
    subcategories: ["Affordable now", "Save up for", "Dream list"],
  },
  {
    id: "regalos",
    name: "Gifts",
    color: "regalos",
    view: "lista",
    hint: "Gift ideas by person and occasion",
    subcategories: ["Birthdays", "Holidays", "Small treats"],
  },
  {
    id: "casa",
    name: "Home & Decor",
    color: "casa",
    view: "moodboard",
    hint: "Interior and DIY ideas",
    subcategories: ["Living Room", "Bedroom", "Kitchen", "Bathroom", "Patio & Plants", "Organization", "DIY"],
  },
  {
    id: "estilo",
    name: "Style & Care",
    color: "estilo",
    view: "moodboard",
    hint: "Outfits, grooming, and routines",
    subcategories: ["Outfits", "Hair & Grooming", "Skincare", "Fragrance", "Accessories"],
  },
  {
    id: "deporte",
    name: "Fitness & Routines",
    color: "deporte",
    view: "lista",
    hint: "Workouts with duration and level",
    subcategories: ["Gym", "At Home", "Running", "Mobility & Stretching", "Nutrition"],
  },
  {
    id: "utiles",
    name: "Useful",
    color: "utiles",
    view: "lista",
    hint: "Tips, apps, and handy shortcuts",
    subcategories: ["Apps & Websites", "Phone & PC Tips", "Home & Cleaning", "Finance & Saving", "Productivity", "AI & Tools"],
  },
  {
    id: "ideas",
    name: "Ideas to Explore",
    color: "ideas",
    view: "lista",
    hint: "Projects, hobbies, and experiments",
    subcategories: ["Projects & Business", "Hobbies", "Learning", "Creativity"],
  },
];

/** Default inbox for newly saved or uncategorized links. */
export const INBOX_ID = "por-ordenar";
export const INBOX: Category = {
  id: INBOX_ID,
  name: "Inbox",
  color: "new",
  view: "lista",
  hint: "Saved links waiting to be reviewed or categorized",
  subcategories: [],
};

/** Built-in product categories that show brand, exact model, and store links. */
export const PRODUCT_CATEGORIES = ["wishlist", "regalos", "casa", "estilo"];

/** Does this category show product fields (brand, model, store link)? Also true for any "Shop" style list. */
export const isProductCategory = (cat: Pick<Category, "id" | "view">) => PRODUCT_CATEGORIES.includes(cat.id) || cat.view === "escaparate";

/** Display styles a user can pick for any category (built-in or their own). */
export const VIEW_CHOICES: { id: ViewKind; label: string; hint: string }[] = [
  { id: "lista", label: "Photo grid", hint: "Simple grid of covers" },
  { id: "restaurantes", label: "Places with map", hint: "List with map, price and visited" },
  { id: "destinos", label: "Trips with map", hint: "Grouped into trips, with map" },
  { id: "retos", label: "Activities with map", hint: "Grid plus pins on the map" },
  { id: "escaparate", label: "Shop", hint: "Prices, brand, store link, bought" },
  { id: "carteles", label: "Watchlist", hint: "Posters with watched / not yet" },
];

/** Colors a user can pick for a category (keys of PALETTE). */
export const CATEGORY_COLORS = ["rest", "bares", "exp", "wish", "regalos", "estilo", "ideas", "ver", "deporte", "casa", "viajes", "utiles", "rec"];
