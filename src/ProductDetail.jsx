import { useState } from "react";
import { catalogCategory, catalogType, isDemo } from "./catalog.js";

export function ProductImage({ imageUrl, alt }) {
  const [failed, setFailed] = useState(false);
  if (!imageUrl || failed) {
    return (
      <span className="photo image-fallback">
        <span className="image-icon" aria-hidden="true">▧</span>
        이미지 준비 중
      </span>
    );
  }
  return <img className="photo" src={imageUrl} alt={alt} onError={() => setFailed(true)} />;
}

export function ProductListLink({ href }) {
  return (
    <a className="back-to-products" href={href}>
      <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <path d="M3 5h1m3 0h10M3 10h1m3 0h10M3 15h1m3 0h10" />
      </svg>
      <span>제품 목록</span>
    </a>
  );
}

export function ProductDetail({ product, listUrl }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const photos = [...new Set([product.imageUrl, ...(product.detailImageUrls ?? [])].filter(Boolean))];
  const activePhoto = photos[activeIndex];
  const category = catalogCategory(product.category);
  const type = catalogType(product);
  const photoAlt = `${product.name} 사진 ${activeIndex + 1}`;

  return (
    <section className="wrap product-detail" aria-labelledby="detail-title">
      {listUrl && <ProductListLink href={listUrl} />}
      <div className="detail-layout">
        <div className="product-gallery">
          <ProductImage key={activePhoto} imageUrl={activePhoto} alt={photoAlt} />
          {photos.length > 1 && (
            <div className="gallery-thumbnails" role="group" aria-label="제품 사진 선택">
              {photos.map((url, index) => (
                <button key={url} type="button" aria-label={`사진 ${index + 1} 보기`}
                  aria-pressed={index === activeIndex} onClick={() => setActiveIndex(index)}>
                  <img src={url} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-info">
          <p className="eyebrow">{[category, type].filter(Boolean).join(" · ")}</p>
          <h1 id="detail-title">{product.name}</h1>
          {(!isDemo || category !== "안전화") && (
            <dl className="product-specs">
              {!isDemo && <div><dt>모델명</dt><dd>{product.model}</dd></div>}
              {category !== "안전화" && <div><dt>계절</dt><dd>{product.season}</dd></div>}
            </dl>
          )}
          <h2>제품 설명</h2>
          <p className="product-description">{product.description || "등록된 설명이 없습니다."}</p>
        </div>
      </div>
    </section>
  );
}
