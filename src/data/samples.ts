import type { Item } from "./types";

/** Built-in sample cards shown on first launch. Can be cleared from Home. */
const base = { source: "tiktok" as const, url: "https://www.tiktok.com/", tags: [], done: false, status: "listo" as const, sample: true };
const madrid = (neighborhood: string, lat: number, lng: number, address: string) => ({
  path: ["Europe", "Spain", "Madrid", "Madrid", neighborhood],
  lat,
  lng,
  address,
});

export const SAMPLE_ITEMS: Item[] = [
  {
    ...base, id: "s1", createdAt: "2026-09-12T10:00:00Z", url: "https://www.tiktok.com/@example/video/1",
    title: "Casa Moreno", categoryId: "restaurantes", subcategory: "Spanish & Tapas", author: "foodietrips",
    place: madrid("Chamberí", 40.4335, -3.7038, "12 Example St, Madrid"),
    summary: "Neighborhood bar famous for its runny Spanish omelette, which sells out by lunchtime. Best to go before 1:30 PM.",
    details: { cuisine: "Tapas", price: "€", dishes: ["Spanish omelette", "Ham croquettes", "Russian salad"] },
    tags: ["budget"],
  },
  {
    ...base, id: "s2", createdAt: "2026-09-10T10:00:00Z", url: "https://www.tiktok.com/@example/video/2",
    title: "Ramen Kiri", categoryId: "restaurantes", subcategory: "Japanese", author: "madridfoodie",
    place: madrid("Malasaña", 40.4262, -3.7045, "3 Example St, Madrid"),
    summary: "18-hour slow-simmered tonkotsu broth ramen. Small spot, walk-ins only.",
    details: { cuisine: "Ramen", price: "€€", dishes: ["Tonkotsu ramen", "Gyozas"], rating: 4.5 }, done: true,
  },
  {
    ...base, id: "s3", createdAt: "2026-09-08T10:00:00Z", url: "https://www.tiktok.com/@example/video/3",
    title: "La Brasa de Tetuán", categoryId: "restaurantes", subcategory: "Grill & Steak", author: "foodietrips",
    place: madrid("Tetuán", 40.4600, -3.6980, "45 Example St, Madrid"),
    summary: "Charcoal grill steakhouse. The sharing ribeye is the star in every video.",
    details: { cuisine: "Steakhouse", price: "€€", dishes: ["Ribeye steak", "Roasted peppers"] },
  },
  {
    ...base, id: "s4", createdAt: "2026-09-05T10:00:00Z", url: "https://www.tiktok.com/@example/video/4",
    title: "Pizzería Forno", categoryId: "restaurantes", subcategory: "Italian", author: "lisboaeats",
    place: { path: ["Europe", "Portugal", "Lisbon", "Lisbon", "Bairro Alto"], lat: 38.7118, lng: -9.1447, address: "7 Rua Exemplo, Lisbon" },
    summary: "Wood-fired Neapolitan pizza. Great spot for a late dinner.",
    details: { cuisine: "Pizza", price: "€€", dishes: ["Margherita", "Diavola"] },
  },
  {
    ...base, id: "s5", createdAt: "2026-09-20T10:00:00Z", url: "https://www.tiktok.com/@example/video/5",
    title: "Hidden coves in Menorca on foot", categoryId: "viajes", subcategory: "Beaches & Coves", author: "slowtravel",
    place: { path: ["Europe", "Spain", "Balearic Islands", "Menorca"], lat: 39.95, lng: 4.05 },
    summary: "Five southern coves with no car access. Bring water and trail shoes for the Camí de Cavalls.",
    details: {},
  },
  {
    ...base, id: "s6", createdAt: "2026-09-18T10:00:00Z", url: "https://www.tiktok.com/@example/video/6",
    title: "Riad with courtyard and rooftop", categoryId: "viajes", subcategory: "Stays", author: "getaways",
    place: { path: ["Africa", "Morocco", "Marrakesh-Safi", "Marrakesh"], lat: 31.63, lng: -7.99 },
    summary: "Small riad inside the medina with rooftop breakfast included.",
    details: { price: "€€" },
  },
  {
    ...base, id: "s7", createdAt: "2026-09-15T10:00:00Z", title: "The Winter Garden", categoryId: "ver", subcategory: "TV Shows",
    summary: "6-episode mystery miniseries, ideal for a weekend binge.", details: { format: "Series" },
  },
  {
    ...base, id: "s8", createdAt: "2026-09-14T10:00:00Z", title: "Almost Nightfall", categoryId: "ver", subcategory: "Books",
    summary: "Short novel set during a summer in a quiet coastal town.", details: { format: "Book" },
  },
  {
    ...base, id: "s9", createdAt: "2026-09-13T10:00:00Z", title: "Clip-on reading lamp", categoryId: "wishlist", subcategory: "Affordable now",
    summary: "Warm dimmable clip lamp for bedside reading.", details: { price: "$59", store: "Online store" },
  },
  {
    ...base, id: "s10", createdAt: "2026-09-11T10:00:00Z", title: "Trail running shoes", categoryId: "wishlist", subcategory: "Save up for",
    summary: "High-grip outsole built for mountain trails.", details: { price: "$120" },
  },
  {
    ...base, id: "s11", createdAt: "2026-09-09T10:00:00Z", title: "Automatic dive watch", categoryId: "wishlist", subcategory: "Dream list",
    summary: "Iconic steel diver featured across watch channels.", details: { price: "$9,000", brand: "Rolex", model: "Submariner Date 126610LN" },
  },
  {
    ...base, id: "s12", createdAt: "2026-09-07T10:00:00Z", title: "Sunrise hot-air balloon ride", categoryId: "experiencias", subcategory: "Adventure & Outdoors",
    place: { path: ["Europe", "Spain", "Castile and León", "Segovia"] }, summary: "One-hour sunrise flight with breakfast on landing.", details: {}, done: true,
  },
  {
    ...base, id: "s13", createdAt: "2026-09-06T10:00:00Z", title: "Wheel-throwing pottery class", categoryId: "experiencias", subcategory: "Workshops & Classes",
    place: madrid("Lavapiés", 40.4087, -3.7010, ""), summary: "Two-hour pottery wheel session; you keep what you make.", details: {},
  },
  {
    ...base, id: "s14", createdAt: "2026-09-04T10:00:00Z", title: "Lemon & parmesan pasta", categoryId: "recetas", subcategory: "Quick (under 20 min)",
    summary: "Silky pasta with lemon, butter, and parmesan emulsion.",
    details: { minutes: 15, difficulty: "Easy", ingredients: ["Spaghetti", "Lemon", "Butter", "Parmesan", "Black pepper", "Salt"] },
  },
  {
    ...base, id: "s15", createdAt: "2026-09-21T10:00:00Z", title: "Built-in document scanner shortcut", categoryId: "utiles", subcategory: "Phone & PC Tips",
    summary: "Scan any document directly to PDF from the iPhone Files app without extra apps.", details: {},
  },
];
