/* ==========================================================================
   VIDEO VAULT — Application Controller & State Management (js/app.js)
   Vanilla ES6+ | Event-Delegated | Zero Dependencies
   ========================================================================== */

(function () {
  'use strict';

  const Storage = window.VVStorage;
  const UI = window.VVUI;

  const state = {
    currentScreen: 'home',
    previousScreen: 'library',
    activeVideoId: null,
    editingVideoId: null,
    formTags: [],
    customThumbnailData: '',
    pendingImport: null,
    renamingCategory: null,

    // Screen filters
    homePlatformFilter: 'All',
    libraryCategory: 'All',
    librarySort: 'newest',
    libraryView: 'grid',

    searchQuery: '',
    searchPlatform: 'All',
    searchCategory: 'All',
    searchSort: 'newest',
    searchView: 'grid',

    favPlatform: 'All',
    favQuery: '',
    favView: 'grid',

    imagesQuery: '',
    activeLightboxImageId: null
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function updateLiveDateTime() {
    const timeEl = document.getElementById('home-live-time');
    const periodEl = document.getElementById('home-live-period');
    const dateEl = document.getElementById('home-live-date');
    if (!timeEl || !dateEl) return;

    const now = new Date();
    const rawHours = now.getHours();
    const period = rawHours >= 12 ? 'PM' : 'AM';
    const h12 = String(rawHours % 12 || 12).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');

    timeEl.textContent = `${h12}:${mins}:${secs}`;
    if (periodEl) periodEl.textContent = period;
    dateEl.textContent = now.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }

  let liveClockTimer = null;
  function startLiveClock() {
    updateLiveDateTime();
    if (liveClockTimer) clearInterval(liveClockTimer);
    liveClockTimer = setInterval(updateLiveDateTime, 1000);
  }

  function sortVideos(list, sortKey) {
    const copy = list.slice();
    switch (sortKey) {
      case 'oldest':
        return copy.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      case 'title':
        return copy.sort((a, b) => a.title.localeCompare(b.title));
      case 'favorites':
        return copy.sort((a, b) => {
          if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
          return new Date(b.createdAt) - new Date(a.createdAt);
        });
      case 'newest':
      default:
        return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  }

  const LOGO_EXTENSIONS = ['png', 'svg', 'webp', 'jpg', 'jpeg'];

  function loadThemeLogo(imgEl, baseName, extIndex = 0) {
    if (!imgEl) return;
    if (extIndex >= LOGO_EXTENSIONS.length) {
      imgEl.onerror = null;
      imgEl.src = './assets/icons/icon.svg';
      return;
    }
    const nextSrc = `./assets/icons/${baseName}.${LOGO_EXTENSIONS[extIndex]}`;
    imgEl.onerror = () => loadThemeLogo(imgEl, baseName, extIndex + 1);
    imgEl.src = nextSrc;
  }

  function resolveWhiteFavicon(extIndex = 0) {
    if (extIndex >= LOGO_EXTENSIONS.length) return;
    const ext = LOGO_EXTENSIONS[extIndex];
    const candidate = `./assets/icons/White.${ext}?v=18`;
    const probe = new Image();
    probe.onload = () => {
      const mimeMap = {
        png: 'image/png',
        svg: 'image/svg+xml',
        webp: 'image/webp',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg'
      };
      const fav = document.getElementById('app-favicon');
      const apple = document.getElementById('app-apple-icon');
      if (fav) {
        fav.setAttribute('type', mimeMap[ext] || 'image/png');
        fav.setAttribute('href', candidate);
      }
      if (apple) {
        apple.setAttribute('href', candidate);
      }
    };
    probe.onerror = () => resolveWhiteFavicon(extIndex + 1);
    probe.src = candidate;
  }

  const APP_BG_CANDIDATES = [
    './assets/bg.jpg',
    './assets/bg.png',
    './assets/bg.webp',
    './assets/bg.jpeg',
    './assets/00.jpg',
    './assets/00.png',
    './assets/00.webp',
    './assets/00.jpeg'
  ];

  function probeAssetBackground(index = 0) {
    const bgEl = document.getElementById('app-bg-photo');
    if (!bgEl) return;
    if (index >= APP_BG_CANDIDATES.length) {
      bgEl.style.backgroundImage = '';
      bgEl.classList.remove('has-photo');
      return;
    }
    const candidate = APP_BG_CANDIDATES[index];
    const probe = new Image();
    probe.onload = () => {
      // Skip if user set a custom wallpaper while probing
      if (Storage.getSettings().customBg) return;
      bgEl.style.backgroundImage = `url("${candidate}")`;
      bgEl.classList.add('has-photo');
    };
    probe.onerror = () => probeAssetBackground(index + 1);
    probe.src = candidate;
  }

  function applyAppBackground() {
    const bgEl = document.getElementById('app-bg-photo');
    if (!bgEl) return;
    const customBg = Storage.getSettings().customBg || '';
    if (customBg && /^data:image\//i.test(customBg)) {
      bgEl.style.backgroundImage = `url("${customBg}")`;
      bgEl.classList.add('has-photo');
      return;
    }
    probeAssetBackground(0);
  }

  function updateBgSettingsUI() {
    const customBg = Storage.getSettings().customBg || '';
    const sub = document.getElementById('settings-bg-sub');
    const resetBtn = document.getElementById('btn-reset-bg');
    const uploadLabel = document.getElementById('btn-upload-bg-label');
    if (customBg) {
      if (sub) sub.textContent = 'Custom wallpaper active behind frosted glass';
      resetBtn?.classList.remove('hidden');
      if (uploadLabel) uploadLabel.textContent = 'Change';
    } else {
      if (sub) sub.textContent = 'Glass backdrop active (or upload your own image)';
      resetBtn?.classList.add('hidden');
      if (uploadLabel) uploadLabel.textContent = 'Upload';
    }
  }

  function updateThemeLogos(mode) {
    const baseName = mode === 'light' ? 'Black' : 'White';
    document.querySelectorAll('.theme-logo').forEach((imgEl) => {
      loadThemeLogo(imgEl, baseName, 0);
    });
  }

  function applyTheme(theme) {
    const mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    Storage.updateSettings({ theme: mode });
    updateThemeLogos(mode);

    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', mode === 'light' ? '#fafafa' : '#000000');
    }

    const sidebarIcon = document.getElementById('sidebar-theme-icon');
    const sidebarLabel = document.getElementById('sidebar-theme-label');
    const mobileIcon = document.getElementById('mobile-theme-icon');
    const nextIcon = mode === 'dark' ? 'sun' : 'moon';

    if (sidebarIcon) sidebarIcon.innerHTML = UI.icon(nextIcon);
    if (sidebarLabel) sidebarLabel.textContent = mode === 'dark' ? 'Light Mode' : 'Dark Mode';
    if (mobileIcon) mobileIcon.innerHTML = UI.icon(nextIcon);

    document.getElementById('theme-opt-dark')?.classList.toggle('active', mode === 'dark');
    document.getElementById('theme-opt-light')?.classList.toggle('active', mode === 'light');
  }

  function applyViewToggleUI(prefix, view) {
    const g = document.getElementById(`${prefix}-view-grid`);
    const l = document.getElementById(`${prefix}-view-list`);
    g?.classList.toggle('active', view === 'grid');
    l?.classList.toggle('active', view === 'list');
  }

  function updateGlobalCounters() {
    const videos = Storage.getVideos();
    const favCount = videos.filter((v) => v.favorite).length;
    const stats = Storage.getStorageStats();

    const sTotal = document.getElementById('sidebar-count-total');
    const sFavs = document.getElementById('sidebar-count-favs');
    const sStorageText = document.getElementById('sidebar-storage-text');
    const sStorageFill = document.getElementById('sidebar-storage-fill');
    const homeImgCount = document.getElementById('home-images-count');

    if (sTotal) sTotal.textContent = videos.length;
    if (sFavs) sFavs.textContent = favCount;
    if (sStorageText) sStorageText.textContent = `${stats.kb} KB`;
    if (sStorageFill) sStorageFill.style.width = `${stats.pct}%`;
    if (homeImgCount) homeImgCount.textContent = Storage.getImages().length;
  }

  async function copyToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------------ */
  function navigateTo(screen, options = {}) {
    const valid = ['home', 'add', 'library', 'search', 'favorites', 'details', 'images', 'settings'];
    if (!valid.includes(screen)) screen = 'home';

    if (state.currentScreen !== screen && state.currentScreen !== 'details') {
      state.previousScreen = state.currentScreen;
    }
    state.currentScreen = screen;

    document.querySelectorAll('.screen').forEach((sec) => {
      sec.classList.toggle('active', sec.getAttribute('data-screen') === screen);
    });

    const navHighlight = screen === 'details'
      ? state.previousScreen
      : screen === 'images'
      ? 'home'
      : screen;
    document.querySelectorAll('.sidebar-nav .nav-item, .bottom-nav-item, .bottom-nav-fab').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      const isActive = target === navHighlight;
      btn.classList.toggle('active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    // Clear edit mode if leaving add screen normally
    if (screen === 'add' && !options.editing) {
      resetVideoForm(false);
    }

    renderScreen(screen);

    if (!options.preserveScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (screen === 'search' && options.focusSearch) {
      setTimeout(() => document.getElementById('search-input')?.focus(), 120);
    }
  }

  function renderScreen(screen) {
    updateGlobalCounters();
    switch (screen) {
      case 'home':
        renderHome();
        break;
      case 'add':
        renderCategoryOptions();
        renderSuggestedTags();
        updateLivePreview();
        break;
      case 'library':
        renderLibrary();
        break;
      case 'search':
        renderSearch();
        break;
      case 'favorites':
        renderFavorites();
        break;
      case 'details':
        renderDetails();
        break;
      case 'images':
        renderImages();
        break;
      case 'settings':
        renderSettings();
        break;
    }
  }

  /* ------------------------------------------------------------------------
     Screen A: Home Dashboard
     ------------------------------------------------------------------------ */
  function renderHome() {
    const videos = Storage.getVideos();
    const favCount = videos.filter((v) => v.favorite).length;

    updateLiveDateTime();
    updateBgSettingsUI();

    // Update top floating filter pills
    document.querySelectorAll('[data-home-plat]').forEach((btn) => {
      const plat = btn.getAttribute('data-home-plat');
      const isActive = plat === state.homePlatformFilter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    // Render monochrome vertical capsule meter bars (reference-inspired)
    const meterContainer = document.getElementById('home-meter-bars');
    const meterLabel = document.getElementById('home-meter-label');
    const meterValue = document.getElementById('home-meter-value');
    const activeFiltered = state.homePlatformFilter === 'All'
      ? videos
      : videos.filter((v) => v.platform === state.homePlatformFilter);

    if (meterContainer) {
      const totalBars = 22;
      let filledCount = 0;
      if (state.homePlatformFilter === 'All') {
        filledCount = videos.length ? Math.min(totalBars, Math.max(2, Math.round((favCount / Math.max(1, videos.length)) * totalBars))) : 0;
        if (meterLabel) meterLabel.textContent = 'Favorites Ratio';
        if (meterValue) meterValue.textContent = `${favCount} of ${videos.length} favorited`;
      } else {
        filledCount = videos.length ? Math.round((activeFiltered.length / videos.length) * totalBars) : 0;
        if (meterLabel) meterLabel.textContent = `${state.homePlatformFilter} Share`;
        if (meterValue) meterValue.textContent = `${activeFiltered.length} of ${videos.length} saved`;
      }

      meterContainer.innerHTML = Array.from({ length: totalBars }, (_, i) => {
        const pct = Math.round(28 + (i / (totalBars - 1)) * 72);
        const lit = i < filledCount ? ' is-lit' : '';
        return `<span class="meter-bar${lit}" style="height:${pct}%"></span>`;
      }).join('');
    }

    // Platform quick mode tiles inside the glass sheet (with flat circular brand icons)
    const mainPlatforms = ['YouTube', 'TikTok', 'Instagram', 'Facebook'];
    const platContainer = document.getElementById('home-platforms');
    platContainer.innerHTML = mainPlatforms.map((plat) => {
      const count = videos.filter((v) => v.platform === plat).length;
      const isSelected = state.homePlatformFilter === plat ? ' is-active' : '';
      return `
        <button type="button" class="sheet-plat-btn${isSelected}" data-home-plat="${UI.escapeHtml(plat)}">
          <span class="sheet-plat-icon">${UI.renderPlatformCircleIcon(plat)}</span>
          <span class="sheet-plat-name">${UI.escapeHtml(plat)}</span>
          <span class="sheet-plat-count">${count}</span>
        </button>
      `;
    }).join('');

    // Recently added (live-filtered by top stage pill, up to 6)
    const recentSubtitle = document.getElementById('home-recent-subtitle');
    if (recentSubtitle) {
      recentSubtitle.textContent = state.homePlatformFilter === 'All'
        ? 'Your latest saved clips & bookmarks'
        : `Latest saved ${state.homePlatformFilter} videos`;
    }

    const recentContainer = document.getElementById('home-recent');
    const recent = sortVideos(activeFiltered, 'newest').slice(0, 6);
    if (!recent.length) {
      recentContainer.innerHTML = UI.renderEmptyState({
        iconName: 'film',
        title: state.homePlatformFilter === 'All' ? 'Your vault is empty' : `No ${state.homePlatformFilter} videos yet`,
        message: state.homePlatformFilter === 'All'
          ? 'Save your first social media video URL to start building your personal library.'
          : `Save a ${state.homePlatformFilter} link to see it appear right here.`,
        ctaLabel: 'Add Your First Video',
        ctaAction: 'data-nav="add"'
      });
    } else {
      recentContainer.innerHTML = recent.map((v) => UI.renderVideoCard(v)).join('');
    }
  }

  /* ------------------------------------------------------------------------
     Screen B: Add / Edit Video
     ------------------------------------------------------------------------ */
  function renderCategoryOptions(selectedValue) {
    const select = document.getElementById('form-category');
    if (!select) return;
    const categories = Storage.getCategories();
    const current = selectedValue !== undefined ? selectedValue : select.value;
    if (!categories.length) {
      select.innerHTML = '<option value="">No category (optional)</option>';
      select.value = '';
      return;
    }
    select.innerHTML =
      '<option value="">No category (optional)</option>' +
      categories
        .map((cat) => `<option value="${UI.escapeHtml(cat)}">${UI.escapeHtml(cat)}</option>`)
        .join('');
    if (categories.includes(current)) {
      select.value = current;
    } else {
      select.value = '';
    }
  }

  function renderFormTagChips() {
    const wrap = document.getElementById('form-tag-chips');
    if (!wrap) return;
    wrap.innerHTML = state.formTags.map((tag, idx) => `
      <span class="tag-chip-edit">
        <span>#${UI.escapeHtml(tag)}</span>
        <button type="button" data-action="remove-form-tag" data-index="${idx}" aria-label="Remove tag ${UI.escapeHtml(tag)}">
          ${UI.icon('x')}
        </button>
      </span>
    `).join('');
  }

  function renderSuggestedTags() {
    const wrap = document.getElementById('suggested-tags');
    if (!wrap) return;
    const freq = new Map();
    Storage.getVideos().forEach((v) => {
      (v.tags || []).forEach((t) => freq.set(t, (freq.get(t) || 0) + 1));
    });
    const defaults = ['tutorial', 'inspiration', 'recipe', 'quick-tip', 'watch-later', 'fitness'];
    defaults.forEach((d) => {
      if (!freq.has(d)) freq.set(d, 0);
    });
    const top = Array.from(freq.entries())
      .filter(([tag]) => !state.formTags.includes(tag))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag]) => tag);

    wrap.innerHTML = top.map((tag) =>
      `<button type="button" class="suggested-tag-btn" data-action="add-suggested-tag" data-tag="${UI.escapeHtml(tag)}">+ #${UI.escapeHtml(tag)}</button>`
    ).join('');
  }

  function addFormTag(raw) {
    const parts = String(raw || '')
      .split(',')
      .map((s) => s.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-'))
      .filter(Boolean);
    if (!parts.length) return;
    let added = false;
    parts.forEach((tag) => {
      if (state.formTags.length >= 10) return;
      if (!state.formTags.includes(tag)) {
        state.formTags.push(tag.slice(0, 28));
        added = true;
      }
    });
    if (added) {
      renderFormTagChips();
      renderSuggestedTags();
      updateLivePreview();
    }
  }

  const attemptedPreviewIds = new Set();
  let urlPreviewDebounceTimer = null;
  let lastAutoFetchedUrl = '';

  function updatePlatformDetectionUI() {
    const urlInput = document.getElementById('form-url');
    const pill = document.getElementById('detected-platform-badge');
    const text = document.getElementById('detected-platform-text');
    const helper = document.getElementById('link-preview-helper');
    const statusText = document.getElementById('link-preview-status');
    const val = urlInput.value.trim();

    pill.className = 'detected-platform-pill';
    if (!val) {
      text.textContent = 'Paste a URL to detect';
      helper?.classList.add('hidden');
      return;
    }

    const platform = Storage.detectPlatform(val);
    if (!platform) {
      text.textContent = 'Checking URL...';
      helper?.classList.add('hidden');
      return;
    }

    const slug = UI.platformSlug(platform);
    pill.classList.add(`det-${slug}`);
    text.textContent = platform === 'Other' ? 'Web Video' : `${platform} Detected`;

    const thumbVal = state.customThumbnailData || document.getElementById('form-thumbnail').value.trim();
    if (Storage.isValidHttpUrl(val) && !thumbVal) {
      helper?.classList.remove('hidden');
      if (statusText) {
        statusText.textContent = platform === 'YouTube'
          ? 'YouTube preview ready!'
          : `Auto-fetch ${platform === 'Other' ? 'page' : platform} thumbnail preview`;
      }
    } else {
      helper?.classList.add('hidden');
    }
  }

  async function runFormLinkPreviewFetch(manual = false) {
    const urlVal = document.getElementById('form-url').value.trim();
    if (!Storage.isValidHttpUrl(urlVal)) return;
    if (!manual && urlVal === lastAutoFetchedUrl) return;

    const btn = document.getElementById('btn-fetch-link-preview');
    const btnLabel = document.getElementById('btn-fetch-link-preview-label');
    const statusText = document.getElementById('link-preview-status');
    const thumbInput = document.getElementById('form-thumbnail');
    const titleInput = document.getElementById('form-title');

    lastAutoFetchedUrl = urlVal;

    // Instant YouTube thumbnail before any network call
    const instantYt = Storage.getAutoThumbnail(urlVal);
    if (instantYt && !thumbInput.value.trim()) {
      thumbInput.value = instantYt;
      updateLivePreview();
    }

    if (btn) btn.disabled = true;
    if (btnLabel) btnLabel.textContent = 'Fetching...';
    if (statusText) statusText.textContent = 'Fetching thumbnail preview...';

    const preview = await Storage.fetchLinkPreview(urlVal);

    // Bail out if user changed the URL while request was in flight
    if (document.getElementById('form-url').value.trim() !== urlVal) {
      if (btn) btn.disabled = false;
      if (btnLabel) btnLabel.textContent = 'Fetch preview';
      return;
    }

    let updatedAny = false;
    if (preview.thumbnail && !state.customThumbnailData && (!thumbInput.value.trim() || manual)) {
      thumbInput.value = preview.thumbnail;
      updatedAny = true;
    }
    if (preview.title && !titleInput.value.trim()) {
      titleInput.value = preview.title.slice(0, 140);
      document.getElementById('title-char-count').textContent = `${titleInput.value.length} / 140`;
      updatedAny = true;
    }

    if (btn) btn.disabled = false;
    if (btnLabel) btnLabel.textContent = 'Fetch preview';

    updatePlatformDetectionUI();
    updateLivePreview();

    if (manual) {
      if (preview.thumbnail) {
        UI.showToast('Thumbnail preview loaded!', 'success', 2000);
      } else {
        UI.showToast('This platform blocked auto-preview. Paste a thumbnail URL manually.', 'info', 3400);
      }
    } else if (updatedAny && statusText) {
      statusText.textContent = 'Preview loaded from link';
    }
  }

  /**
   * Quietly resolve & cache real thumbnails for existing bookmarks that don't have one yet.
   * (YouTube links already resolve synchronously via img.youtube.com.)
   */
  async function hydrateMissingThumbnails() {
    if (!navigator.onLine) return;
    const candidates = Storage.getVideos().filter(
      (v) => !v.thumbnail && !Storage.getAutoThumbnail(v.url) && !attemptedPreviewIds.has(v.id)
    );
    if (!candidates.length) return;

    for (const video of candidates.slice(0, 8)) {
      attemptedPreviewIds.add(video.id);
      const preview = await Storage.fetchLinkPreview(video.url);
      if (preview && preview.thumbnail) {
        const saved = Storage.updateThumbnailSilent(video.id, preview.thumbnail);
        if (saved) {
          // Swap thumbnails in-place without disrupting scroll/focus
          const safeId = window.CSS && typeof window.CSS.escape === 'function' ? window.CSS.escape(video.id) : video.id;
          document.querySelectorAll(`.video-card[data-video-id="${safeId}"] .video-thumb`).forEach((thumbWrap) => {
            const existingPh = thumbWrap.querySelector('.thumb-placeholder');
            if (existingPh) {
              const img = document.createElement('img');
              img.src = preview.thumbnail;
              img.alt = video.title;
              img.loading = 'lazy';
              img.referrerPolicy = 'no-referrer';
              img.setAttribute('data-fallback-platform', video.platform);
              img.setAttribute('data-fallback-label', video.category || video.platform);
              img.onerror = function () { UI.handleImgError(this); };
              existingPh.replaceWith(img);
            }
          });
          if (state.currentScreen === 'details' && state.activeVideoId === video.id) {
            renderDetails();
          }
        }
      }
    }
  }

  /**
   * Compress a user-selected image file into a lightweight JPEG base64 data URL
   * so custom thumbnails fit comfortably inside LocalStorage (~40-90 KB).
   */
  function compressImageFileToDataUrl(file, maxWidth = 720, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid or corrupted image.'));
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({ dataUrl, kb: Math.round((dataUrl.length * 0.75) / 1024) });
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function updateCustomThumbUI(labelText) {
    const statusEl = document.getElementById('custom-thumb-status');
    const statusText = document.getElementById('custom-thumb-status-text');
    const clearBtn = document.getElementById('btn-clear-custom-thumb');
    const uploadLabel = document.getElementById('btn-upload-thumb-label');
    const thumbUrlVal = document.getElementById('form-thumbnail').value.trim();

    if (state.customThumbnailData) {
      statusEl?.classList.remove('hidden');
      if (statusText) statusText.textContent = labelText || 'Custom image attached';
      clearBtn?.classList.remove('hidden');
      if (uploadLabel) uploadLabel.textContent = 'Change Image';
    } else {
      statusEl?.classList.add('hidden');
      if (uploadLabel) uploadLabel.textContent = 'Upload Image';
      clearBtn?.classList.toggle('hidden', !thumbUrlVal);
    }
  }

  function updateLivePreview() {
    const container = document.getElementById('live-card-preview');
    if (!container) return;

    const url = document.getElementById('form-url').value.trim();
    const title = document.getElementById('form-title').value.trim() || 'Your Video Title Will Appear Here';
    const category = document.getElementById('form-category').value || 'Category';
    const thumbnail = document.getElementById('form-thumbnail').value.trim();
    const effectiveThumb = state.customThumbnailData
      ? state.customThumbnailData
      : Storage.isValidHttpUrl(thumbnail)
      ? thumbnail
      : Storage.getAutoThumbnail(url);
    const favorite = document.getElementById('form-favorite').checked;
    const platform = Storage.detectPlatform(url) || 'YouTube';

    container.innerHTML = UI.renderVideoCard(
      {
        id: 'preview',
        url,
        title,
        category,
        platform,
        tags: state.formTags,
        thumbnail: effectiveThumb,
        favorite,
        createdAt: new Date().toISOString()
      },
      { preview: true }
    );
  }

  function clearFormErrors() {
    ['url', 'title', 'category', 'thumbnail'].forEach((field) => {
      const err = document.getElementById(`error-${field}`);
      const inp = document.getElementById(`form-${field}`);
      if (err) err.textContent = '';
      if (inp) inp.classList.remove('is-invalid');
    });
  }

  function resetVideoForm(keepToast = false) {
    state.editingVideoId = null;
    state.formTags = [];
    state.customThumbnailData = '';
    lastAutoFetchedUrl = '';
    if (urlPreviewDebounceTimer) clearTimeout(urlPreviewDebounceTimer);

    document.getElementById('video-form').reset();
    const fileInp = document.getElementById('form-thumbnail-file');
    if (fileInp) fileInp.value = '';
    updateCustomThumbUI();
    document.getElementById('form-video-id').value = '';
    document.getElementById('add-screen-title').textContent = 'Add New Video';
    document.getElementById('add-screen-subtitle').textContent = 'Bookmark any social media video URL with rich metadata';
    document.getElementById('save-btn-text').textContent = 'Save Video';
    document.getElementById('btn-cancel-edit').classList.add('hidden');
    document.getElementById('quick-cat-inline').classList.add('hidden');
    document.getElementById('title-char-count').textContent = '0 / 140';
    document.getElementById('desc-char-count').textContent = '0 / 1000';

    clearFormErrors();
    renderCategoryOptions();
    renderFormTagChips();
    renderSuggestedTags();
    updatePlatformDetectionUI();
    updateLivePreview();

    if (keepToast) UI.showToast('Form cleared', 'info');
  }

  function startEditVideo(videoId) {
    const video = Storage.getVideoById(videoId);
    if (!video) return;

    state.editingVideoId = video.id;
    state.formTags = Array.isArray(video.tags) ? video.tags.slice() : [];

    navigateTo('add', { editing: true });

    document.getElementById('add-screen-title').textContent = 'Edit Video';
    document.getElementById('add-screen-subtitle').textContent = 'Update your saved video link, category, tags, or notes';
    document.getElementById('save-btn-text').textContent = 'Update Video';
    document.getElementById('btn-cancel-edit').classList.remove('hidden');

    document.getElementById('form-video-id').value = video.id;
    document.getElementById('form-url').value = video.url;
    document.getElementById('form-title').value = video.title;
    renderCategoryOptions(video.category);
    if (video.thumbnail && /^data:image\//i.test(video.thumbnail)) {
      state.customThumbnailData = video.thumbnail;
      document.getElementById('form-thumbnail').value = '';
    } else {
      state.customThumbnailData = '';
      document.getElementById('form-thumbnail').value = video.thumbnail || '';
    }
    updateCustomThumbUI('Saved custom image');
    document.getElementById('form-description').value = video.description || '';
    document.getElementById('form-favorite').checked = Boolean(video.favorite);
    document.getElementById('title-char-count').textContent = `${video.title.length} / 140`;
    document.getElementById('desc-char-count').textContent = `${(video.description || '').length} / 1000`;

    clearFormErrors();
    renderFormTagChips();
    renderSuggestedTags();
    updatePlatformDetectionUI();
    updateLivePreview();
  }

  function handleVideoFormSubmit(e) {
    e.preventDefault();
    clearFormErrors();

    // Commit any text still typed inside tag input
    const rawTagInput = document.getElementById('form-tag-input');
    if (rawTagInput.value.trim()) {
      addFormTag(rawTagInput.value);
      rawTagInput.value = '';
    }

    const urlVal = document.getElementById('form-url').value.trim();
    const titleVal = document.getElementById('form-title').value.trim();
    const catVal = document.getElementById('form-category').value.trim();
    const thumbVal = state.customThumbnailData || document.getElementById('form-thumbnail').value.trim();
    const descVal = document.getElementById('form-description').value.trim();
    const favVal = document.getElementById('form-favorite').checked;

    let valid = true;

    if (!urlVal) {
      document.getElementById('error-url').textContent = 'Please paste a social media video URL.';
      document.getElementById('form-url').classList.add('is-invalid');
      valid = false;
    } else if (!Storage.isValidHttpUrl(urlVal)) {
      document.getElementById('error-url').textContent = 'Enter a valid URL starting with https:// or http://';
      document.getElementById('form-url').classList.add('is-invalid');
      valid = false;
    }

    if (!titleVal) {
      document.getElementById('error-title').textContent = 'Please enter a title for this video.';
      document.getElementById('form-title').classList.add('is-invalid');
      valid = false;
    }

    if (!state.customThumbnailData && thumbVal && !Storage.isValidHttpUrl(thumbVal)) {
      document.getElementById('error-thumbnail').textContent = 'Thumbnail URL must start with https:// or http://';
      document.getElementById('form-thumbnail').classList.add('is-invalid');
      valid = false;
    }

    if (!valid) {
      UI.showToast('Please fix the highlighted fields', 'error');
      return;
    }

    const finalThumbnail = state.customThumbnailData || thumbVal || Storage.getAutoThumbnail(urlVal) || '';

    const payload = {
      url: urlVal,
      title: titleVal,
      category: catVal,
      tags: state.formTags.slice(),
      thumbnail: finalThumbnail,
      description: descVal,
      favorite: favVal
    };

    if (state.editingVideoId) {
      const updated = Storage.updateVideo(state.editingVideoId, payload);
      if (updated) {
        UI.showToast('Video updated successfully', 'success');
        state.activeVideoId = updated.id;
        state.editingVideoId = null;
        resetVideoForm(false);
        navigateTo('details');
      }
    } else {
      const saved = Storage.addVideo(payload);
      if (saved) {
        UI.showToast(`Saved to ${saved.platform} bookmarks!`, 'success');
        resetVideoForm(false);
        state.activeVideoId = saved.id;
        state.previousScreen = 'library';
        navigateTo('details');
        if (!saved.thumbnail && !Storage.getAutoThumbnail(saved.url)) {
          setTimeout(hydrateMissingThumbnails, 150);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     Screen C: My Video Library
     ------------------------------------------------------------------------ */
  function renderLibrary() {
    const videos = Storage.getVideos();
    const categories = Storage.getCategories();

    if (state.libraryCategory !== 'All' && !categories.includes(state.libraryCategory)) {
      state.libraryCategory = 'All';
    }

    const catCounts = new Map();
    videos.forEach((v) => catCounts.set(v.category, (catCounts.get(v.category) || 0) + 1));

    const chipStrip = document.getElementById('library-category-chips');
    const allCats = ['All', ...categories];
    chipStrip.innerHTML = allCats.map((cat) => {
      const count = cat === 'All' ? videos.length : (catCounts.get(cat) || 0);
      const active = state.libraryCategory === cat ? 'active' : '';
      return `
        <button type="button" class="chip ${active}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-lib-cat="${UI.escapeHtml(cat)}">
          <span>${UI.escapeHtml(cat)}</span>
          <span class="chip-count">${count}</span>
        </button>
      `;
    }).join('');

    const sortEl = document.getElementById('library-sort');
    if (sortEl) sortEl.value = state.librarySort;
    applyViewToggleUI('lib', state.libraryView);

    let filtered = state.libraryCategory === 'All'
      ? videos
      : videos.filter((v) => v.category === state.libraryCategory);
    filtered = sortVideos(filtered, state.librarySort);

    document.getElementById('library-count-pill').textContent = filtered.length;

    const container = document.getElementById('library-container');
    container.className = state.libraryView === 'list' ? 'video-grid list-view' : 'video-grid';

    if (!filtered.length) {
      container.innerHTML = UI.renderEmptyState({
        iconName: 'folder',
        title: state.libraryCategory === 'All' ? 'No videos saved yet' : `No videos in "${state.libraryCategory}"`,
        message: state.libraryCategory === 'All'
          ? 'Start bookmarking your favorite videos from YouTube, TikTok, Instagram, and Facebook.'
          : 'Try choosing another category or save a new video here.',
        ctaLabel: 'Add Video',
        ctaAction: 'data-nav="add"'
      });
      return;
    }

    container.innerHTML = filtered.map((v) => UI.renderVideoCard(v)).join('');
  }

  /* ------------------------------------------------------------------------
     Screen D: Search & Discover
     ------------------------------------------------------------------------ */
  function renderSearch() {
    const videos = Storage.getVideos();
    const categories = Storage.getCategories();
    const input = document.getElementById('search-input');
    const clearBtn = document.getElementById('btn-search-clear');

    if (input && input.value !== state.searchQuery) {
      input.value = state.searchQuery;
    }
    clearBtn?.classList.toggle('hidden', !state.searchQuery);

    // Recent searches
    const recentWrap = document.getElementById('recent-searches');
    const recents = Storage.getRecentSearches();
    if (recents.length && !state.searchQuery) {
      recentWrap.classList.remove('hidden');
      recentWrap.innerHTML =
        '<span class="recent-search-label">Recent:</span>' +
        recents.map((q) =>
          `<button type="button" class="recent-chip" data-action="apply-recent-search" data-query="${UI.escapeHtml(q)}">${UI.icon('clock')}<span>${UI.escapeHtml(q)}</span></button>`
        ).join('');
    } else {
      recentWrap.classList.add('hidden');
    }

    // Platform chips
    const platWrap = document.getElementById('search-platform-chips');
    const platList = ['All', ...Storage.PLATFORMS];
    platWrap.innerHTML = platList.map((plat) => {
      const count = plat === 'All' ? videos.length : videos.filter((v) => v.platform === plat).length;
      const active = state.searchPlatform === plat ? 'active' : '';
      const pIcon = plat === 'All' ? '' : UI.icon(UI.platformIconName(plat));
      return `
        <button type="button" class="chip ${active}" data-search-plat="${UI.escapeHtml(plat)}">
          ${pIcon}
          <span>${UI.escapeHtml(plat)}</span>
          <span class="chip-count">${count}</span>
        </button>
      `;
    }).join('');

    // Category chips
    const catWrap = document.getElementById('search-category-chips');
    catWrap.innerHTML = ['All', ...categories].map((cat) => {
      const active = state.searchCategory === cat ? 'active' : '';
      return `<button type="button" class="chip ${active}" data-search-cat="${UI.escapeHtml(cat)}">${UI.escapeHtml(cat)}</button>`;
    }).join('');

    const sortEl = document.getElementById('search-sort');
    if (sortEl) sortEl.value = state.searchSort;
    applyViewToggleUI('search', state.searchView);

    // Filter results
    const q = state.searchQuery.trim().toLowerCase();
    const results = sortVideos(
      videos.filter((v) => {
        if (state.searchPlatform !== 'All' && v.platform !== state.searchPlatform) return false;
        if (state.searchCategory !== 'All' && v.category !== state.searchCategory) return false;
        if (!q) return true;
        const cleanQ = q.replace(/^#+/, '');
        const inTitle = v.title.toLowerCase().includes(cleanQ);
        const inCat = (v.category || '').toLowerCase().includes(cleanQ);
        const inTags = (v.tags || []).some((t) => t.toLowerCase().includes(cleanQ));
        const inDesc = (v.description || '').toLowerCase().includes(cleanQ);
        const inPlat = (v.platform || '').toLowerCase().includes(cleanQ);
        const inUrl = (v.url || '').toLowerCase().includes(cleanQ);
        return inTitle || inCat || inTags || inDesc || inPlat || inUrl;
      }),
      state.searchSort
    );

    const hasFilters = Boolean(q || state.searchPlatform !== 'All' || state.searchCategory !== 'All');
    document.getElementById('btn-reset-search-filters').classList.toggle('hidden', !hasFilters);

    const countEl = document.getElementById('search-results-count');
    countEl.textContent = q
      ? `Found ${results.length} ${results.length === 1 ? 'video' : 'videos'} for "${state.searchQuery.trim()}"`
      : `Showing ${results.length} ${results.length === 1 ? 'video' : 'videos'}`;

    const container = document.getElementById('search-results-container');
    container.className = state.searchView === 'list' ? 'video-grid list-view' : 'video-grid';

    if (!results.length) {
      container.innerHTML = UI.renderEmptyState({
        iconName: 'search',
        title: 'No matching videos found',
        message: 'Try a different keyword, tag, or clear your active platform and category filters.',
        ctaLabel: '',
        ctaAction: ''
      });
      return;
    }

    container.innerHTML = results
      .map((v) => UI.renderVideoCard(v, { query: state.searchQuery.trim().replace(/^#+/, '') }))
      .join('');
  }

  /* ------------------------------------------------------------------------
     Screen E: Favorites
     ------------------------------------------------------------------------ */
  function renderFavorites() {
    const allFavs = Storage.getVideos().filter((v) => v.favorite);
    document.getElementById('fav-count-pill').textContent = allFavs.length;

    const platWrap = document.getElementById('fav-platform-chips');
    const available = ['All', 'YouTube', 'TikTok', 'Instagram', 'Facebook', 'Other'];
    platWrap.innerHTML = available.map((plat) => {
      const count = plat === 'All' ? allFavs.length : allFavs.filter((v) => v.platform === plat).length;
      const active = state.favPlatform === plat ? 'active' : '';
      return `
        <button type="button" class="chip ${active}" data-fav-plat="${UI.escapeHtml(plat)}">
          <span>${UI.escapeHtml(plat)}</span>
          <span class="chip-count">${count}</span>
        </button>
      `;
    }).join('');

    applyViewToggleUI('fav', state.favView);

    const q = state.favQuery.trim().toLowerCase();
    const filtered = sortVideos(
      allFavs.filter((v) => {
        if (state.favPlatform !== 'All' && v.platform !== state.favPlatform) return false;
        if (!q) return true;
        return (
          v.title.toLowerCase().includes(q) ||
          (v.category || '').toLowerCase().includes(q) ||
          (v.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }),
      'newest'
    );

    const container = document.getElementById('favorites-container');
    container.className = state.favView === 'list' ? 'video-grid list-view' : 'video-grid';

    if (!filtered.length) {
      container.innerHTML = UI.renderEmptyState({
        iconName: 'heart',
        title: allFavs.length ? 'No favorites match this filter' : 'No favorite videos yet',
        message: allFavs.length
          ? 'Clear your search or platform filter to view all your favorited videos.'
          : 'Tap the heart icon on any video card to pin it to your Favorites collection.',
        ctaLabel: allFavs.length ? '' : 'Browse Library',
        ctaAction: 'data-nav="library"'
      });
      return;
    }

    container.innerHTML = filtered.map((v) => UI.renderVideoCard(v, { query: state.favQuery.trim() })).join('');
  }

  /* ------------------------------------------------------------------------
     Screen F: Video Details
     ------------------------------------------------------------------------ */
  function renderDetails() {
    const container = document.getElementById('details-content');
    const video = Storage.getVideoById(state.activeVideoId);
    if (!video) {
      container.innerHTML = UI.renderEmptyState({
        iconName: 'alert-triangle',
        title: 'Video not found',
        message: 'This bookmark may have been deleted.',
        ctaLabel: 'Back to Library',
        ctaAction: 'data-nav="library"'
      });
      return;
    }

    const related = sortVideos(
      Storage.getVideos().filter(
        (v) => v.id !== video.id && (v.category === video.category || v.platform === video.platform)
      ),
      'newest'
    ).slice(0, 3);

    container.innerHTML = UI.renderDetailsView(video, related);
  }

  /* ------------------------------------------------------------------------
     Screen H: Image Vault
     ------------------------------------------------------------------------ */
  function renderImages() {
    const allImages = Storage.getImages();
    const totalKb = allImages.reduce((sum, img) => sum + (Number(img.sizeKb) || 0), 0);
    const pill = document.getElementById('images-count-pill');
    const hint = document.getElementById('images-storage-hint');
    const grid = document.getElementById('images-grid');
    if (!grid) return;

    if (pill) pill.textContent = allImages.length;
    if (hint) {
      hint.textContent = `${allImages.length} ${allImages.length === 1 ? 'image' : 'images'} stored • ${totalKb} KB`;
    }

    const q = state.imagesQuery.trim().toLowerCase();
    const filtered = q
      ? allImages.filter((img) => (img.name || '').toLowerCase().includes(q))
      : allImages;

    if (!filtered.length) {
      grid.innerHTML = UI.renderEmptyState({
        iconName: 'image',
        title: allImages.length ? 'No matching images' : 'No saved images yet',
        message: allImages.length
          ? 'Try another search term or clear your filter.'
          : 'Tap "Add Images" to store screenshots, photos, and wallpapers right here in your vault.',
        ctaLabel: allImages.length ? '' : 'Add Images',
        ctaAction: 'data-action="trigger-add-images"'
      });
      return;
    }

    grid.innerHTML = filtered.map((img) => `
      <article class="image-vault-card" data-image-id="${UI.escapeHtml(img.id)}">
        <div class="image-vault-thumb" data-action="open-image" data-id="${UI.escapeHtml(img.id)}" role="button" tabindex="0" aria-label="View ${UI.escapeHtml(img.name)}">
          <img src="${UI.escapeHtml(img.dataUrl)}" alt="${UI.escapeHtml(img.name)}" loading="lazy" />
          <div class="image-vault-overlay">
            <button type="button" class="icon-btn img-overlay-btn" data-action="set-image-bg" data-id="${UI.escapeHtml(img.id)}" title="Set as background" aria-label="Set as background">
              ${UI.icon('image')}
            </button>
            <button type="button" class="icon-btn img-overlay-btn img-overlay-danger" data-action="delete-image" data-id="${UI.escapeHtml(img.id)}" title="Delete image" aria-label="Delete image">
              ${UI.icon('trash')}
            </button>
          </div>
        </div>
        <div class="image-vault-meta">
          <span class="image-vault-name" title="${UI.escapeHtml(img.name)}">${UI.escapeHtml(img.name)}</span>
          <span class="image-vault-sub">${UI.escapeHtml(UI.formatDateShort(img.createdAt))}${img.sizeKb ? ` • ${img.sizeKb} KB` : ''}</span>
        </div>
      </article>
    `).join('');
  }

  function openImageLightbox(id) {
    const img = Storage.getImages().find((item) => item.id === id);
    if (!img) return;
    state.activeLightboxImageId = id;
    const modal = document.getElementById('image-lightbox');
    document.getElementById('lightbox-title').textContent = img.name || 'Saved Image';
    document.getElementById('lightbox-sub').textContent = `${UI.formatDateFull(img.createdAt)}${img.sizeKb ? ` • ${img.sizeKb} KB` : ''}`;
    document.getElementById('lightbox-img').src = img.dataUrl;
    modal?.classList.remove('hidden');
  }

  function closeImageLightbox() {
    state.activeLightboxImageId = null;
    const modal = document.getElementById('image-lightbox');
    modal?.classList.add('hidden');
    const imgEl = document.getElementById('lightbox-img');
    if (imgEl) imgEl.src = '';
  }

  /* ------------------------------------------------------------------------
     Screen G: Settings
     ------------------------------------------------------------------------ */
  function renderSettings() {
    const settings = Storage.getSettings();
    document.getElementById('theme-opt-dark')?.classList.toggle('active', settings.theme !== 'light');
    document.getElementById('theme-opt-light')?.classList.toggle('active', settings.theme === 'light');
    document.getElementById('view-opt-grid')?.classList.toggle('active', settings.defaultView !== 'list');
    document.getElementById('view-opt-list')?.classList.toggle('active', settings.defaultView === 'list');
    updateBgSettingsUI();

    // Categories management list
    const videos = Storage.getVideos();
    const categories = Storage.getCategories();
    const counts = new Map();
    videos.forEach((v) => counts.set(v.category, (counts.get(v.category) || 0) + 1));

    const catList = document.getElementById('settings-cat-list');
    if (!categories.length) {
      catList.innerHTML = '<p class="form-hint" style="text-align:center; padding:14px 8px;">No categories yet. Add your first category above whenever you\'re ready.</p>';
    } else {
      catList.innerHTML = categories.map((cat) => {
        const c = counts.get(cat) || 0;
        return `
          <div class="settings-cat-row">
            <div class="settings-cat-name-wrap">
              ${UI.icon('folder')}
              <span class="settings-cat-name">${UI.escapeHtml(cat)}</span>
              <span class="settings-cat-count">${c}</span>
            </div>
            <div class="settings-cat-actions">
              <button type="button" class="icon-btn" data-action="rename-category" data-category="${UI.escapeHtml(cat)}" aria-label="Rename ${UI.escapeHtml(cat)}" title="Rename">
                ${UI.icon('edit')}
              </button>
              <button type="button" class="icon-btn" data-action="delete-category" data-category="${UI.escapeHtml(cat)}" aria-label="Delete ${UI.escapeHtml(cat)}" title="Delete">
                ${UI.icon('trash')}
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    // Storage meter
    const stats = Storage.getStorageStats();
    document.getElementById('settings-storage-usage').textContent = `${stats.kb} KB / ~5 MB`;
    document.getElementById('settings-storage-fill').style.width = `${stats.pct}%`;
    document.getElementById('settings-storage-counts').textContent =
      `${stats.videoCount} ${stats.videoCount === 1 ? 'video' : 'videos'} • ${stats.categoryCount} ${stats.categoryCount === 1 ? 'category' : 'categories'}`;
  }

  /* ------------------------------------------------------------------------
     Rename Category Modal
     ------------------------------------------------------------------------ */
  function openRenameModal(category) {
    state.renamingCategory = category;
    const modal = document.getElementById('rename-cat-modal');
    const input = document.getElementById('rename-cat-input');
    const err = document.getElementById('rename-cat-error');
    input.value = category;
    err.textContent = '';
    modal.classList.remove('hidden');
    setTimeout(() => {
      input.focus();
      input.select();
    }, 50);
  }

  function closeRenameModal() {
    state.renamingCategory = null;
    document.getElementById('rename-cat-modal').classList.add('hidden');
  }

  /* ------------------------------------------------------------------------
     Export / Import JSON Backups
     ------------------------------------------------------------------------ */
  function handleExportJson() {
    const data = Storage.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reely-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    UI.showToast(`Exported ${data.videos.length} videos to JSON`, 'success');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = Storage.parseImportPayload(String(reader.result || ''));
      if (!parsed.ok) {
        UI.showToast(parsed.error, 'error', 4000);
        return;
      }
      if (!parsed.videos.length) {
        UI.showToast('No valid video records found in this file', 'error');
        return;
      }
      state.pendingImport = parsed;
      const msg = document.getElementById('import-modal-message');
      msg.textContent = `Found ${parsed.videos.length} valid ${parsed.videos.length === 1 ? 'video' : 'videos'}${parsed.skipped ? ` (${parsed.skipped} invalid skipped)` : ''}. Choose how to restore this backup:`;
      document.getElementById('import-modal').classList.remove('hidden');
    };
    reader.onerror = () => UI.showToast('Failed to read backup file', 'error');
    reader.readAsText(file);
  }

  function closeImportModal() {
    state.pendingImport = null;
    document.getElementById('import-modal').classList.add('hidden');
    document.getElementById('import-file-input').value = '';
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Global click delegation
    document.addEventListener('click', async (e) => {
      // Navigation buttons
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        const dest = navBtn.getAttribute('data-nav');
        navigateTo(dest, { focusSearch: dest === 'search' });
        return;
      }

      // Home showcase platform filter pills
      const homePlatBtn = e.target.closest('[data-home-plat]');
      if (homePlatBtn) {
        const plat = homePlatBtn.getAttribute('data-home-plat');
        state.homePlatformFilter = state.homePlatformFilter === plat && plat !== 'All' ? 'All' : plat;
        renderHome();
        return;
      }

      // Library category chips
      const libCatBtn = e.target.closest('[data-lib-cat]');
      if (libCatBtn) {
        state.libraryCategory = libCatBtn.getAttribute('data-lib-cat');
        renderLibrary();
        return;
      }

      // Search platform chips
      const spBtn = e.target.closest('[data-search-plat]');
      if (spBtn) {
        state.searchPlatform = spBtn.getAttribute('data-search-plat');
        renderSearch();
        return;
      }

      // Search category chips
      const scBtn = e.target.closest('[data-search-cat]');
      if (scBtn) {
        state.searchCategory = scBtn.getAttribute('data-search-cat');
        renderSearch();
        return;
      }

      // Favorites platform chips
      const fpBtn = e.target.closest('[data-fav-plat]');
      if (fpBtn) {
        state.favPlatform = fpBtn.getAttribute('data-fav-plat');
        renderFavorites();
        return;
      }

      // Theme segmented buttons
      const themeBtn = e.target.closest('[data-set-theme]');
      if (themeBtn) {
        applyTheme(themeBtn.getAttribute('data-set-theme'));
        UI.showToast(`Switched to ${themeBtn.getAttribute('data-set-theme')} mode`, 'info', 2000);
        return;
      }

      // Default view segmented buttons
      const defViewBtn = e.target.closest('[data-set-default-view]');
      if (defViewBtn) {
        const v = defViewBtn.getAttribute('data-set-default-view');
        Storage.updateSettings({ defaultView: v });
        state.libraryView = v;
        state.searchView = v;
        state.favView = v;
        renderSettings();
        UI.showToast(`Default view set to ${v === 'grid' ? 'Grid' : 'List'}`, 'info', 2000);
        return;
      }

      // View toggle buttons inside screens
      const viewBtn = e.target.closest('.view-toggle .view-btn');
      if (viewBtn) {
        const v = viewBtn.getAttribute('data-view');
        if (viewBtn.id.startsWith('lib-')) {
          state.libraryView = v;
          Storage.updateSettings({ defaultView: v });
          renderLibrary();
        } else if (viewBtn.id.startsWith('search-')) {
          state.searchView = v;
          renderSearch();
        } else if (viewBtn.id.startsWith('fav-')) {
          state.favView = v;
          renderFavorites();
        }
        return;
      }

      // Action triggers
      const actEl = e.target.closest('[data-action]');
      if (!actEl) return;
      const action = actEl.getAttribute('data-action');

      switch (action) {
        case 'open-details': {
          state.activeVideoId = actEl.getAttribute('data-id');
          navigateTo('details');
          break;
        }
        case 'toggle-fav': {
          e.stopPropagation();
          const id = actEl.getAttribute('data-id');
          const updated = Storage.toggleFavorite(id);
          if (updated) {
            UI.showToast(
              updated.favorite ? 'Added to Favorites' : 'Removed from Favorites',
              updated.favorite ? 'success' : 'info',
              1800
            );
            renderScreen(state.currentScreen);
            if (updated.favorite) {
              const safeId = window.CSS && typeof window.CSS.escape === 'function' ? window.CSS.escape(id) : id;
              const selector = `[data-action="toggle-fav"][data-id="${safeId}"]`;
              document.querySelectorAll(selector).forEach((btn) => btn.classList.add('pop'));
            }
          }
          break;
        }
        case 'filter-category': {
          const cat = actEl.getAttribute('data-category');
          state.libraryCategory = cat;
          navigateTo('library');
          break;
        }
        case 'filter-platform': {
          state.searchPlatform = actEl.getAttribute('data-platform');
          state.searchCategory = 'All';
          state.searchQuery = '';
          navigateTo('search');
          break;
        }
        case 'filter-tag': {
          e.stopPropagation();
          const tag = actEl.getAttribute('data-tag');
          state.searchQuery = tag;
          state.searchPlatform = 'All';
          state.searchCategory = 'All';
          Storage.pushRecentSearch(tag);
          navigateTo('search');
          break;
        }
        case 'apply-recent-search': {
          state.searchQuery = actEl.getAttribute('data-query') || '';
          renderSearch();
          break;
        }
        case 'remove-form-tag': {
          const idx = Number(actEl.getAttribute('data-index'));
          state.formTags.splice(idx, 1);
          renderFormTagChips();
          renderSuggestedTags();
          updateLivePreview();
          break;
        }
        case 'add-suggested-tag': {
          addFormTag(actEl.getAttribute('data-tag'));
          break;
        }
        case 'copy-url-mini': {
          const ok = await copyToClipboard(actEl.getAttribute('data-url'));
          UI.showToast(ok ? 'URL copied to clipboard' : 'Could not copy URL', ok ? 'success' : 'error');
          break;
        }
        case 'trigger-add-images': {
          document.getElementById('vault-images-input')?.click();
          break;
        }
        case 'open-image': {
          openImageLightbox(actEl.getAttribute('data-id'));
          break;
        }
        case 'set-image-bg': {
          e.stopPropagation();
          const img = Storage.getImages().find((item) => item.id === actEl.getAttribute('data-id'));
          if (!img) break;
          Storage.updateSettings({ customBg: img.dataUrl });
          applyAppBackground();
          updateBgSettingsUI();
          UI.showToast('Set as app background!', 'success', 2000);
          break;
        }
        case 'delete-image': {
          e.stopPropagation();
          const imgId = actEl.getAttribute('data-id');
          const img = Storage.getImages().find((item) => item.id === imgId);
          if (!img) break;
          const confirmed = await UI.confirmDialog({
            title: 'Delete Image?',
            message: `"${img.name}" will be permanently removed from your image vault.`,
            confirmText: 'Delete',
            danger: true
          });
          if (!confirmed) break;
          Storage.deleteImage(imgId);
          if (state.activeLightboxImageId === imgId) closeImageLightbox();
          renderImages();
          updateGlobalCounters();
          UI.showToast('Image deleted', 'success', 1800);
          break;
        }
        case 'rename-category': {
          openRenameModal(actEl.getAttribute('data-category'));
          break;
        }
        case 'delete-category': {
          const cat = actEl.getAttribute('data-category');
          const confirmed = await UI.confirmDialog({
            title: `Delete "${cat}"?`,
            message: 'Any videos in this category will be kept safely (moved to another category or left uncategorized).',
            confirmText: 'Delete Category',
            danger: true
          });
          if (!confirmed) break;
          const res = Storage.deleteCategory(cat);
          if (!res.ok) {
            UI.showToast(res.error, 'error');
          } else {
            UI.showToast(
              res.fallback
                ? `Deleted "${cat}" (moved videos to "${res.fallback}")`
                : `Deleted "${cat}"`,
              'success'
            );
            renderSettings();
            updateGlobalCounters();
          }
          break;
        }
      }
    });

    // Keyboard activation for video thumbnail cards & global shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('image-lightbox')?.classList.contains('hidden')) {
          closeImageLightbox();
          return;
        }
        if (!document.getElementById('rename-cat-modal').classList.contains('hidden')) {
          closeRenameModal();
          return;
        }
        if (!document.getElementById('import-modal').classList.contains('hidden')) {
          closeImportModal();
          return;
        }
      }

      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.image-vault-thumb[role="button"]')) {
        e.preventDefault();
        openImageLightbox(e.target.getAttribute('data-id'));
        return;
      }

      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.video-thumb[role="button"]')) {
        e.preventDefault();
        state.activeVideoId = e.target.getAttribute('data-id');
        navigateTo('details');
        return;
      }

      // Global shortcuts: Ctrl/Cmd+K or '/' opens Search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigateTo('search', { focusSearch: true });
      } else if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        e.preventDefault();
        navigateTo('search', { focusSearch: true });
      }
    });

    // Sidebar collapse
    document.getElementById('btn-sidebar-collapse').addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      const collapsed = sidebar.classList.toggle('collapsed');
      Storage.updateSettings({ sidebarCollapsed: collapsed });
    });

    // Theme toggles in sidebar & mobile header
    const toggleTheme = () => {
      const curr = Storage.getSettings().theme;
      applyTheme(curr === 'dark' ? 'light' : 'dark');
    };
    document.getElementById('btn-sidebar-theme').addEventListener('click', toggleTheme);
    document.getElementById('btn-mobile-theme').addEventListener('click', toggleTheme);

    // Settings: Custom glass background wallpaper upload & reset
    const bgFileInput = document.getElementById('bg-file-input');
    const triggerBgUpload = () => bgFileInput?.click();
    const resetBgAction = () => {
      Storage.updateSettings({ customBg: '' });
      applyAppBackground();
      updateBgSettingsUI();
      UI.showToast('Restored default glass backdrop', 'info', 2000);
    };

    document.getElementById('stat-card-categories')?.addEventListener('click', () => navigateTo('settings'));
    document.getElementById('btn-upload-bg')?.addEventListener('click', triggerBgUpload);
    bgFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const { dataUrl, kb } = await compressImageFileToDataUrl(file, 1440, 0.72);
        Storage.updateSettings({ customBg: dataUrl });
        applyAppBackground();
        updateBgSettingsUI();
        UI.showToast(`Background image updated (${kb} KB)`, 'success', 2200);
      } catch (err) {
        UI.showToast(err.message || 'Could not load image', 'error');
      } finally {
        bgFileInput.value = '';
      }
    });
    document.getElementById('btn-reset-bg')?.addEventListener('click', resetBgAction);

    // Image Vault screen events
    const vaultImagesInput = document.getElementById('vault-images-input');
    document.getElementById('btn-add-vault-images')?.addEventListener('click', () => {
      vaultImagesInput?.click();
    });
    vaultImagesInput?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      let addedCount = 0;
      let failedMsg = '';
      for (const file of files) {
        try {
          const { dataUrl, kb } = await compressImageFileToDataUrl(file, 1280, 0.76);
          const cleanName = (file.name || 'Saved Image').replace(/\.[^.]+$/, '');
          const res = Storage.addImage({ dataUrl, name: cleanName, sizeKb: kb });
          if (res.ok) {
            addedCount++;
          } else {
            failedMsg = res.error;
            break;
          }
        } catch (err) {
          failedMsg = err.message || 'Could not load image.';
        }
      }
      vaultImagesInput.value = '';
      renderImages();
      updateGlobalCounters();
      if (addedCount > 0) {
        UI.showToast(
          `Saved ${addedCount} ${addedCount === 1 ? 'image' : 'images'} to vault`,
          'success',
          2200
        );
      }
      if (failedMsg) {
        UI.showToast(failedMsg, 'error', 3600);
      }
    });

    document.getElementById('images-search-input')?.addEventListener('input', (e) => {
      state.imagesQuery = e.target.value;
      renderImages();
    });

    // Image Lightbox controls
    document.getElementById('btn-lightbox-close')?.addEventListener('click', closeImageLightbox);
    document.getElementById('image-lightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'image-lightbox') closeImageLightbox();
    });
    document.getElementById('btn-lightbox-set-bg')?.addEventListener('click', () => {
      const img = Storage.getImages().find((item) => item.id === state.activeLightboxImageId);
      if (!img) return;
      Storage.updateSettings({ customBg: img.dataUrl });
      applyAppBackground();
      updateBgSettingsUI();
      UI.showToast('Set as app background!', 'success', 2000);
    });
    document.getElementById('btn-lightbox-download')?.addEventListener('click', () => {
      const img = Storage.getImages().find((item) => item.id === state.activeLightboxImageId);
      if (!img) return;
      const a = document.createElement('a');
      a.href = img.dataUrl;
      a.download = `${(img.name || 'reely-image').replace(/[^\w-]+/g, '_')}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
    document.getElementById('btn-lightbox-delete')?.addEventListener('click', async () => {
      const imgId = state.activeLightboxImageId;
      const img = Storage.getImages().find((item) => item.id === imgId);
      if (!img) return;
      const confirmed = await UI.confirmDialog({
        title: 'Delete Image?',
        message: `"${img.name}" will be permanently removed from your image vault.`,
        confirmText: 'Delete',
        danger: true
      });
      if (!confirmed) return;
      Storage.deleteImage(imgId);
      closeImageLightbox();
      renderImages();
      updateGlobalCounters();
      UI.showToast('Image deleted', 'success', 1800);
    });

    // Add / Edit Form events
    const formUrl = document.getElementById('form-url');
    const formTitle = document.getElementById('form-title');
    const formCat = document.getElementById('form-category');
    const formThumb = document.getElementById('form-thumbnail');
    const formDesc = document.getElementById('form-description');
    const formFav = document.getElementById('form-favorite');

    formUrl.addEventListener('input', () => {
      updatePlatformDetectionUI();
      updateLivePreview();
      if (urlPreviewDebounceTimer) clearTimeout(urlPreviewDebounceTimer);
      const val = formUrl.value.trim();
      if (Storage.isValidHttpUrl(val)) {
        urlPreviewDebounceTimer = setTimeout(() => {
          if (!document.getElementById('form-thumbnail').value.trim() || !document.getElementById('form-title').value.trim()) {
            runFormLinkPreviewFetch(false);
          }
        }, 550);
      }
    });
    formTitle.addEventListener('input', () => {
      document.getElementById('title-char-count').textContent = `${formTitle.value.length} / 140`;
      updateLivePreview();
    });
    formCat.addEventListener('change', updateLivePreview);
    formThumb.addEventListener('input', () => {
      if (formThumb.value.trim() && state.customThumbnailData) {
        state.customThumbnailData = '';
      }
      updateCustomThumbUI();
      updatePlatformDetectionUI();
      updateLivePreview();
    });
    formDesc.addEventListener('input', () => {
      document.getElementById('desc-char-count').textContent = `${formDesc.value.length} / 1000`;
    });
    formFav.addEventListener('change', updateLivePreview);

    // Custom thumbnail file upload (gallery / computer)
    const thumbFileInput = document.getElementById('form-thumbnail-file');
    document.getElementById('btn-upload-thumb').addEventListener('click', () => {
      thumbFileInput.click();
    });
    thumbFileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const { dataUrl, kb } = await compressImageFileToDataUrl(file, 720, 0.78);
        state.customThumbnailData = dataUrl;
        formThumb.value = '';
        document.getElementById('error-thumbnail').textContent = '';
        formThumb.classList.remove('is-invalid');
        updateCustomThumbUI(`Custom image (${kb} KB)`);
        updatePlatformDetectionUI();
        updateLivePreview();
        UI.showToast(`Custom thumbnail added (${kb} KB)`, 'success', 2000);
      } catch (err) {
        UI.showToast(err.message || 'Could not load image', 'error');
      } finally {
        thumbFileInput.value = '';
      }
    });

    // Clear custom thumbnail / URL to revert to default link thumbnail
    document.getElementById('btn-clear-custom-thumb').addEventListener('click', () => {
      state.customThumbnailData = '';
      formThumb.value = '';
      thumbFileInput.value = '';
      updateCustomThumbUI();
      updatePlatformDetectionUI();
      updateLivePreview();
      UI.showToast('Using default link thumbnail', 'info', 1800);
    });

    // Paste URL helper
    document.getElementById('btn-paste-url').addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          formUrl.value = text.trim();
          updatePlatformDetectionUI();
          updateLivePreview();
          UI.showToast('URL pasted from clipboard', 'success', 1800);
          if (Storage.isValidHttpUrl(text.trim())) {
            runFormLinkPreviewFetch(false);
          }
        } else {
          UI.showToast('Clipboard is empty', 'info');
        }
      } catch {
        UI.showToast('Paste manually with Ctrl/Cmd+V', 'info');
        formUrl.focus();
      }
    });

    // Manual auto-fetch link preview helper (YouTube, TikTok, Instagram, Facebook, Web)
    document.getElementById('btn-fetch-link-preview').addEventListener('click', () => {
      runFormLinkPreviewFetch(true);
    });

    // Inline quick new category on Add screen
    const quickCatWrap = document.getElementById('quick-cat-inline');
    const quickCatInput = document.getElementById('quick-cat-input');
    document.getElementById('btn-quick-new-cat').addEventListener('click', () => {
      quickCatWrap.classList.remove('hidden');
      quickCatInput.focus();
    });
    document.getElementById('btn-cancel-quick-cat').addEventListener('click', () => {
      quickCatWrap.classList.add('hidden');
      quickCatInput.value = '';
    });
    document.getElementById('btn-save-quick-cat').addEventListener('click', () => {
      const res = Storage.addCategory(quickCatInput.value);
      if (!res.ok) {
        UI.showToast(res.error, 'error');
        return;
      }
      renderCategoryOptions(res.name);
      quickCatInput.value = '';
      quickCatWrap.classList.add('hidden');
      updateLivePreview();
      UI.showToast(`Added category "${res.name}"`, 'success');
    });

    // Tag chip input
    const tagInput = document.getElementById('form-tag-input');
    document.getElementById('tag-input-box').addEventListener('click', () => tagInput.focus());
    tagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        addFormTag(tagInput.value);
        tagInput.value = '';
      } else if (e.key === 'Backspace' && !tagInput.value && state.formTags.length) {
        state.formTags.pop();
        renderFormTagChips();
        renderSuggestedTags();
        updateLivePreview();
      }
    });
    tagInput.addEventListener('blur', () => {
      if (tagInput.value.trim()) {
        addFormTag(tagInput.value);
        tagInput.value = '';
      }
    });

    document.getElementById('video-form').addEventListener('submit', handleVideoFormSubmit);
    document.getElementById('btn-reset-form').addEventListener('click', () => resetVideoForm(true));
    document.getElementById('btn-cancel-edit').addEventListener('click', () => {
      const targetId = state.editingVideoId;
      resetVideoForm(false);
      if (targetId) {
        state.activeVideoId = targetId;
        navigateTo('details');
      } else {
        navigateTo('library');
      }
    });

    // Library sort
    document.getElementById('library-sort').addEventListener('change', (e) => {
      state.librarySort = e.target.value;
      renderLibrary();
    });

    // Search controls
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderSearch();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && searchInput.value.trim()) {
        Storage.pushRecentSearch(searchInput.value.trim());
      }
    });
    document.getElementById('btn-search-clear').addEventListener('click', () => {
      state.searchQuery = '';
      renderSearch();
      searchInput.focus();
    });
    document.getElementById('search-sort').addEventListener('change', (e) => {
      state.searchSort = e.target.value;
      renderSearch();
    });
    document.getElementById('btn-reset-search-filters').addEventListener('click', () => {
      state.searchQuery = '';
      state.searchPlatform = 'All';
      state.searchCategory = 'All';
      state.searchSort = 'newest';
      renderSearch();
    });

    // Favorites search
    document.getElementById('fav-search-input').addEventListener('input', (e) => {
      state.favQuery = e.target.value;
      renderFavorites();
    });

    // Details screen topbar & copy button
    document.getElementById('btn-details-back').addEventListener('click', () => {
      navigateTo(state.previousScreen || 'library');
    });
    document.getElementById('btn-details-edit').addEventListener('click', () => {
      if (state.activeVideoId) startEditVideo(state.activeVideoId);
    });
    document.getElementById('btn-details-delete').addEventListener('click', async () => {
      const video = Storage.getVideoById(state.activeVideoId);
      if (!video) return;
      const confirmed = await UI.confirmDialog({
        title: 'Delete Video Bookmark?',
        message: `"${video.title}" will be permanently removed from your library.`,
        confirmText: 'Delete Video',
        danger: true
      });
      if (!confirmed) return;
      Storage.deleteVideo(video.id);
      UI.showToast('Video removed from vault', 'success');
      navigateTo(state.previousScreen || 'library');
    });

    // Copy URL primary button & inline video preview inside details (delegated)
    document.getElementById('details-content').addEventListener('click', async (e) => {
      const embedTrigger = e.target.closest('[data-action="play-inline-embed"]');
      if (embedTrigger) {
        const heroMedia = document.getElementById('details-hero-media');
        const embedSrc = embedTrigger.getAttribute('data-embed-src');
        const embedTitle = embedTrigger.getAttribute('data-embed-title') || 'Video preview';
        if (heroMedia && embedSrc) {
          heroMedia.innerHTML = `
            <iframe
              class="details-embed-iframe"
              src="${UI.escapeHtml(embedSrc)}"
              title="${UI.escapeHtml(embedTitle)}"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin"
            ></iframe>
          `;
        }
        return;
      }

      const copyBtn = e.target.closest('#btn-copy-url');
      if (!copyBtn) return;
      const ok = await copyToClipboard(copyBtn.getAttribute('data-url'));
      if (ok) {
        copyBtn.innerHTML = `${UI.icon('check')}<span>Copied!</span>`;
        UI.showToast('Original URL copied to clipboard', 'success', 2000);
        setTimeout(() => {
          copyBtn.innerHTML = `${UI.icon('copy')}<span>Copy URL</span>`;
        }, 1800);
      } else {
        UI.showToast('Could not access clipboard', 'error');
      }
    });

    // Settings: add category
    document.getElementById('settings-add-cat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('settings-cat-input');
      const res = Storage.addCategory(input.value);
      if (!res.ok) {
        UI.showToast(res.error, 'error');
        return;
      }
      input.value = '';
      renderSettings();
      updateGlobalCounters();
      UI.showToast(`Category "${res.name}" added`, 'success');
    });

    // Rename category modal submit/cancel
    document.getElementById('rename-cat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('rename-cat-input').value;
      const res = Storage.renameCategory(state.renamingCategory, val);
      if (!res.ok) {
        document.getElementById('rename-cat-error').textContent = res.error;
        return;
      }
      closeRenameModal();
      renderSettings();
      UI.showToast(`Category renamed to "${res.name}"`, 'success');
    });
    document.getElementById('rename-cat-cancel').addEventListener('click', closeRenameModal);
    document.getElementById('rename-cat-modal').addEventListener('click', (e) => {
      if (e.target.id === 'rename-cat-modal') closeRenameModal();
    });

    // Settings: Export / Import / Samples / Clear
    document.getElementById('btn-export-json').addEventListener('click', handleExportJson);
    document.getElementById('btn-import-json').addEventListener('click', () => {
      document.getElementById('import-file-input').click();
    });
    document.getElementById('import-file-input').addEventListener('change', (e) => {
      handleImportFile(e.target.files[0]);
    });

    document.getElementById('btn-import-merge').addEventListener('click', () => {
      if (!state.pendingImport) return;
      const result = Storage.applyImport(state.pendingImport, 'merge');
      closeImportModal();
      renderSettings();
      updateGlobalCounters();
      UI.showToast(
        `Merged ${result.added} new ${result.added === 1 ? 'video' : 'videos'}${result.skippedDupes ? ` (${result.skippedDupes} duplicates skipped)` : ''}`,
        'success'
      );
    });
    document.getElementById('btn-import-replace').addEventListener('click', () => {
      if (!state.pendingImport) return;
      const result = Storage.applyImport(state.pendingImport, 'replace');
      closeImportModal();
      renderSettings();
      updateGlobalCounters();
      UI.showToast(`Library replaced with ${result.added} videos`, 'success');
    });
    document.getElementById('btn-import-cancel').addEventListener('click', closeImportModal);
    document.getElementById('import-modal').addEventListener('click', (e) => {
      if (e.target.id === 'import-modal') closeImportModal();
    });

    document.getElementById('btn-clear-library').addEventListener('click', async () => {
      const count = Storage.getVideos().length;
      if (!count) {
        UI.showToast('Your library is already empty', 'info');
        return;
      }
      const confirmed = await UI.confirmDialog({
        title: 'Clear Entire Library?',
        message: `This will permanently delete all ${count} saved ${count === 1 ? 'video' : 'videos'} from this device. Export a JSON backup first if you want to keep them.`,
        confirmText: 'Yes, Clear All',
        danger: true
      });
      if (!confirmed) return;
      Storage.clearLibrary();
      renderSettings();
      updateGlobalCounters();
      UI.showToast('Library cleared', 'success');
    });
  }

  /* ------------------------------------------------------------------------
     PWA Service Worker Registration (gracefully skipped on file://)
     ------------------------------------------------------------------------ */
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // Non-fatal in local preview
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    Storage.init();
    UI.hydrateIcons(document);

    const settings = Storage.getSettings();
    state.libraryView = settings.defaultView || 'grid';
    state.searchView = settings.defaultView || 'grid';
    state.favView = settings.defaultView || 'grid';

    applyTheme(settings.theme);
    applyAppBackground();
    resolveWhiteFavicon(0);

    if (settings.sidebarCollapsed) {
      document.getElementById('sidebar').classList.add('collapsed');
    }

    bindEvents();
    renderCategoryOptions();
    renderSuggestedTags();
    renderHome();
    startLiveClock();
    updateGlobalCounters();
    registerServiceWorker();
    setTimeout(hydrateMissingThumbnails, 400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
