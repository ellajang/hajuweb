import { config } from "./config.js";

export const demoProducts = [
  { id: 1, category: "4인치", name: "끈형 작업 안전화", model: "예시 01", season: "사계절", description: "끈으로 착용감을 조절하는 현장용 안전화 예시입니다." },
  { id: 2, category: "5-6인치", name: "끈 없는 작업 안전화", model: "예시 02", season: "사계절", description: "끈을 묶는 과정 없이 신고 벗을 수 있는 작업 안전화 예시입니다." },
  { id: 3, category: "배달조끼", name: "포켓 배달조끼", model: "예시 03", season: "봄/가을", description: "배달 업무 중 소지품을 넣을 수 있는 포켓형 조끼 예시입니다." },
  { id: 4, category: "안전조끼", name: "형광 안전조끼", model: "예시 04", season: "사계절", description: "형광 원단과 반사띠를 사용한 현장용 조끼 예시입니다." },
  { id: 5, category: "겨울 작업복", name: "방한 작업 재킷", model: "예시 05", season: "겨울", description: "겨울철 현장에서 입는 작업 재킷 예시입니다." },
  { id: 6, category: "작업 바지", name: "카고 작업 바지", model: "예시 06", season: "사계절", description: "측면 포켓이 달린 작업 바지 예시입니다." },
];

export const isDemo = !config.supabaseUrl && !config.supabasePublishableKey;

export const productCategories = ["작업복", "안전화"];
const productTypes = new Map([
  ["작업복", ["티셔츠", "조끼", "바지", "자켓"]],
  ["안전화", ["4인치", "5-6인치", "방한화"]],
]);

export function categoryTypes(category) {
  return productTypes.get(category) ?? [];
}
export const productSeasons = ["사계절", "봄/가을", "여름", "겨울"];

export function publicImageUrl(path) {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${new URL(config.supabaseUrl).origin}/storage/v1/object/public/product-images/${encodedPath}`;
}

export async function fetchProducts(signal) {
  if (isDemo) return demoProducts;
  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    throw new Error("Incomplete Supabase configuration");
  }

  const base = new URL(config.supabaseUrl);
  const endpoint = new URL("/rest/v1/products", base);
  endpoint.searchParams.set("select", "id,category,name,model,description,image_path,season,detail_image_paths");
  endpoint.searchParams.set("published", "eq.true");
  endpoint.searchParams.set("order", "sort_order.asc,id.asc");
  const response = await fetch(endpoint, {
    headers: { apikey: config.supabasePublishableKey },
    signal,
  });
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);

  const products = await response.json();
  return products.map(product => ({
    ...product,
    imageUrl: product.image_path ? publicImageUrl(product.image_path) : null,
    detailImageUrls: (product.detail_image_paths ?? []).filter(Boolean).map(publicImageUrl),
  }));
}

const categoryAliases = new Map([
  ["겨울 작업복", "작업복"],
  ["작업 재킷", "작업복"],
  ["작업 바지", "작업복"],
  ["우의", "작업복"],
  ["끈 없는 안전화", "안전화"],
  ["배달조끼", "작업복"],
  ["안전조끼", "작업복"],
  ["작업조끼", "작업복"],
]);

export function catalogCategory(category) {
  for (const [group, types] of productTypes) {
    if (types.includes(category)) return group;
  }
  return categoryAliases.get(category) ?? category;
}

export function catalogType(product) {
  const group = catalogCategory(product.category);
  if (categoryTypes(group).includes(product.category)) return product.category;

  const label = `${product.category} ${product.name} ${product.model}`;
  if (group === "작업복") {
    if (/조끼/.test(label)) return "조끼";
    if (/티\s*셔츠|티셔쓰/.test(label)) return "티셔츠";
    if (/바지/.test(label)) return "바지";
    if (/자켓|재킷|쟈켓/.test(label)) return "자켓";
  }
  if (group === "안전화") {
    if (/방한/.test(label)) return "방한화";
    if (/\b4\s*(?:인치|inch|["″])/i.test(label)) return "4인치";
    if (/\b[56]\s*(?:인치|inch|["″])/i.test(label)) return "5-6인치";
  }
  return "";
}
