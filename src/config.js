// 브라우저에 공개해도 되는 Supabase publishable key만 입력하세요.
export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? "",
  supabasePublishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "",
  contactEmail: "haju3887@naver.com",
  contactPhone: "031-351-6737",
  visitAddress: "경기도 화성시 우정읍 주곡리 838-12",
  visitAddressDetail: "A동 101호",
  kakaoMapsAppKey: import.meta.env.VITE_KAKAO_MAPS_APP_KEY ?? "",
};
