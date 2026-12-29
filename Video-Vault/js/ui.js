/* ==========================================================================
   VIDEO VAULT — UI Rendering & Lucide-Style Icon Module (js/ui.js)
   Pure DOM string helpers with strict HTML escaping (XSS-safe).
   ========================================================================== */

(function (global) {
  'use strict';

  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    'layout-grid': '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    list: '<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    'panel-left-close': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    'play-circle': '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'arrow-up-down': '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
    'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    'alert-triangle': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    tag: '<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    // Platform brand-style minimal icons
    youtube: '<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
    tiktok: '<path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>',
    instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>',
    facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>'
  };

  function icon(name, extraClass = '') {
    const body = ICONS[name] || ICONS.play;
    const cls = extraClass ? `lucide ${extraClass}` : 'lucide';
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      if (name) {
        el.innerHTML = icon(name);
      }
    });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightText(text, query) {
    const raw = String(text == null ? '' : text);
    const q = String(query || '').trim();
    if (!q || q.length < 1) return escapeHtml(raw);
    const re = new RegExp(`(${escapeRegExp(q)})`, 'ig');
    return raw
      .split(re)
      .map((part, idx) => (idx % 2 === 1 ? `<mark class="search-hl">${escapeHtml(part)}</mark>` : escapeHtml(part)))
      .join('');
  }

  function platformSlug(platform) {
    const key = String(platform || 'Other').toLowerCase();
    if (['youtube', 'tiktok', 'instagram', 'facebook'].includes(key)) return key;
    return 'other';
  }

  function platformIconName(platform) {
    const slug = platformSlug(platform);
    return slug === 'other' ? 'globe' : slug;
  }

  function formatDateShort(iso) {
    if (!iso) return 'Today';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Recently';
    const diffMs = Date.now() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  }

  function formatDateFull(iso) {
    if (!iso) return 'Unknown date';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Unknown date';
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function buildPlaceholderHTML(platform, captionText) {
    const slug = platformSlug(platform);
    const pIcon = platformIconName(platform);
    const label = captionText || `${platform || 'Video'} Bookmark`;
    return `
      <div class="thumb-placeholder ph-${slug}">
        <span class="ph-emblem">${icon(pIcon)}</span>
        <span class="ph-caption">${escapeHtml(label)}</span>
      </div>
    `;
  }

  function resolveThumbnailUrl(video) {
    if (video && video.thumbnail && /^(https?:\/\/|data:image\/)/i.test(video.thumbnail)) {
      return video.thumbnail;
    }
    if (video && video.url && global.VVStorage && typeof global.VVStorage.getAutoThumbnail === 'function') {
      return global.VVStorage.getAutoThumbnail(video.url);
    }
    return '';
  }

  function buildThumbnailHTML(video, large = false) {
    const placeholderLabel = large ? `Saved ${video.platform} Video` : video.category || video.platform;
    const src = resolveThumbnailUrl(video);
    if (src) {
      return `
        <img
          src="${escapeHtml(src)}"
          alt="${escapeHtml(video.title)}"
          loading="lazy"
          referrerpolicy="no-referrer"
          data-fallback-platform="${escapeHtml(video.platform)}"
          data-fallback-label="${escapeHtml(placeholderLabel)}"
          onerror="window.VVUI.handleImgError(this)"
        />
      `;
    }
    return buildPlaceholderHTML(video.platform, placeholderLabel);
  }

  function handleImgError(imgEl) {
    const platform = imgEl.getAttribute('data-fallback-platform') || 'Other';
    const label = imgEl.getAttribute('data-fallback-label') || platform;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildPlaceholderHTML(platform, label);
    const placeholder = wrapper.firstElementChild;
    if (imgEl.parentNode) {
      imgEl.parentNode.replaceChild(placeholder, imgEl);
    }
  }

  /**
   * Flat circular brand-color social media icons (zero 3D/gloss).
   */
  const PLATFORM_CIRCLE_SVGS = {
    youtube: `
      <svg class="plat-circle-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="24" fill="#FF0000"/>
        <path d="M36.3 18.2a3.4 3.4 0 0 0-2.4-2.4C31.8 15.2 24 15.2 24 15.2s-7.8 0-9.9.6a3.4 3.4 0 0 0-2.4 2.4C11.1 20.3 11.1 24 11.1 24s0 3.7.6 5.8a3.4 3.4 0 0 0 2.4 2.4c2.1.6 9.9.6 9.9.6s7.8 0 9.9-.6a3.4 3.4 0 0 0 2.4-2.4c.6-2.1.6-5.8.6-5.8s0-3.7-.6-5.8Z" fill="#FFFFFF"/>
        <path d="M21.4 27.9v-7.8l6.7 3.9-6.7 3.9Z" fill="#FF0000"/>
      </svg>
    `,
    tiktok: `
      <svg class="plat-circle-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="23.25" fill="#0B0B0D" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <path d="M28.6 12.5h-4.1v16.1a3.6 3.6 0 1 1-2.5-3.4v-4.2a7.7 7.7 0 1 0 6.6 7.6v-8.1a9.8 9.8 0 0 0 5.7 1.8v-4.1a5.8 5.8 0 0 1-5.7-5.7Z" fill="#FFFFFF"/>
      </svg>
    `,
    instagram: `
      <svg class="plat-circle-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ig-flat-circle" x1="6" y1="42" x2="42" y2="6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FCAF45"/>
            <stop offset="30%" stop-color="#FD1D1D"/>
            <stop offset="62%" stop-color="#E1306C"/>
            <stop offset="100%" stop-color="#833AB4"/>
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="24" fill="url(#ig-flat-circle)"/>
        <rect x="13.5" y="13.5" width="21" height="21" rx="6.2" stroke="#FFFFFF" stroke-width="2.9"/>
        <circle cx="24" cy="24" r="5" stroke="#FFFFFF" stroke-width="2.9"/>
        <circle cx="30" cy="18" r="1.55" fill="#FFFFFF"/>
      </svg>
    `,
    facebook: `
      <svg class="plat-circle-svg" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="24" fill="#3B5998"/>
        <path d="M26.5 38V25.5h4.2l.6-4.9h-4.8v-3.1c0-1.4.4-2.4 2.4-2.4h2.6v-4.3c-.4-.1-2-.2-3.7-.2-3.7 0-6.2 2.2-6.2 6.4v3.6h-4.2v4.9h4.2V38h4.9Z" fill="#FFFFFF"/>
      </svg>
    `
  };

  function renderPlatformCircleIcon(platform) {
    const slug = platformSlug(platform);
    return PLATFORM_CIRCLE_SVGS[slug] || icon(platformIconName(platform));
  }

  function renderPlatformPill(platform) {
    const slug = platformSlug(platform);
    const pIcon = platformIconName(platform);
    return `<span class="platform-pill pill-${slug}">${icon(pIcon)}<span>${escapeHtml(platform || 'Other')}</span></span>`;
  }

  /**
   * Render a single video card (grid or list layout inherits from container class).
   */
  function renderVideoCard(video, options = {}) {
    const { query = '', preview = false } = options;
    const tags = Array.isArray(video.tags) ? video.tags.slice(0, 3) : [];
    const extraTagsCount = Array.isArray(video.tags) && video.tags.length > 3 ? video.tags.length - 3 : 0;
    const safeUrl = video.url && /^https?:\/\//i.test(video.url) ? video.url : '#';
    const favClass = video.favorite ? 'card-fav-btn is-fav' : 'card-fav-btn';
    const favIcon = icon('heart', video.favorite ? 'icon-filled' : '');

    return `
      <article class="video-card" data-video-id="${escapeHtml(video.id || 'preview')}">
        <div class="video-thumb" ${preview ? '' : `data-action="open-details" data-id="${escapeHtml(video.id)}" role="button" tabindex="0" aria-label="View details for ${escapeHtml(video.title)}"`}>
          ${buildThumbnailHTML(video, false)}
          <div class="thumb-overlay-gradient"></div>
          ${renderPlatformPill(video.platform)}
          ${preview ? '' : `
            <button type="button" class="${favClass}" data-action="toggle-fav" data-id="${escapeHtml(video.id)}" aria-label="${video.favorite ? 'Remove from favorites' : 'Add to favorites'}" title="${video.favorite ? 'Remove from favorites' : 'Add to favorites'}">
              ${favIcon}
            </button>
            <div class="thumb-play-hint">
              <span class="thumb-play-circle">${icon('play')}</span>
            </div>
          `}
        </div>
        <div class="video-body">
          <div class="video-meta-top">
            ${video.category ? `<span class="category-badge">${highlightText(video.category, query)}</span>` : '<span class="category-badge">Uncategorized</span>'}
            <span class="video-date">${escapeHtml(formatDateShort(video.createdAt))}</span>
          </div>
          <h3 class="video-title" ${preview ? '' : `data-action="open-details" data-id="${escapeHtml(video.id)}"`}>
            ${highlightText(video.title || 'Untitled Video Bookmark', query)}
          </h3>
          ${tags.length ? `
            <div class="video-tags">
              ${tags.map((tag) => `<button type="button" class="tag-pill" ${preview ? 'disabled' : `data-action="filter-tag" data-tag="${escapeHtml(tag)}"`}>#${highlightText(tag, query)}</button>`).join('')}
              ${extraTagsCount > 0 ? `<span class="tag-pill">+${extraTagsCount}</span>` : ''}
            </div>
          ` : ''}
          <div class="video-footer">
            ${preview
              ? `<span class="video-open-link">${icon('external-link')}<span>Open Video</span></span><span class="video-details-btn">Preview</span>`
              : `
                <a class="video-open-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open original video on ${escapeHtml(video.platform)}">
                  ${icon('external-link')}
                  <span>Open</span>
                </a>
                <button type="button" class="video-details-btn" data-action="open-details" data-id="${escapeHtml(video.id)}">
                  <span>Details</span>
                  ${icon('chevron-right')}
                </button>
              `
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderEmptyState({ iconName = 'film', title, message, ctaLabel, ctaAction }) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon(iconName)}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        ${ctaLabel ? `<button type="button" class="btn btn-primary" ${ctaAction}>${icon('plus')}<span>${escapeHtml(ctaLabel)}</span></button>` : ''}
      </div>
    `;
  }

  function renderDetailsView(video, relatedVideos) {
    const safeUrl = /^https?:\/\//i.test(video.url) ? video.url : '#';
    const hasNotes = Boolean(video.description && video.description.trim());
    const favBtnClass = video.favorite ? 'details-fav-btn is-fav' : 'details-fav-btn';
    const ytId = global.VVStorage ? global.VVStorage.extractYouTubeId(video.url) : null;
    const ttId = global.VVStorage ? global.VVStorage.extractTikTokId(video.url) : null;
    const embedSrc = ytId
      ? `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`
      : ttId
      ? `https://www.tiktok.com/embed/v2/${ttId}`
      : '';

    return `
      <article class="details-card">
        <div class="details-hero-media" id="details-hero-media">
          ${buildThumbnailHTML(video, true)}
          ${renderPlatformPill(video.platform)}
          ${embedSrc
            ? `<button type="button" class="details-play-overlay" data-action="play-inline-embed" data-embed-src="${escapeHtml(embedSrc)}" data-embed-title="${escapeHtml(video.title)}" aria-label="Play video preview">
                <span class="details-play-btn">${icon('play')}</span>
              </button>`
            : `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="details-play-overlay" aria-label="Open original video on ${escapeHtml(video.platform)}">
                <span class="details-play-btn">${icon('play')}</span>
              </a>`
          }
        </div>

        <div class="details-body">
          <div class="details-title-row">
            <h1 class="details-title">${escapeHtml(video.title)}</h1>
            <button type="button" class="${favBtnClass}" data-action="toggle-fav" data-id="${escapeHtml(video.id)}" aria-label="${video.favorite ? 'Remove from favorites' : 'Add to favorites'}" title="${video.favorite ? 'Favorited' : 'Add to favorites'}">
              ${icon('heart', video.favorite ? 'icon-filled' : '')}
            </button>
          </div>

          <div class="details-meta-row">
            ${video.category ? `
              <button type="button" class="category-badge" data-action="filter-category" data-category="${escapeHtml(video.category)}">
                ${escapeHtml(video.category)}
              </button>
            ` : '<span class="category-badge">Uncategorized</span>'}
            <span class="details-meta-item">
              ${icon('calendar')}
              <span>Saved ${escapeHtml(formatDateFull(video.createdAt))}</span>
            </span>
            ${video.updatedAt && video.updatedAt !== video.createdAt ? `
              <span class="details-meta-item">
                ${icon('clock')}
                <span>Updated ${escapeHtml(formatDateShort(video.updatedAt))}</span>
              </span>
            ` : ''}
          </div>

          <div class="details-cta-row">
            <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">
              ${icon('external-link')}
              <span>Open Video on ${escapeHtml(video.platform)}</span>
            </a>
            <button type="button" class="btn btn-glass btn-lg" id="btn-copy-url" data-url="${escapeHtml(video.url)}">
              ${icon('copy')}
              <span>Copy URL</span>
            </button>
          </div>

          <div>
            <div class="details-section-label">Original Video URL</div>
            <div class="details-url-box">
              ${icon('link')}
              <span class="details-url-text" title="${escapeHtml(video.url)}">${escapeHtml(video.url)}</span>
              <button type="button" class="icon-btn" data-action="copy-url-mini" data-url="${escapeHtml(video.url)}" aria-label="Copy URL" title="Copy URL">
                ${icon('copy')}
              </button>
            </div>
          </div>

          ${video.tags && video.tags.length ? `
            <div>
              <div class="details-section-label">Tags</div>
              <div class="video-tags">
                ${video.tags.map((tag) => `<button type="button" class="tag-pill" data-action="filter-tag" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('')}
              </div>
            </div>
          ` : ''}

          <div>
            <div class="details-section-label">Description &amp; Notes</div>
            <div class="details-description ${hasNotes ? '' : 'empty-notes'}">${hasNotes ? escapeHtml(video.description) : 'No notes added for this video yet. Tap Edit to save timestamps or takeaways.'}</div>
          </div>
        </div>
      </article>

      ${relatedVideos.length ? `
        <section class="details-related">
          <div class="section-header">
            <div>
              <h2 class="section-title">More Like This</h2>
              <p class="section-subtitle">Other bookmarks from ${escapeHtml(video.category)} or ${escapeHtml(video.platform)}</p>
            </div>
          </div>
          <div class="video-grid">
            ${relatedVideos.map((rv) => renderVideoCard(rv)).join('')}
          </div>
        </section>
      ` : ''}
    `;
  }

  /**
   * Show a sleek toast notification.
   */
  function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const iconName = type === 'success' ? 'check' : type === 'error' ? 'alert-triangle' : 'info';
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span class="toast-icon">${icon(iconName)}</span>
      <span>${escapeHtml(message)}</span>
    `;
    container.appendChild(toast);

    global.setTimeout(() => {
      toast.classList.add('toast-out');
      global.setTimeout(() => toast.remove(), 240);
    }, duration);
  }

  /**
   * Promise-based custom confirmation modal.
   */
  function confirmDialog({
    title = 'Confirm Action',
    message = 'Are you sure?',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = true
  } = {}) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById('confirm-modal');
      const titleEl = document.getElementById('confirm-modal-title');
      const msgEl = document.getElementById('confirm-modal-message');
      const okBtn = document.getElementById('confirm-modal-ok');
      const cancelBtn = document.getElementById('confirm-modal-cancel');
      const iconWrap = document.getElementById('confirm-modal-icon-wrap');

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = confirmText;
      cancelBtn.textContent = cancelText;
      okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';
      iconWrap.className = danger ? 'modal-icon-wrap' : 'modal-icon-wrap modal-icon-violet';

      backdrop.classList.remove('hidden');
      okBtn.focus();

      function cleanup(result) {
        backdrop.classList.add('hidden');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        backdrop.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        resolve(result);
      }

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (e) => {
        if (e.target === backdrop) cleanup(false);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      backdrop.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
    });
  }

  global.VVUI = {
    icon,
    hydrateIcons,
    escapeHtml,
    highlightText,
    platformSlug,
    platformIconName,
    formatDateShort,
    formatDateFull,
    buildPlaceholderHTML,
    buildThumbnailHTML,
    handleImgError,
    renderPlatformCircleIcon,
    renderPlatformPill,
    renderVideoCard,
    renderEmptyState,
    renderDetailsView,
    showToast,
    confirmDialog
  };
})(window);
