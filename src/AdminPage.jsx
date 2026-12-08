import { useEffect, useRef, useState } from "react";
import { deleteProduct, listProducts, saveProduct, signIn, signOut, uploadImage, validateImage } from "./admin-api.js";
import { catalogCategory, catalogType, categoryTypes, productCategories, productSeasons, publicImageUrl } from "./catalog.js";
import { config } from "./config.js";
import { ProductDetail, ProductImage } from "./ProductDetail.jsx";

const emptyProduct = {
  name: "", model: "", category: productCategories[0], type: "", season: productSeasons[0],
  description: "", published: false,
};

function AdminLogin({ onSignIn }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      onSignIn(await signIn(fields.get("email").trim(), fields.get("password")));
    } catch (failure) {
      const loginErrors = {
        invalid_credentials: "이 프로젝트의 관리자 이메일과 비밀번호를 확인해 주세요.",
        email_not_confirmed: "이메일 인증이 완료되지 않았습니다. Supabase에서 관리자 계정의 인증 상태를 확인해 주세요.",
      };
      setError(loginErrors[failure.code] ?? failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form admin-login" onSubmit={submit}>
      <label>이메일<input name="email" type="email" autoComplete="username" required /></label>
      <label>비밀번호<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert" className="admin-error">{error}</p>}
      <button type="submit" className="admin-primary" disabled={busy}>{busy ? "로그인 중…" : "로그인"}</button>
      <a className="admin-home-link" href="/">홈페이지로 이동</a>
    </form>
  );
}

function ProductPreview({ fields, cover, details, onClose }) {
  const dialog = useRef(null);
  const [product, setProduct] = useState(null);

  useEffect(() => {
    const objectUrls = [];
    function photoUrl(photo) {
      if (typeof photo === "string") return publicImageUrl(photo);
      const url = URL.createObjectURL(photo);
      objectUrls.push(url);
      return url;
    }

    setProduct({
      ...fields,
      category: fields.type || fields.category,
      name: fields.name.trim() || "제품명 미입력",
      model: fields.model.trim() || "—",
      description: fields.description.trim(),
      imageUrl: cover ? photoUrl(cover) : null,
      detailImageUrls: details.map(photoUrl),
    });
    return () => objectUrls.forEach(url => URL.revokeObjectURL(url));
  }, [fields, cover, details]);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="admin-preview" aria-labelledby="admin-preview-title" onClose={onClose}>
      <div className="admin-preview-bar">
        <h2 id="admin-preview-title">제품 상세 미리보기</h2>
        <button type="button" autoFocus onClick={() => dialog.current.close()}>편집으로 돌아가기</button>
      </div>
      {product && <ProductDetail product={product} />}
    </dialog>
  );
}

function ProductEditor({ product, session, onSaved, onBack, onExpired }) {
  const [fields, setFields] = useState(() => product ? {
    ...emptyProduct,
    ...product,
    category: catalogCategory(product.category),
    type: catalogType(product),
  } : emptyProduct);
  const types = categoryTypes(fields.category);
  const isSafetyFootwear = fields.category === "안전화";
  const typeLabel = isSafetyFootwear ? "안전화 규격" : "작업복 종류";
  const [cover, setCover] = useState(product?.image_path ?? null);
  const [details, setDetails] = useState(product?.detail_image_paths ?? []);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(key, value) {
    setFields(current => ({ ...current, [key]: value, ...(key === "category" && { type: "" }) }));
  }

  function pickImages(event, multiple) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    try {
      files.forEach(validateImage);
      if (multiple) setDetails(current => [...current, ...files]);
      else setCover(files[0]);
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!fields.name.trim() || !fields.model.trim()) {
      setError("제품명과 모델명을 입력해 주세요.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      let imagePath = cover;
      if (cover instanceof File) {
        imagePath = await uploadImage(session, cover);
        setCover(imagePath);
      }
      const imagePaths = [];
      for (const [index, photo] of details.entries()) {
        const path = photo instanceof File ? await uploadImage(session, photo) : photo;
        imagePaths.push(path);
        setDetails(current => current.map((item, i) => i === index ? path : item));
      }
      const saved = await saveProduct(session, product?.id, {
        name: fields.name.trim(),
        model: fields.model.trim(),
        category: fields.type || fields.category,
        season: isSafetyFootwear ? productSeasons[0] : fields.season,
        description: fields.description.trim(),
        published: fields.published,
        image_path: imagePath,
        detail_image_paths: imagePaths,
      });
      onSaved(saved);
    } catch (failure) {
      if (failure.status === 401) {
        setError("로그인이 만료됐습니다. 아래 버튼으로 다시 로그인해 주세요.");
      } else {
        setError(failure.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="admin-actions admin-toolbar">
        <button type="button" onClick={onBack} disabled={busy}>뒤로가기</button>
      </div>
      <form className="admin-form" onSubmit={submit}>
        <h2>{product ? "제품 수정" : "새 제품 등록"}</h2>
        <fieldset disabled={busy}>
          <div className="admin-fields">
            <label>제품명<input value={fields.name} onChange={event => update("name", event.target.value)} required /></label>
            <label>모델명<input value={fields.model} onChange={event => update("model", event.target.value)} required /></label>
          </div>
          <section className="admin-classification" aria-labelledby="admin-classification-title">
            <h3 id="admin-classification-title">제품 분류</h3>
            <div className="admin-classification-fields">
              <label>카테고리
                <select value={fields.category} onChange={event => update("category", event.target.value)}>
                  {[...new Set([...productCategories, fields.category])].map(value => <option key={value}>{value}</option>)}
                </select>
              </label>
              {!isSafetyFootwear && (
                <label>계절
                  <select value={fields.season} onChange={event => update("season", event.target.value)}>
                    {productSeasons.map(value => <option key={value}>{value}</option>)}
                  </select>
                </label>
              )}
              {types.length > 0 && (
                <label>{typeLabel}
                  <select value={fields.type} onChange={event => update("type", event.target.value)}
                    required={!product || fields.category !== catalogCategory(product.category)}>
                    <option value="">{typeLabel} 선택</option>
                    {types.map(value => <option key={value}>{value}</option>)}
                  </select>
                </label>
              )}
            </div>
          </section>
          <label>제품 설명<textarea rows="5" value={fields.description} onChange={event => update("description", event.target.value)} /></label>
          <div className="admin-photos">
            <div>
              <label>대표 사진<input type="file" accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={event => pickImages(event, false)} /></label>
              {cover && <PhotoItem image={cover} label="대표 사진" onRemove={() => setCover(null)} />}
            </div>
            <div>
              <label>상세 사진<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple
                onChange={event => pickImages(event, true)} /></label>
              {details.map((image, index) => (
                <PhotoItem key={index} image={image} label={`상세 사진 ${index + 1}`} position={index + 1}
                  onRemove={() => setDetails(current => current.filter((_, i) => i !== index))} />
              ))}
            </div>
            <small>대표 사진 다음에 상세 사진이 번호 순서대로 표시됩니다. 사진 한 장당 최대 5MB. JPG, PNG, WebP, AVIF를 지원합니다.</small>
          </div>
          <label className="admin-publish">
            <input type="checkbox" checked={fields.published} onChange={event => update("published", event.target.checked)} />
            홈페이지에 공개
          </label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <div className="admin-actions">
            {error.startsWith("로그인이 만료") && <button type="button" onClick={onExpired}>다시 로그인</button>}
            <button className="admin-preview-trigger" type="button" onClick={() => setPreviewOpen(true)}>
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor"
                strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="4.5" />
                <path d="m12 12 4 4" />
              </svg>
              미리보기
            </button>
            <div className="admin-save-actions">
              <button className="admin-primary" type="submit">{busy ? "저장 중…" : fields.published ? "저장 및 공개" : "비공개로 저장"}</button>
            </div>
          </div>
        </fieldset>
      </form>
      {previewOpen && <ProductPreview fields={fields} cover={cover} details={details} onClose={() => setPreviewOpen(false)} />}
    </>
  );
}

function PhotoItem({ image, label, position, onRemove }) {
  return (
    <div className="admin-photo">
      <div className="admin-photo-label">
        {position && <span className="admin-photo-number" aria-label={`상세 사진 ${position}번`}>{position}</span>}
        {typeof image === "string" ? <img src={publicImageUrl(image)} alt={label} /> : <span>{image.name}</span>}
      </div>
      <button type="button" onClick={onRemove} aria-label={`${label} 제거`}>제거</button>
    </div>
  );
}

function AdminCatalog({ session, onSignOut }) {
  const [products, setProducts] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editor, setEditor] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const deleting = deletingId !== null;
  const term = query.trim().toLowerCase();
  const visibleProducts = (products ?? []).filter(product =>
    (!category || catalogCategory(product.category) === category) &&
    (product.name.toLowerCase().includes(term) || product.model.toLowerCase().includes(term))
  );

  useEffect(() => {
    let active = true;
    listProducts(session).then(items => {
      if (active) setProducts(items);
    }).catch(failure => {
      if (active) setError(failure.message);
    });
    return () => { active = false; };
  }, [session, attempt]);

  function onSaved(saved) {
    setProducts(current => {
      const updated = current.filter(item => item.id !== saved.id).concat(saved);
      return updated.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    });
    setEditor(null);
    setMessage(saved.published ? "저장했습니다. 공개 제품 목록에 표시됩니다." : "비공개로 저장했습니다.");
  }

  async function removeProduct(product) {
    if (deleting || !window.confirm(`‘${product.name}’ (${product.model}) 제품을 삭제할까요? 삭제 후에는 복구할 수 없습니다.`)) return;

    setDeletingId(product.id);
    setDeleteError("");
    setMessage("");
    try {
      await deleteProduct(session, product.id);
      setProducts(current => current.filter(item => item.id !== product.id));
      setMessage(`‘${product.name}’ 제품을 삭제했습니다.`);
    } catch (failure) {
      setDeleteError(failure.status === 401
        ? "로그인이 만료됐습니다. 로그아웃한 뒤 다시 로그인해 주세요."
        : `‘${product.name}’ 제품의 삭제를 확인하지 못했습니다. ${failure.message}`);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      {!editor && <div className="admin-actions admin-toolbar">
        <button onClick={onSignOut} disabled={deleting}>로그아웃</button>
      </div>}
      {editor ? (
        <ProductEditor product={editor.product} session={session} onSaved={onSaved}
          onBack={() => setEditor(null)} onExpired={onSignOut} />
      ) : (
        <section aria-labelledby="admin-products-title">
          <div className="admin-list-heading">
            <h2 id="admin-products-title">제품 목록</h2>
            {products && (
              <button className="admin-primary" disabled={deleting} onClick={() => { setMessage(""); setDeleteError(""); setEditor({}); }}>
                <span aria-hidden="true">+ </span>새 제품 등록
              </button>
            )}
          </div>
          {products && (
            <div className="admin-filters">
              <div className="admin-category-filters" role="group" aria-label="제품 카테고리">
                {["", ...productCategories].map(value => (
                  <button key={value} type="button" aria-pressed={category === value}
                    onClick={() => setCategory(value)}>{value || "전체"}</button>
                ))}
              </div>
              <label className="search">
                <span className="sr-only">제품명 또는 모델명 검색</span>
                <input type="search" placeholder="제품명 또는 모델명 검색" value={query}
                  onChange={event => setQuery(event.target.value)} />
              </label>
            </div>
          )}
          {message && <p role="status">{message}</p>}
          {deleteError && <p role="alert" className="admin-error">{deleteError}</p>}
          {error && <p role="alert" className="admin-error">{error} <button onClick={() => {
            setError("");
            setAttempt(current => current + 1);
          }}>다시 시도</button></p>}
          {!products && !error && <p role="status">제품을 불러오는 중입니다.</p>}
          {products?.length === 0 && <p>아직 등록한 제품이 없습니다.</p>}
          {products?.length > 0 && visibleProducts.length === 0 && <p role="status">조건에 맞는 제품이 없습니다.</p>}
          <ul className="admin-products">
            {visibleProducts.map(product => (
              <li key={product.id}>
                <div className="admin-product-summary">
                  <div className="admin-product-thumbnail" aria-hidden="true">
                    {product.image_path ? (
                      <ProductImage key={product.image_path} imageUrl={publicImageUrl(product.image_path)} alt="" />
                    ) : <span>사진 없음</span>}
                  </div>
                  <div>
                    <strong>{product.name}</strong>
                    <small>{product.model} · {catalogCategory(product.category)} · {product.published ? "공개" : "비공개"}</small>
                  </div>
                </div>
                <div className="admin-actions">
                  <button disabled={deleting} onClick={() => { setMessage(""); setDeleteError(""); setEditor({ product }); }}
                    aria-label={`${product.name} 수정`}>수정</button>
                  <button type="button" className="admin-danger" disabled={deleting} onClick={() => removeProduct(product)}
                    aria-label={`${product.name} ${deletingId === product.id ? "삭제 중" : "삭제"}`}>
                    {deletingId === product.id ? "삭제 중…" : "삭제"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function AdminPage() {
  const [session, setSession] = useState(null);
  const configured = config.supabaseUrl && config.supabasePublishableKey;

  useEffect(() => {
    document.title = "관리자 페이지 | 하주상사";
  }, []);

  function endSession() {
    setSession(null);
    signOut(session).catch(() => {});
  }

  return (
    <section className={session ? "wrap admin-page" : "wrap admin-page admin-page-guest"} aria-labelledby="admin-title">
      <h1 id="admin-title">{session ? "제품 관리" : "관리자 페이지"}</h1>
      {!configured && <p>Supabase 프로젝트 URL과 Publishable key를 설정하면 관리자 로그인을 사용할 수 있습니다.</p>}
      {configured && (session
        ? <AdminCatalog session={session} onSignOut={endSession} />
        : <AdminLogin onSignIn={setSession} />)}
    </section>
  );
}
