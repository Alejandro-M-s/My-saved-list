/** How each category is displayed. */
export type ViewKind =
  | "restaurantes" // list + map, visited / to try
  | "destinos" // large covers grouped by trip
  | "carteles" // poster grid (shows, books...)
  | "escaparate" // products with price
  | "retos" // checklist of experiences
  | "recetas" // time, difficulty, ingredients
  | "moodboard" // image grid
  | "lista"; // compact list

export interface Category {
  id: string;
  name: string;
  /** Color key in styles.css: --c-<color> and --c-<color>-i */
  color: string;
  view: ViewKind;
  hint: string;
  subcategories: string[];
}

/** Hierarchical location from general to specific: ["Europe", "Spain", "Madrid", "Madrid", "Chamberí"]. */
export interface Place {
  path: string[];
  address?: string;
  lat?: number;
  lng?: number;
}

/** Card enrichment status. */
export type EnrichStatus = "pendiente" | "procesando" | "listo" | "revisar" | "elegir";

export const isPending = (s: EnrichStatus) => s === "pendiente" || s === "procesando";

/** Carousel photo. keep = false hides it without deleting. */
export interface Photo {
  url: string;
  keep: boolean;
  /** Options carousel: cover/intro slide explaining the list (not an option itself). */
  intro?: boolean;
}

/**
 * How a photo carousel is interpreted:
 * - "guia": sequential guide/steps. Single card combining all kept slides.
 * - "opciones": multiple options. Each kept photo becomes its own card.
 */
export type CarouselKind = "guia" | "opciones";

/** One item listed inside a multi-pick guide. */
export interface Pick {
  name: string;
  note?: string;
  price?: string;
  link?: string;
}

export interface Item {
  id: string;
  url: string;
  source: "tiktok" | "otro";
  createdAt: string;
  /** Public metadata fetched on save before AI enrichment. */
  author?: string;
  thumbnail?: string;
  caption?: string;
  /** Carousel photos in order. The cover is the first kept photo. */
  photos?: Photo[];
  /** Optional Google Drive backup video link. */
  videoDrive?: string;

  title: string;
  categoryId: string;
  subcategory?: string;
  place?: Place;
  tags: string[];
  summary?: string;
  note?: string;
  done: boolean;
  status: EnrichStatus;

  /** Category-specific structured metadata. All fields optional. */
  details: {
    cuisine?: string;
    price?: string; // "$", "$$", "€59"...
    dishes?: string[];
    rating?: number;
    store?: string;
    minutes?: number;
    difficulty?: "Easy" | "Medium" | "Hard" | "Fácil" | "Media" | "Difícil";
    ingredients?: string[];
    format?: string; // Series, Book, Podcast...
    /** Products (Wishlist, Gifts, Home, Style): concrete details for buying. */
    brand?: string;
    model?: string;
    year?: number;
    /** Product or official webpage link. */
    link?: string;
    /** Multi-item guides (watches, restaurants, shops...): one entry per pick. */
    picks?: Pick[];
    /** Key takeaways or steps from an explanatory video/article. */
    points?: string[];
    /** Deep research request from the app. */
    investigar?: string;
    /** Carousel mode selected by the user. */
    carrusel?: CarouselKind;
    /** Revision instructions from the user. */
    indicaciones?: string;
    /** Request to re-analyze from scratch with updated note. */
    releer?: true;
    /** Show on the general map even if category has no map of its own. */
    enMapa?: boolean;
    /** Travel grouping name. */
    grupo?: string;
  };
  /** Built-in sample item that can be cleared with one click. */
  sample?: boolean;
}
