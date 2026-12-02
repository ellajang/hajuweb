import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { catalogCategory, catalogType, categoryTypes, demoProducts, fetchProducts, isDemo, productCategories, productSeasons } from "./catalog.js";
import { AdminPage } from "./AdminPage.jsx";
import { config } from "./config.js";
import { ProductDetail, ProductImage, ProductListLink } from "./ProductDetail.jsx";
import { KakaoMap } from "./KakaoMap.jsx";
import "./style.css";

function Brand() {
  return <a className="brand" href="/">하주상사</a>;
}

const seasons = ["", ...productSeasons.slice(1)];
const categories = ["", ...productCategories];
function readFilters() {
  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get("category") ?? "",
    season: params.get("season") ?? "",
    type: params.get("type") ?? "",
  };
}

function useProducts() {
  const [products, setProducts] = useState(isDemo ? demoProducts : null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (isDemo) return;
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), 10000);
    let active = true;

    fetchProducts(request.signal)
      .then(items => { if (active) setProducts(items); })
      .catch(() => { if (active) setError(true); })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
      request.abort();
    };
  }, [attempt]);

  function retry() {
    setError(false);
    setAttempt(previous => previous + 1);
  }

  return { products, error, retry };
}

function catalogUrl(productId) {
  const params = new URLSearchParams(window.location.search);
  if (productId == null) params.delete("id");
  else params.set("id", productId);
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
}

function ProductLoading() {
  return (
    <div className="product-loading" role="status">
      <span className="product-loading-indicator" aria-hidden="true" />
      <span>잠시만 기다려 주세요</span>
    </div>
  );
}

function ProductPage({ id }) {
  const { products, error, retry } = useProducts();
  const product = products?.find(item => String(item.id) === id);
  const listUrl = catalogUrl();

  if (product) return <ProductDetail product={product} listUrl={listUrl} />;
  return (
    <section className="wrap product-detail">
      <ProductListLink href={listUrl} />
      {error ? (
        <p role="status">제품을 불러오지 못했습니다. <button onClick={retry}>다시 시도</button></p>
      ) : products ? <p role="status">제품을 찾을 수 없습니다.</p> : <ProductLoading />}
    </section>
  );
}

function Catalog() {
  const { products, error, retry } = useProducts();
  const [filters, setFilters] = useState(readFilters);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function syncCategory() { setFilters(readFilters()); }
    window.addEventListener("popstate", syncCategory);
    return () => window.removeEventListener("popstate", syncCategory);
  }, []);

  const requestedCategory = catalogCategory(filters.category);
  const category = categories.includes(requestedCategory) ? requestedCategory : "";
  const season = category === "작업복" && seasons.includes(filters.season) ? filters.season : "";
  const types = categoryTypes(category);
  const type = types.includes(filters.type) ? filters.type : "";
  const term = query.trim().toLowerCase();
  const visibleProducts = (products ?? []).filter(product =>
    (!category || catalogCategory(product.category) === category) &&
    (!season || product.season === season || product.season === "사계절") &&
    (!type || catalogType(product) === type) &&
    [product.name, product.model, product.category, catalogCategory(product.category), catalogType(product)].some(value => value.toLowerCase().includes(term))
  );

  function chooseFilter(key, value) {
    if (value === filters[key]) return;
    const url = new URL(window.location.href);
    if (key === "category") {
      url.searchParams.delete("season");
      url.searchParams.delete("type");
    }
    if (key === "season") url.searchParams.delete("type");
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    history.pushState(null, "", url);
    setFilters(readFilters());
  }

  return (
    <section className="wrap products" aria-labelledby="products-title">
      <div className="section-heading">
        <div><p className="eyebrow">WORKWEAR CATALOG</p><h1 id="products-title">제품 소개</h1></div>
        <p>작업 환경과 계절에 맞는 제품을 찾아보세요.</p>
      </div>
      <div className="catalog-layout">
        <aside className="category-sidebar">
          <h2>카테고리</h2>
          <div className="category-menu" aria-label="제품군" role="group">
            {categories.map(item => (
              <button key={item} type="button" aria-pressed={item === category} onClick={() => chooseFilter("category", item)}>
                {item || "전체"}
              </button>
            ))}
          </div>
        </aside>
        <div className="catalog-results">
          {types.length > 0 && (
            <div className="catalog-filters">
              {category === "작업복" && (
                <div className="season-menu" role="group" aria-label="계절">
                  {seasons.map(item => (
                    <button key={item} type="button" aria-pressed={item === season} onClick={() => chooseFilter("season", item)}>
                      {item || "전체"}
                    </button>
                  ))}
                </div>
              )}
              <div className="type-menu" role="group" aria-label={`${category} 종류`}>
                {["", ...types].map(item => (
                  <button key={item} type="button" aria-pressed={item === type} onClick={() => chooseFilter("type", item)}>
                    {item || "전체"}
                  </button>
                ))}
              </div>
            </div>
          )}
          {products?.length > 0 && (
            <div className="catalog-toolbar">
              <label className="search">
                <span className="sr-only">제품명 또는 모델명 검색</span>
                <input type="search" placeholder="제품명 또는 모델명 검색" value={query} onChange={event => setQuery(event.target.value)} />
              </label>
            </div>
          )}
          {error && <p role="status">제품을 불러오지 못했습니다. <button onClick={retry}>다시 시도</button></p>}
          {!products && !error && <ProductLoading />}
          {products && !visibleProducts.length && (
            <div className="catalog-empty" role="status">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 7a2 2 0 1 1 3.2 1.6c-.8.6-1.2 1-1.2 2.4l8.5 5a1.1 1.1 0 0 1-.6 2H4.1a1.1 1.1 0 0 1-.6-2l8.5-5" />
              </svg>
              <p>등록된 제품이 없습니다.</p>
            </div>
          )}
          <div className="grid">
            {visibleProducts.map(product => (
              <a className="card" key={product.id} href={catalogUrl(product.id)}>
                <ProductImage key={product.imageUrl ?? ""} imageUrl={product.imageUrl} alt={product.name} />
                <span className="card-copy">
                  <span className="card-title">{product.name}</span>
                  {!isDemo && <span className="model">{product.model}</span>}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const featuredCategories = [
  { name: "안전화", category: "안전화", icon: "boot", description: "공장과 건설 현장에서 신는 작업용 안전화" },
  { name: "작업조끼", category: "작업복", type: "조끼", icon: "vest", description: "업무 중 소지품을 챙기기 편한 실용적인 조끼" },
  { name: "계절별 작업복", category: "작업복", icon: "jacket", description: "계절과 작업 환경에 맞춰 입는 작업복" },
];

const categoryIconPaths = {
  boot: "M5 34l2-19h14l3 10 13 4a8 8 0 0 1 6 8v3H5z M5 35h37 M23 23l-7 3 M26 26l-7 3",
  vest: "M16 6l8 10 8-10 6 4-2 7a7 7 0 0 0 5 8v16H7V25a7 7 0 0 0 5-8l-2-7z M24 16v25 M7 28h17 M24 28h17 M7 34h17 M24 34h17",
  jacket: "M17 6h14l9 6 5 24-8 2-3-16v19H14V22l-3 16-8-2 5-24z M17 6l7 9 7-9 M24 15v26 M18 27h3 M27 27h3",
};

function FeaturedCategories() {
  return (
    <section className="wrap featured-categories" aria-labelledby="featured-title">
      <h2 id="featured-title">작업 환경에 맞는 제품을 찾아보세요</h2>
      <ul className="featured-grid">
        {featuredCategories.map(({ name, category, type, icon, description }) => (
          <li key={name}>
            <a className="featured-link" href={`/products?${new URLSearchParams(type ? { category, type } : { category })}`}>
              <svg className="featured-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor"
                strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={categoryIconPaths[icon]} />
              </svg>
              <h3>{name}</h3>
              <p>{description}</p>
              <span className="featured-more">제품 보기 <span aria-hidden="true">&gt;</span></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DirectionsPage() {
  return (
    <section className="directions" aria-labelledby="directions-title">
      <div className="wrap split">
        <div>
          <p className="eyebrow">LOCATION</p>
          <h1 id="directions-title">오시는 길</h1>
        </div>
        <div>
          <p className="large">하주상사</p>
          <address>{config.visitAddress} {config.visitAddressDetail}</address>
          <a href={`https://map.kakao.com/link/search/${encodeURIComponent(config.visitAddress)}`}>카카오맵에서 보기 ↗</a>
        </div>
        {config.kakaoMapsAppKey && (
          <KakaoMap appKey={config.kakaoMapsAppKey} address={config.visitAddress} />
        )}
      </div>
    </section>
  );
}

const companyStandards = [
  {
    name: "합리성",
    description: "합리적인 비용으로 완성도 높은 제품을 제안합니다.",
    icon: "M3 4h11l7 7-10 10-8-8V4z M8 8h.01",
  },
  {
    name: "정확성",
    description: "고객의 요구를 정확히 파악하고 제품 선택에 반영합니다.",
    icon: "M12 3v3m0 12v3m-9-9h3m12 0h3 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  },
  {
    name: "투명성",
    description: "제품의 소재와 규격 등 상세 정보를 꼼꼼하게 안내합니다.",
    icon: "M5 3h9l5 5v13H5z M14 3v5h5 M8 12h8m-8 4h8",
  },
  {
    name: "품질 관리",
    description: "품질을 확인한 제품만 판매합니다.",
    icon: "M12 3l8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6z M8.5 12l2.5 2.5 4.5-5",
  },
];

function CompanyPage() {
  return (
    <section className="company-page" aria-labelledby="company-title">
      <div className="company-banner">
        <h1 id="company-title" className="wrap">회사 소개</h1>
      </div>
      <section className="wrap company-intro" aria-labelledby="company-message">
        <h2 id="company-message">현장에서 일하는 사람을 생각합니다.</h2>
        <div className="company-intro-layout">
          <img className="company-intro-photo" src="/images/company-workplaces.jpg"
            alt="산업용 재봉기와 재단한 작업복 원단이 놓인 작업대" />
          <div className="company-intro-copy">
            <p>하주상사는 일하는 환경과 계절을 살펴, 매일의 작업에 필요한 옷과 신발을 제안합니다.</p>
            <p>공장과 건설 현장에 쓰이는 작업조끼와 계절별 작업복, 현장용 안전화를 취급합니다.</p>
          </div>
        </div>
      </section>
      <section className="wrap company-standards" aria-labelledby="standards-title">
        <h2 id="standards-title">하주상사의 제품 기준</h2>
        <ul>
          {companyStandards.map(({ name, description, icon }) => (
            <li key={name}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={icon} />
              </svg>
              <h3>{name}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}

function App() {
  const path = window.location.pathname.replace(/\/$/, "");
  const isCatalog = path === "/products";
  const isLegacyLocation = path === "/way/way";
  const isDirections = path === "/location" || isLegacyLocation;
  const isCompany = path === "/company";
  const isAdmin = path === "/admin";
  useEffect(() => {
    if (isLegacyLocation) {
      const url = new URL(window.location.href);
      url.pathname = "/location";
      window.history.replaceState(window.history.state, "", url);
    }
    if (isDirections) document.title = "오시는 길 | 하주상사";
    if (isCompany) document.title = "회사 소개 | 하주상사";
  }, [isDirections, isCompany, isLegacyLocation]);

  const productId = new URLSearchParams(window.location.search).get("id");
  const catalogPage = productId === null ? <Catalog /> : <ProductPage id={productId} />;

  if (isAdmin) {
    return <main><AdminPage /></main>;
  }

  return (
    <>
      <header className={isCatalog || isDirections || isCompany ? "header" : "header home-header"}>
        <div className="wrap bar">
          <Brand />
          <nav aria-label="주 메뉴">
            <a href="/company" aria-current={isCompany ? "page" : undefined}>회사 소개</a>
            <a href="/products" aria-current={isCatalog ? "page" : undefined}>제품 소개</a>
            <a href="/location" aria-current={isDirections ? "page" : undefined}>오시는 길</a>
          </nav>
        </div>
      </header>
      <main>
        {isCompany ? <CompanyPage /> : isDirections ? <DirectionsPage /> : isCatalog ? catalogPage : (
          <>
            <section className="hero" aria-labelledby="headline">
              <div className="wrap hero-copy">
                <p className="eyebrow" lang="en">HajuSangsa</p>
                <h1 id="headline">일하는 현장의<br />하루를 함께</h1>
                <p className="hero-description">작업 환경을 살피고, 일상에서 편하게 입을 수 있는 작업복을 제안합니다.</p>
                <div className="hero-actions">
                  <a className="button" href="/products">제품 둘러보기 <span aria-hidden="true">&gt;</span></a>
                </div>
              </div>
            </section>
            <FeaturedCategories />
            <section id="about" className="about" aria-labelledby="about-title">
              <div className="wrap about-copy">
                <p className="eyebrow" lang="en">HajuSangsa</p>
                <h2 id="about-title">현장에서 일하는 사람을 생각합니다.</h2>
                <p className="about-description">하주상사는 일하는 환경과 계절을 살펴, 매일의 작업에 필요한 옷과 신발을 제안합니다.</p>
                <a className="about-link" href="/company">자세히 보기 <span aria-hidden="true">&gt;</span></a>
              </div>
            </section>
          </>
        )}
      </main>
      <footer>
        <div className="wrap footer-content">
          <Brand />
          <dl className="footer-info">
            <div><dt>대표자</dt><dd>배다영</dd></div>
            <div><dt>사업자등록번호</dt><dd>603-16-51503</dd></div>
            <div className="footer-info-row">
              <dt>주소</dt>
              <dd>{config.visitAddress} {config.visitAddressDetail}</dd>
            </div>
            <div className="footer-info-row">
              <dt>고객센터</dt>
              <dd><a href={`tel:${config.contactPhone}`}>{config.contactPhone}</a></dd>
            </div>
            <div className="footer-info-row">
              <dt>이메일</dt>
              <dd><a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a></dd>
            </div>
          </dl>
          <div className="footer-legal">
            <p>본 사이트의 콘텐츠는 저작권법의 보호를 받는 바, 무단 전재, 복사, 배포 등을 금합니다.</p>
            <p>ⓒ하주상사. All rights reserved</p>
          </div>
        </div>
      </footer>
    </>
  );
}

createRoot(document.querySelector("#root")).render(<App />);
