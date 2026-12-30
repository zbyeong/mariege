import "./style.css";

// 먼저 이 파일의 내용을 실제 예식 정보로 바꿔주세요.
const CONFIG = {
  groom: "박영집",
  bride: "김유진",
  groomFather: "박장진",
  groomMother: "황의숙",
  brideFather: "김철빈",
  brideMother: "강지현",
  dateText: "2027년 7월 10일 토요일",
  timeText: "오후 3시",
  venue: "호텔PJ 헤스티아홀(4층)",
  address: "서울특별시 중구 인현동2가 마른내로 71",
  mapLat: 37.5653,
  mapLng: 126.9936,
  // Vercel 환경변수 VITE_KAKAO_APP_KEY가 있으면 우선 사용하고, 없으면 아래 키를 사용합니다.
  kakaoAppKey: import.meta.env?.VITE_KAKAO_APP_KEY || "f7985ec1c5626b3c8662f820fae6b693",
  groomAccount: "국민은행 079802-04-247722",
  brideAccount: "", // 추후 입력
  // public/music.mp3 파일을 넣으면 재생할 수 있습니다.
  musicUrl: "/music.mp3"
};

const $ = (selector) => document.querySelector(selector);
const toast = (message) => {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  window.setTimeout(() => el.classList.remove("show"), 2200);
};
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

// 청첩장 정보는 CONFIG 한 곳에서 관리합니다.
document.title = `${CONFIG.groom} ♥ ${CONFIG.bride} 결혼합니다`;
const groomFirstName = CONFIG.groom.length > 1 ? CONFIG.groom.slice(1) : CONFIG.groom;
const brideFirstName = CONFIG.bride.length > 1 ? CONFIG.bride.slice(1) : CONFIG.bride;

const parentsEl = $(".parents");
if (parentsEl) {
  parentsEl.innerHTML =
    `<div class="parent-person">
       <span class="parent-line">${CONFIG.groomFather}·${CONFIG.groomMother}의 아들,</span>
       <b class="person-first-name">${groomFirstName}</b>
     </div>
     <span class="parents-amp" aria-hidden="true">&amp;</span>
     <div class="parent-person">
       <span class="parent-line">${CONFIG.brideFather}·${CONFIG.brideMother}의 딸,</span>
       <b class="person-first-name">${brideFirstName}</b>
     </div>`;
}

const infoRows = document.querySelectorAll(".intro-schedule .info-row");
if (infoRows[0]?.querySelector("strong")) infoRows[0].querySelector("strong").textContent = `${CONFIG.dateText} ${CONFIG.timeText}`;
if (infoRows[1]?.querySelector("strong")) infoRows[1].querySelector("strong").textContent = CONFIG.venue;

const venueNameEl = $(".venue-name");
const venueAddressEl = $(".venue-address");
const closingNamesEl = $(".closing-names");
if (venueNameEl) venueNameEl.textContent = CONFIG.venue;
if (venueAddressEl) venueAddressEl.textContent = CONFIG.address;
if (closingNamesEl) closingNamesEl.textContent = `${CONFIG.groom} · ${CONFIG.bride}`;

// 계좌번호 연동 (요소 누락 시에도 이후 스크립트가 중단되지 않도록 가드)
const groomAccountText = $("#groomAccountText");
const groomOwnerText = $("#groomOwnerText");
const groomCopyBtn = $("#groomCopyBtn");
if (groomAccountText) groomAccountText.textContent = CONFIG.groomAccount;
if (groomOwnerText) groomOwnerText.textContent = `예금주 ${CONFIG.groom}`;
if (groomCopyBtn) groomCopyBtn.dataset.copy = CONFIG.groomAccount;

const brideAccountText = $("#brideAccountText");
const brideOwnerText = $("#brideOwnerText");
const brideCopyBtn = $("#brideCopyBtn");
if (CONFIG.brideAccount) {
  if (brideAccountText) brideAccountText.textContent = CONFIG.brideAccount;
  if (brideOwnerText) brideOwnerText.textContent = `예금주 ${CONFIG.bride}`;
  if (brideCopyBtn) {
    brideCopyBtn.dataset.copy = CONFIG.brideAccount;
    brideCopyBtn.disabled = false;
  }
} else {
  if (brideAccountText) brideAccountText.textContent = "추후 안내 예정";
  if (brideOwnerText) brideOwnerText.textContent = "계좌번호 준비 중입니다";
  if (brideCopyBtn) {
    brideCopyBtn.dataset.copy = "";
    brideCopyBtn.disabled = true;
  }
}

// 신랑/신부 계좌 아코디언 토글
document.querySelectorAll(".account-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const panelId = button.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;

    const isExpanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!isExpanded));
    panel.hidden = isExpanded;
  });
});

// 카카오맵 / 네이버 지도 링크
const kakaoQuery = encodeURIComponent("PJ호텔예식장");
const naverQuery = encodeURIComponent("PJ호텔 웨딩홀");
const kakaoSearchUrl = `https://map.kakao.com/link/search/${kakaoQuery}`;

const kakaoMapEl = $("#kakaoMap");
const kakaoMapEmbedLinkEl = $("#kakaoMapEmbedLink");
const kakaoMapTitleEl = $("#kakaoMapTitle");
const kakaoMapAddressEl = $("#kakaoMapAddress");
const naverMapEl = $("#naverMap");

if (kakaoMapEl) kakaoMapEl.href = kakaoSearchUrl;
if (kakaoMapEmbedLinkEl) kakaoMapEmbedLinkEl.href = kakaoSearchUrl;
if (kakaoMapTitleEl) kakaoMapTitleEl.textContent = CONFIG.venue;
if (kakaoMapAddressEl) kakaoMapAddressEl.textContent = CONFIG.address;
if (naverMapEl) naverMapEl.href = `https://map.naver.com/p/search/${naverQuery}`;

// 카카오맵 SDK로 지도·마커·인포윈도우 즉시 렌더링
let kakaoSdkPromise = null;

function loadKakaoMapsSdk(appKey) {
  if (window.kakao?.maps) {
    return Promise.resolve(window.kakao.maps);
  }
  if (kakaoSdkPromise) {
    return kakaoSdkPromise;
  }

  kakaoSdkPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-kakao-maps-sdk="true"]');
    const onReady = () => {
      if (!window.kakao?.maps) {
        reject(new Error("Kakao Maps SDK loaded without kakao.maps"));
        return;
      }
      window.kakao.maps.load(() => resolve(window.kakao.maps));
    };

    if (existing) {
      existing.addEventListener("load", onReady, { once: true });
      existing.addEventListener("error", () => reject(new Error("Kakao Maps SDK load error")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false&libraries=services`;
    script.async = true;
    script.dataset.kakaoMapsSdk = "true";
    script.onload = onReady;
    script.onerror = () => reject(new Error("Kakao Maps SDK load error"));
    document.head.appendChild(script);
  });

  return kakaoSdkPromise;
}

async function initKakaoMap() {
  const mapEl = $("#weddingMap");
  const appKey = (CONFIG.kakaoAppKey || "").trim();
  if (!mapEl || !appKey) return;

  try {
    const maps = await loadKakaoMapsSdk(appKey);
    let currentCoords = new maps.LatLng(CONFIG.mapLat, CONFIG.mapLng);

    mapEl.classList.remove("kakaomap-box");
    mapEl.innerHTML = "";

    const map = new maps.Map(mapEl, {
      center: currentCoords,
      level: 3
    });

    const marker = new maps.Marker({
      map,
      position: currentCoords
    });

    const infowindow = new maps.InfoWindow({
      content: `
        <div style="padding:8px 12px;min-width:170px;text-align:left;line-height:1.45;color:#3d332b;">
          <strong style="display:block;font-size:12px;font-weight:600;">${escapeHtml(CONFIG.venue)}</strong>
          <span style="display:block;margin-top:2px;font-size:11px;color:#7a6b5e;">${escapeHtml(CONFIG.address)}</span>
        </div>
      `
    });

    infowindow.open(map, marker);

    const applyCoords = (lat, lng) => {
      currentCoords = new maps.LatLng(Number(lat), Number(lng));
      console.log("[KakaoMap] 좌표:", lat, lng);
      map.setCenter(currentCoords);
      marker.setPosition(currentCoords);
      infowindow.open(map, marker);
    };

    if (maps.services?.Geocoder) {
      const geocoder = new maps.services.Geocoder();
      geocoder.addressSearch(CONFIG.address, (result, status) => {
        if (status === maps.services.Status.OK && result[0]) {
          applyCoords(result[0].y, result[0].x);
          return;
        }
        if (maps.services?.Places) {
          const places = new maps.services.Places();
          places.keywordSearch("호텔PJ 명동", (placeResult, placeStatus) => {
            if (placeStatus === maps.services.Status.OK && placeResult[0]) {
              applyCoords(placeResult[0].y, placeResult[0].x);
            }
          });
        }
      });
    }

    maps.event.addListener(marker, "click", () => {
      infowindow.open(map, marker);
    });

    window.addEventListener("resize", () => {
      map.relayout();
      map.setCenter(currentCoords);
    });
  } catch (error) {
    console.error("[KakaoMap]", error);
  }
}
initKakaoMap();

// 사진 갤러리 라이트박스: 사진 클릭, 이전/다음, ESC 및 배경 클릭 닫기
const galleryTiles = [...document.querySelectorAll("[data-gallery-index]")];
const lightbox = $("#galleryLightbox");
const lightboxPhoto = $("#lightboxPhoto");
const lightboxCaption = $("#lightboxCaption");
let activeGalleryIndex = 0;
let lastFocusedGalleryTile = null;

// 나중에 실제 사진을 넣을 때 public/images/wedding-01.jpg 등의 경로를 지정하세요.
const galleryPhotos = [
  { src: "", alt: "웨딩 사진 1" },
  { src: "", alt: "웨딩 사진 2" },
  { src: "", alt: "웨딩 사진 3" },
  { src: "", alt: "웨딩 사진 4" },
  { src: "", alt: "웨딩 사진 5" },
  { src: "", alt: "웨딩 사진 6" },
  { src: "", alt: "웨딩 사진 7" },
  { src: "", alt: "웨딩 사진 8" },
  { src: "", alt: "웨딩 사진 9" }
];

function showGalleryPhoto(index) {
  if (!lightboxPhoto || !lightboxCaption) return;
  activeGalleryIndex = (index + galleryPhotos.length) % galleryPhotos.length;
  const photo = galleryPhotos[activeGalleryIndex];
  lightboxPhoto.style.backgroundImage = photo.src ? `url("${photo.src}")` : "";
  lightboxPhoto.style.backgroundSize = "contain";
  lightboxPhoto.style.backgroundPosition = "center";
  lightboxPhoto.style.backgroundRepeat = "no-repeat";
  lightboxPhoto.innerHTML = photo.src ? "" : `<span>PHOTO ${String(activeGalleryIndex + 1).padStart(2, "0")}</span>`;
  lightboxCaption.textContent = `${activeGalleryIndex + 1} / ${galleryPhotos.length}`;
  galleryTiles.forEach((tile, i) => tile.setAttribute("aria-pressed", String(i === activeGalleryIndex)));
}
function openGallery(index, trigger) {
  if (!lightbox) return;
  lastFocusedGalleryTile = trigger;
  showGalleryPhoto(index);
  lightbox.classList.add("is-open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-active");
  $(".lightbox-close")?.focus();
}
function closeGallery() {
  if (!lightbox) return;
  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lightbox-active");
  if (lastFocusedGalleryTile) lastFocusedGalleryTile.focus();
}
galleryTiles.forEach((tile) => {
  tile.addEventListener("click", () => openGallery(Number(tile.dataset.galleryIndex), tile));
});
$(".lightbox-close")?.addEventListener("click", closeGallery);
$(".lightbox-prev")?.addEventListener("click", () => showGalleryPhoto(activeGalleryIndex - 1));
$(".lightbox-next")?.addEventListener("click", () => showGalleryPhoto(activeGalleryIndex + 1));
lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox) closeGallery();
});
document.addEventListener("keydown", (event) => {
  if (!lightbox?.classList.contains("is-open")) return;
  if (event.key === "Escape") closeGallery();
  if (event.key === "ArrowLeft") showGalleryPhoto(activeGalleryIndex - 1);
  if (event.key === "ArrowRight") showGalleryPhoto(activeGalleryIndex + 1);
});

// 계좌번호 복사
document.querySelectorAll(".copy-button").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!button.dataset.copy) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      toast("계좌번호를 복사했습니다.");
    } catch {
      toast("복사할 수 없습니다. 계좌번호를 직접 복사해 주세요.");
    }
  });
});

// 공유 방명록: Supabase REST API 연동
const SUPABASE_URL = (import.meta.env?.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
const SUPABASE_KEY = (import.meta.env?.VITE_SUPABASE_ANON_KEY || "").trim();
const GUESTBOOK_ENDPOINT = SUPABASE_URL ? `${SUPABASE_URL}/rest/v1/guestbook` : "";

function getSupabaseHeaders(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    "Content-Type": "application/json",
    ...extra
  };
}

function renderGuestbookEntries(entries) {
  const listEl = $("#guestbookList");
  if (!listEl) return;
  listEl.innerHTML = entries.map((entry) => `
    <article class="guest-entry">
      <strong>${escapeHtml(entry.name)}</strong>
      <p>${escapeHtml(entry.message).replaceAll("\n", "<br>")}</p>
      <small>${new Date(entry.created_at).toLocaleDateString("ko-KR")}</small>
    </article>
  `).join("");
}

async function loadGuestbook() {
  const listEl = $("#guestbookList");
  if (!GUESTBOOK_ENDPOINT || !SUPABASE_KEY) {
    if (listEl) listEl.innerHTML = `<p class="guestbook-notice">Supabase 환경변수가 아직 연결되지 않았습니다.</p>`;
    return;
  }

  try {
    const response = await fetch(
      `${GUESTBOOK_ENDPOINT}?select=id,name,message,created_at&order=created_at.desc&limit=50`,
      { headers: getSupabaseHeaders() }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const entries = await response.json();
    renderGuestbookEntries(entries);
  } catch (error) {
    console.error("[Guestbook load]", error);
    toast("방명록을 불러오지 못했습니다.");
  }
}

$("#guestbookForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("#guestName")?.value.trim() || "";
  const message = $("#guestMessage")?.value.trim() || "";
  if (!name || !message) return;

  if (!GUESTBOOK_ENDPOINT || !SUPABASE_KEY) {
    toast("Supabase 환경변수를 먼저 설정해 주세요.");
    return;
  }

  try {
    const response = await fetch(GUESTBOOK_ENDPOINT, {
      method: "POST",
      headers: getSupabaseHeaders({ Prefer: "return=representation" }),
      body: JSON.stringify({ name, message })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    $("#guestbookForm")?.reset();
    await loadGuestbook();
    toast("축하 메시지를 저장했습니다.");
  } catch (error) {
    console.error("[Guestbook submit]", error);
    toast("메시지 저장에 실패했습니다.");
  }
});

loadGuestbook();

// 공유: 모바일 공유 메뉴 우선, 미지원 브라우저는 링크 복사
$("#shareButton")?.addEventListener("click", async () => {
  const shareData = {
    title: `${CONFIG.groom} ♥ ${CONFIG.bride} 결혼합니다`,
    text: `${CONFIG.dateText} ${CONFIG.timeText} · ${CONFIG.venue}`,
    url: location.href
  };
  try {
    if (navigator.share) await navigator.share(shareData);
    else {
      await navigator.clipboard.writeText(location.href);
      toast("청첩장 링크를 복사했습니다.");
    }
  } catch (error) {
    if (error.name !== "AbortError") toast("공유를 완료하지 못했습니다.");
  }
});

// 배경음악: 자동재생 시도 + 브라우저 차단 시 첫 터치/입력 시 재생
const audio = $("#backgroundMusic");
const musicButton = $("#musicButton");
let userPausedMusic = false;

function syncMusicButton(isPlaying) {
  if (!musicButton) return;
  musicButton.textContent = isPlaying ? "♫ 배경음악 끄기" : "♫ 배경음악 켜기";
  musicButton.setAttribute("aria-pressed", String(isPlaying));
}

function detachUnlockListeners() {
  document.removeEventListener("pointerdown", unlockMusic, true);
  document.removeEventListener("touchstart", unlockMusic, true);
  document.removeEventListener("keydown", unlockMusic, true);
}

async function startMusic() {
  if (!CONFIG.musicUrl || !audio) return false;
  if (audio.getAttribute("src") !== CONFIG.musicUrl) {
    audio.src = CONFIG.musicUrl;
  }
  audio.preload = "auto";
  try {
    await audio.play();
    syncMusicButton(true);
    detachUnlockListeners();
    return true;
  } catch {
    syncMusicButton(false);
    return false;
  }
}

async function unlockMusic() {
  if (userPausedMusic || !CONFIG.musicUrl || !audio) return;
  if (!audio.paused) {
    detachUnlockListeners();
    return;
  }
  await startMusic();
}

if (CONFIG.musicUrl && audio) {
  audio.src = CONFIG.musicUrl;
  audio.preload = "auto";

  window.addEventListener("DOMContentLoaded", () => {
    startMusic();
  });
  window.addEventListener("pageshow", () => {
    if (!userPausedMusic && audio.paused) startMusic();
  });

  document.addEventListener("pointerdown", unlockMusic, { capture: true, passive: true });
  document.addEventListener("touchstart", unlockMusic, { capture: true, passive: true });
  document.addEventListener("keydown", unlockMusic, { capture: true });
}

musicButton?.addEventListener("click", async (event) => {
  event.stopPropagation();
  if (!CONFIG.musicUrl || !audio) {
    toast("public 폴더에 음악 파일을 넣고 CONFIG.musicUrl을 설정해 주세요.");
    return;
  }
  if (audio.paused) {
    userPausedMusic = false;
    const ok = await startMusic();
    if (!ok) toast("음악을 재생할 수 없습니다.");
  } else {
    userPausedMusic = true;
    audio.pause();
    syncMusicButton(false);
    detachUnlockListeners();
  }
});
