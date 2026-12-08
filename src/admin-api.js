import { config } from "./config.js";

const imageExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

async function request(path, { token, json, body, headers = {}, method = "GET" } = {}) {
  const response = await fetch(new URL(path, config.supabaseUrl), {
    method,
    headers: {
      apikey: config.supabasePublishableKey,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(json ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json ? JSON.stringify(json) : body,
    signal: AbortSignal.timeout(45000),
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message ?? data?.msg ?? data?.error_description ?? `요청 실패 (${response.status})`);
    error.status = response.status;
    error.code = data?.error_code ?? data?.code;
    throw error;
  }
  return data;
}

export async function signIn(email, password) {
  const session = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    json: { email, password },
  });
  const membership = await request("/rest/v1/catalog_admins?select=user_id&limit=1", {
    token: session.access_token,
  });
  if (!membership.length) throw new Error("제품 관리 권한이 없는 계정입니다.");
  return session;
}

export function signOut(session) {
  return request("/auth/v1/logout?scope=local", {
    token: session.access_token,
    method: "POST",
  });
}

export function listProducts(session) {
  return request("/rest/v1/products?select=*&order=sort_order.asc,id.asc", {
    token: session.access_token,
  });
}

export async function saveProduct(session, id, product) {
  const path = id == null ? "/rest/v1/products" : `/rest/v1/products?id=eq.${encodeURIComponent(id)}`;
  const rows = await request(path, {
    token: session.access_token,
    method: id == null ? "POST" : "PATCH",
    json: product,
    headers: { Prefer: "return=representation" },
  });
  if (!rows?.[0]) throw new Error("저장 결과를 확인하지 못했습니다. 목록에서 제품 상태를 확인해 주세요.");
  return rows[0];
}

export async function deleteProduct(session, id) {
  const rows = await request(`/rest/v1/products?id=eq.${encodeURIComponent(id)}&select=id`, {
    token: session.access_token,
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
  if (!rows?.length) throw new Error("삭제할 제품이 없거나 삭제 권한이 없습니다.");
}

export function validateImage(file) {
  if (!Object.hasOwn(imageExtensions, file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("사진은 5MB 이하 JPG, PNG, WebP, AVIF 파일만 등록할 수 있습니다.");
  }
}

export async function uploadImage(session, file) {
  validateImage(file);
  const path = `catalog/${crypto.randomUUID()}.${imageExtensions[file.type]}`;
  await request(`/storage/v1/object/product-images/${path}`, {
    token: session.access_token,
    method: "POST",
    body: file,
    headers: { "Content-Type": file.type },
  });
  return path;
}
