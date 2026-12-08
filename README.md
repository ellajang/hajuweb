# 하주상사 회사 홈페이지 시안

React와 Vite로 만든 제품 카탈로그입니다. 홈(`/`)에서 회사를 소개하고, 제품 목록은 `/products`에서 표시합니다. 제품군과 계절 선택은 URL의 `category`, `season` 쿼리에 기록합니다. 제품명과 모델명으로 검색할 수 있습니다. 제품 정보는 시안용이며, 사진은 실제 제품 사진을 등록할 때 표시됩니다.

## 로컬 개발

```sh
npm ci
npm run dev
```

터미널에 표시된 로컬 URL을 열면 됩니다. 기본 주소는 http://127.0.0.1:5173 입니다. `npm run build`로 배포용 `dist/`를 생성하고 `npm run preview`로 빌드 결과를 확인할 수 있습니다.

## 제품 관리자 설정

1. Supabase 프로젝트의 SQL Editor에서 `supabase/schema.sql`을 실행합니다. 기존 프로젝트에도 다시 실행할 수 있습니다.
2. Supabase의 Authentication → Users에서 관리자 사용자를 생성합니다. 해당 사용자의 UUID를 복사한 뒤 SQL Editor에서 제품 관리 권한을 부여합니다.

   ```sql
   insert into public.catalog_admins (user_id)
   values ('관리자-사용자-UUID')
   on conflict do nothing;
   ```

3. 프로젝트 루트의 `.env.local`에 아래 값을 넣고 개발 서버를 재시작합니다. Project URL과 Publishable key는 Supabase의 Connect에서 확인할 수 있습니다.

   ```dotenv
   VITE_SUPABASE_URL=https://프로젝트ID.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

4. http://127.0.0.1:5173/admin 에서 관리자 계정으로 로그인합니다. 제품명, 고유 모델명, 분류, 계절, 설명과 대표·상세 사진을 입력하고 공개 여부를 선택합니다. 공개 제품만 `/products`에 표시됩니다.

관리자 제품 목록에서 **삭제**를 누르고 확인하면 제품이 삭제됩니다. 기존 Supabase 프로젝트에는 최신 `supabase/schema.sql`을 다시 실행해 삭제 권한을 적용합니다.

`product-images`는 공개 버킷입니다. 비공개 제품은 목록에서 숨겨지지만 사진 주소를 아는 사람은 열람할 수 있으므로 공개해도 되는 제품 사진만 올립니다. 폼에서 사진을 제거하거나 제품을 삭제해도 사진 파일은 저장소에 남습니다. 저장소 파일을 지우려면 Supabase Storage에서 별도로 삭제합니다. 관리자 로그인은 탭을 새로고침하면 다시 필요합니다.

## Cloudflare Pages 배포

사용 예정 도메인은 `www.하주상사.com`입니다. DNS 설정에서 ASCII 호스트명이 필요하면 `www.xn--vf4bnb933bukn.com`을 사용합니다.

Git 연동에서는 위 Supabase 환경 변수 두 개를 Cloudflare 빌드 설정에도 추가하고, 빌드 명령을 `npm run build`, 출력 디렉터리를 `dist`로 설정합니다. Direct Upload에서는 로컬에서 빌드한 `dist/`를 업로드합니다. Supabase에서 제품 데이터와 사진을 수정하면 사이트를 다시 배포하지 않아도 반영됩니다.

- [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## 오시는 길 지도 연결

주소와 카카오맵 검색 링크는 기본으로 표시됩니다. 페이지 안에 지도를 띄우려면 Kakao Developers에서 앱을 만든 후 카카오맵을 활성화합니다. JavaScript 키의 SDK 도메인에 로컬 주소 `http://127.0.0.1:5173`과 운영 주소 `https://www.xn--vf4bnb933bukn.com`을 등록합니다.

로컬의 `.env.local` 또는 Cloudflare Pages 빌드 환경 변수에 `VITE_KAKAO_MAPS_APP_KEY`를 JavaScript 키로 설정한 뒤 개발 서버를 재시작하거나 다시 빌드합니다.

- [카카오 지도 Web API 가이드](https://apis.map.kakao.com/web/guide/)
