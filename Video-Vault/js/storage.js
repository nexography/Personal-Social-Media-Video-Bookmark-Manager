/* ==========================================================================
   VIDEO VAULT — Storage, Platform Detection & Data Layer (js/storage.js)
   Handles LocalStorage persistence, CRUD, categories, validation & backups.
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    VIDEOS: 'video_vault_videos_v1',
    CATEGORIES: 'video_vault_categories_v1',
    IMAGES: 'reely_images_v1',
    SETTINGS: 'video_vault_settings_v1',
    RECENT_SEARCHES: 'video_vault_recent_searches_v1',
    INITIALIZED: 'video_vault_initialized_v1',
    CLEARED_DEFAULTS: 'reely_cleared_defaults_v1',
    CLEARED_DEFAULT_CATS_V2: 'reely_cleared_default_cats_v2'
  };

  const DEFAULT_CATEGORIES = [];

  const DEFAULT_SETTINGS = {
    theme: 'dark',
    defaultView: 'grid',
    sidebarCollapsed: false,
    customBg: ''
  };

  const PLATFORMS = ['YouTube', 'TikTok', 'Instagram', 'Facebook', 'Other'];

  /**
   * Generate a unique, collision-resistant ID.
   */
  function generateId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return 'vv_' + global.crypto.randomUUID();
    }
    return 'vv_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  /**
   * Validate an HTTP/HTTPS URL string.
   */
  function isValidHttpUrl(value) {
    if (!value || typeof value !== 'string') return false;
    try {
      const parsed = new URL(value.trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Validate a thumbnail value (supports HTTP/HTTPS URLs and safe base64 image data URLs).
   */
  function isValidThumbnail(value) {
    if (!value || typeof value !== 'string') return false;
    const trimmed = value.trim();
    if (isValidHttpUrl(trimmed)) return true;
    return /^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed);
  }

  /**
   * Detect social media platform from a URL string.
   * Returns one of: 'YouTube', 'TikTok', 'Instagram', 'Facebook', 'Other'
   */
  function detectPlatform(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    const input = rawUrl.trim();
    if (!input) return null;

    let hostname = '';
    try {
      const normalized = /^https?:\/\//i.test(input) ? input : 'https://' + input;
      hostname = new URL(normalized).hostname.toLowerCase().replace(/^www\.|^m\.|^mobile\./, '');
    } catch {
      const lower = input.toLowerCase();
      if (lower.includes('youtube.') || lower.includes('youtu.be')) return 'YouTube';
      if (lower.includes('tiktok.')) return 'TikTok';
      if (lower.includes('instagram.') || lower.includes('instagr.am')) return 'Instagram';
      if (lower.includes('facebook.') || lower.includes('fb.watch') || lower.includes('fb.com')) return 'Facebook';
      return null;
    }

    if (
      hostname === 'youtube.com' ||
      hostname.endsWith('.youtube.com') ||
      hostname === 'youtu.be' ||
      hostname === 'youtube-nocookie.com'
    ) {
      return 'YouTube';
    }
    if (hostname === 'tiktok.com' || hostname.endsWith('.tiktok.com')) {
      return 'TikTok';
    }
    if (
      hostname === 'instagram.com' ||
      hostname.endsWith('.instagram.com') ||
      hostname === 'instagr.am'
    ) {
      return 'Instagram';
    }
    if (
      hostname === 'facebook.com' ||
      hostname.endsWith('.facebook.com') ||
      hostname === 'fb.watch' ||
      hostname === 'fb.com'
    ) {
      return 'Facebook';
    }
    return 'Other';
  }

  /**
   * Extract a YouTube video ID if the URL is a standard YouTube video link.
   * Used ONLY as an optional user-initiated helper — never assumed for other platforms.
   */
  function extractYouTubeId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const parsed = new URL(rawUrl.trim());
      const host = parsed.hostname.toLowerCase().replace(/^www\.|^m\./, '');
      if (host === 'youtu.be') {
        const id = parsed.pathname.split('/').filter(Boolean)[0];
        return id && /^[\w-]{11}$/.test(id) ? id : null;
      }
      if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
        const vParam = parsed.searchParams.get('v');
        if (vParam && /^[\w-]{11}$/.test(vParam)) return vParam;
        const segments = parsed.pathname.split('/').filter(Boolean);
        if (['shorts', 'embed', 'live', 'v'].includes(segments[0]) && segments[1] && /^[\w-]{11}$/.test(segments[1])) {
          return segments[1];
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Synchronously resolve a direct thumbnail URL when supported natively (YouTube).
   */
  function getAutoThumbnail(rawUrl) {
    const ytId = extractYouTubeId(rawUrl);
    if (ytId) {
      return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
    }
    return '';
  }

  /**
   * Extract a TikTok video ID from standard TikTok URLs if present.
   */
  function extractTikTokId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const parsed = new URL(rawUrl.trim());
      const host = parsed.hostname.toLowerCase().replace(/^www\.|^m\./, '');
      if (!host.endsWith('tiktok.com')) return null;
      const match = parsed.pathname.match(/\/video\/(\d+)/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  /**
   * Fetch with a strict timeout so offline/blocked platforms fail fast gracefully.
   */
  async function fetchJsonWithTimeout(endpoint, timeoutMs = 5500) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(endpoint, {
        signal: controller ? controller.signal : undefined,
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /**
   * Best-effort client-side link preview resolver (thumbnail + optional title).
   * - YouTube: instant img.youtube.com thumbnail + oEmbed title
   * - TikTok: official public oEmbed (thumbnail_url + title)
   * - Instagram / Facebook / Other: noembed -> microlink public metadata fallback
   */
  async function fetchLinkPreview(rawUrl) {
    if (!isValidHttpUrl(rawUrl)) return { thumbnail: '', title: '' };
    const cleanUrl = rawUrl.trim();
    const platform = detectPlatform(cleanUrl);
    const encoded = encodeURIComponent(cleanUrl);

    if (platform === 'YouTube') {
      const directThumb = getAutoThumbnail(cleanUrl);
      const oe = await fetchJsonWithTimeout(`https://www.youtube.com/oembed?url=${encoded}&format=json`, 4500);
      return {
        thumbnail: directThumb || (oe && isValidHttpUrl(oe.thumbnail_url) ? oe.thumbnail_url : ''),
        title: oe && typeof oe.title === 'string' ? oe.title.trim() : ''
      };
    }

    if (platform === 'TikTok') {
      const tt = await fetchJsonWithTimeout(`https://www.tiktok.com/oembed?url=${encoded}`, 5500);
      if (tt && isValidHttpUrl(tt.thumbnail_url)) {
        return {
          thumbnail: tt.thumbnail_url.trim(),
          title: typeof tt.title === 'string' ? tt.title.trim() : ''
        };
      }
    }

    // Try noembed (supports YouTube, Vimeo, TikTok, etc.)
    const ne = await fetchJsonWithTimeout(`https://noembed.com/embed?url=${encoded}`, 5000);
    if (ne && isValidHttpUrl(ne.thumbnail_url)) {
      return {
        thumbnail: ne.thumbnail_url.trim(),
        title: typeof ne.title === 'string' ? ne.title.trim() : ''
      };
    }

    // Final public metadata fallback (best effort for Instagram/Facebook/Web)
    const ml = await fetchJsonWithTimeout(`https://api.microlink.io/?url=${encoded}`, 6500);
    const mlData = ml && ml.status === 'success' && ml.data ? ml.data : null;
    if (mlData) {
      const imgUrl = mlData.image && isValidHttpUrl(mlData.image.url) ? mlData.image.url.trim() : '';
      const pageTitle = typeof mlData.title === 'string' ? mlData.title.trim() : '';
      return {
        thumbnail: imgUrl,
        title: pageTitle
      };
    }

    return { thumbnail: '', title: '' };
  }

  function safeRead(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function sanitizeVideo(item) {
    if (!item || typeof item !== 'object') return null;
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!isValidHttpUrl(url) || !title) return null;

    const detected = detectPlatform(url) || 'Other';
    const platform = PLATFORMS.includes(item.platform) ? item.platform : detected;
    const tags = Array.isArray(item.tags)
      ? Array.from(new Set(item.tags.map((t) => String(t).trim().toLowerCase().replace(/^#+/, '')).filter(Boolean))).slice(0, 10)
      : [];
    const thumbnail = typeof item.thumbnail === 'string' && isValidThumbnail(item.thumbnail.trim())
      ? item.thumbnail.trim()
      : '';
    const nowIso = new Date().toISOString();

    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateId(),
      url,
      title: title.slice(0, 140),
      platform,
      category: typeof item.category === 'string' && item.category.trim() ? item.category.trim().slice(0, 32) : '',
      tags,
      description: typeof item.description === 'string' ? item.description.trim().slice(0, 1000) : '',
      thumbnail,
      favorite: Boolean(item.favorite),
      createdAt: item.createdAt && !Number.isNaN(Date.parse(item.createdAt)) ? item.createdAt : nowIso,
      updatedAt: item.updatedAt && !Number.isNaN(Date.parse(item.updatedAt)) ? item.updatedAt : nowIso
    };
  }

  const VVStorage = {
    PLATFORMS,
    DEFAULT_CATEGORIES,
    generateId,
    isValidHttpUrl,
    isValidThumbnail,
    detectPlatform,
    extractYouTubeId,
    extractTikTokId,
    getAutoThumbnail,
    fetchLinkPreview,

    /**
     * Initialize storage cleanly with empty videos & recent searches.
     * Also performs a one-time cleanup of old built-in sample_* records
     * while preserving any bookmarks the user added manually.
     */
    init() {
      const initialized = safeRead(STORAGE_KEYS.INITIALIZED, false);
      if (!initialized) {
        safeWrite(STORAGE_KEYS.CATEGORIES, []);
        safeWrite(STORAGE_KEYS.VIDEOS, []);
        safeWrite(STORAGE_KEYS.SETTINGS, { ...DEFAULT_SETTINGS });
        safeWrite(STORAGE_KEYS.RECENT_SEARCHES, []);
        safeWrite(STORAGE_KEYS.INITIALIZED, true);
        safeWrite(STORAGE_KEYS.CLEARED_DEFAULTS, true);
        safeWrite(STORAGE_KEYS.CLEARED_DEFAULT_CATS_V2, true);
      } else {
        if (!Array.isArray(safeRead(STORAGE_KEYS.CATEGORIES, null))) {
          safeWrite(STORAGE_KEYS.CATEGORIES, []);
        }
        if (!Array.isArray(safeRead(STORAGE_KEYS.VIDEOS, null))) {
          safeWrite(STORAGE_KEYS.VIDEOS, []);
        }
        if (!safeRead(STORAGE_KEYS.SETTINGS, null)) {
          safeWrite(STORAGE_KEYS.SETTINGS, { ...DEFAULT_SETTINGS });
        }

        if (!safeRead(STORAGE_KEYS.CLEARED_DEFAULTS, false)) {
          const existingVideos = safeRead(STORAGE_KEYS.VIDEOS, []);
          if (Array.isArray(existingVideos)) {
            const userVideos = existingVideos.filter(
              (v) => !(v && typeof v.id === 'string' && v.id.startsWith('sample_vv_'))
            );
            safeWrite(STORAGE_KEYS.VIDEOS, userVideos);
          }
          const existingSearches = safeRead(STORAGE_KEYS.RECENT_SEARCHES, []);
          if (Array.isArray(existingSearches)) {
            const defaultSampleSearches = new Set(['css', 'design', 'morning']);
            const cleanedSearches = existingSearches.filter(
              (q) => !defaultSampleSearches.has(String(q || '').toLowerCase())
            );
            safeWrite(STORAGE_KEYS.RECENT_SEARCHES, cleanedSearches);
          }
          safeWrite(STORAGE_KEYS.CLEARED_DEFAULTS, true);
        }

        // Force-clear all pre-populated/default categories once so vault starts empty
        if (!safeRead(STORAGE_KEYS.CLEARED_DEFAULT_CATS_V2, false)) {
          const existingVideos = safeRead(STORAGE_KEYS.VIDEOS, []);
          if (Array.isArray(existingVideos)) {
            const userVideos = existingVideos.filter(
              (v) => !(v && typeof v.id === 'string' && v.id.startsWith('sample_vv_'))
            );
            safeWrite(STORAGE_KEYS.VIDEOS, userVideos);
          }
          safeWrite(STORAGE_KEYS.CATEGORIES, []);
          safeWrite(STORAGE_KEYS.CLEARED_DEFAULT_CATS_V2, true);
        }
      }
    },

    getVideos() {
      const list = safeRead(STORAGE_KEYS.VIDEOS, []);
      return Array.isArray(list) ? list : [];
    },

    saveVideos(videos) {
      return safeWrite(STORAGE_KEYS.VIDEOS, videos);
    },

    getVideoById(id) {
      return this.getVideos().find((v) => v.id === id) || null;
    },

    addVideo(data) {
      const videos = this.getVideos();
      const nowIso = new Date().toISOString();
      const record = sanitizeVideo({
        ...data,
        id: generateId(),
        platform: detectPlatform(data.url) || 'Other',
        createdAt: nowIso,
        updatedAt: nowIso
      });
      if (!record) return null;

      videos.unshift(record);
      this.saveVideos(videos);
      this.ensureCategory(record.category);
      return record;
    },

    updateVideo(id, updates) {
      const videos = this.getVideos();
      const index = videos.findIndex((v) => v.id === id);
      if (index === -1) return null;

      const merged = sanitizeVideo({
        ...videos[index],
        ...updates,
        id,
        platform: detectPlatform(updates.url || videos[index].url) || 'Other',
        createdAt: videos[index].createdAt,
        updatedAt: new Date().toISOString()
      });
      if (!merged) return null;

      videos[index] = merged;
      this.saveVideos(videos);
      this.ensureCategory(merged.category);
      return merged;
    },

    deleteVideo(id) {
      const videos = this.getVideos();
      const next = videos.filter((v) => v.id !== id);
      if (next.length === videos.length) return false;
      this.saveVideos(next);
      return true;
    },

    toggleFavorite(id) {
      const videos = this.getVideos();
      const index = videos.findIndex((v) => v.id === id);
      if (index === -1) return null;
      videos[index] = {
        ...videos[index],
        favorite: !videos[index].favorite,
        updatedAt: new Date().toISOString()
      };
      this.saveVideos(videos);
      return videos[index];
    },

    updateThumbnailSilent(id, thumbnailUrl) {
      if (!isValidHttpUrl(thumbnailUrl)) return false;
      const videos = this.getVideos();
      const index = videos.findIndex((v) => v.id === id);
      if (index === -1 || videos[index].thumbnail) return false;
      videos[index] = {
        ...videos[index],
        thumbnail: thumbnailUrl.trim()
      };
      return this.saveVideos(videos);
    },

    clearLibrary() {
      this.saveVideos([]);
      return true;
    },

    // Categories
    getCategories() {
      const cats = safeRead(STORAGE_KEYS.CATEGORIES, []);
      return Array.isArray(cats) ? cats : [];
    },

    saveCategories(categories) {
      return safeWrite(STORAGE_KEYS.CATEGORIES, categories);
    },

    ensureCategory(name) {
      const clean = String(name || '').trim().slice(0, 32);
      if (!clean) return false;
      const cats = this.getCategories();
      if (cats.some((c) => c.toLowerCase() === clean.toLowerCase())) return false;
      cats.push(clean);
      this.saveCategories(cats);
      return true;
    },

    addCategory(name) {
      const clean = String(name || '').trim().slice(0, 32);
      if (!clean) return { ok: false, error: 'Category name is required.' };
      const cats = this.getCategories();
      if (cats.some((c) => c.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: 'This category already exists.' };
      }
      cats.push(clean);
      this.saveCategories(cats);
      return { ok: true, name: clean };
    },

    renameCategory(oldName, newName) {
      const clean = String(newName || '').trim().slice(0, 32);
      if (!clean) return { ok: false, error: 'Category name cannot be empty.' };
      const cats = this.getCategories();
      const idx = cats.findIndex((c) => c === oldName);
      if (idx === -1) return { ok: false, error: 'Category not found.' };
      if (cats.some((c, i) => i !== idx && c.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: 'Another category already uses this name.' };
      }
      cats[idx] = clean;
      this.saveCategories(cats);

      const videos = this.getVideos().map((v) =>
        v.category === oldName ? { ...v, category: clean } : v
      );
      this.saveVideos(videos);
      return { ok: true, name: clean };
    },

    deleteCategory(name) {
      const cats = this.getCategories();
      const nextCats = cats.filter((c) => c !== name);
      if (nextCats.length === cats.length) return { ok: false, error: 'Category not found.' };
      this.saveCategories(nextCats);

      const fallback = nextCats[0] || '';
      const videos = this.getVideos().map((v) =>
        v.category === name ? { ...v, category: fallback } : v
      );
      this.saveVideos(videos);
      return { ok: true, fallback };
    },

    // Settings
    getSettings() {
      const saved = safeRead(STORAGE_KEYS.SETTINGS, {});
      return { ...DEFAULT_SETTINGS, ...(saved && typeof saved === 'object' ? saved : {}) };
    },

    updateSettings(partial) {
      const next = { ...this.getSettings(), ...partial };
      safeWrite(STORAGE_KEYS.SETTINGS, next);
      return next;
    },

    // Recent searches
    getRecentSearches() {
      const list = safeRead(STORAGE_KEYS.RECENT_SEARCHES, []);
      return Array.isArray(list) ? list : [];
    },

    // Saved Image Vault
    getImages() {
      const list = safeRead(STORAGE_KEYS.IMAGES, []);
      return Array.isArray(list) ? list : [];
    },

    saveImages(images) {
      return safeWrite(STORAGE_KEYS.IMAGES, images);
    },

    addImage({ dataUrl, name, sizeKb }) {
      if (!isValidThumbnail(dataUrl)) {
        return { ok: false, error: 'Invalid image format.' };
      }
      const images = this.getImages();
      const record = {
        id: 'img_' + generateId().replace(/^vv_/, ''),
        dataUrl,
        name: String(name || 'Saved Image').trim().slice(0, 80) || 'Saved Image',
        sizeKb: Number(sizeKb) || 0,
        createdAt: new Date().toISOString()
      };
      images.unshift(record);
      if (!this.saveImages(images)) {
        return { ok: false, error: 'Browser storage is full. Delete some old images first.' };
      }
      return { ok: true, image: record };
    },

    deleteImage(id) {
      const images = this.getImages();
      const next = images.filter((img) => img.id !== id);
      if (next.length === images.length) return false;
      this.saveImages(next);
      return true;
    },

    pushRecentSearch(query) {
      const clean = String(query || '').trim();
      if (clean.length < 2) return;
      const current = this.getRecentSearches().filter(
        (item) => item.toLowerCase() !== clean.toLowerCase()
      );
      current.unshift(clean);
      safeWrite(STORAGE_KEYS.RECENT_SEARCHES, current.slice(0, 6));
    },

    // JSON Export & Import
    exportData() {
      return {
        app: 'reely',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        categories: this.getCategories(),
        settings: {
          theme: this.getSettings().theme,
          defaultView: this.getSettings().defaultView
        },
        videos: this.getVideos()
      };
    },

    parseImportPayload(rawJson) {
      let parsed;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        return { ok: false, error: 'Invalid JSON file format.' };
      }

      const rawVideos = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.videos)
        ? parsed.videos
        : null;

      if (!rawVideos) {
        return { ok: false, error: 'Backup file does not contain a valid videos list.' };
      }

      const cleanVideos = rawVideos.map(sanitizeVideo).filter(Boolean);
      const rawCats = parsed && Array.isArray(parsed.categories)
        ? parsed.categories.map((c) => String(c || '').trim().slice(0, 32)).filter(Boolean)
        : [];

      return {
        ok: true,
        videos: cleanVideos,
        categories: Array.from(new Set(rawCats)),
        skipped: rawVideos.length - cleanVideos.length
      };
    },

    applyImport(payload, mode) {
      if (mode === 'replace') {
        const nextCats = Array.from(
          new Set([
            ...payload.categories.filter(Boolean),
            ...payload.videos.map((v) => v.category).filter(Boolean)
          ])
        );
        this.saveCategories(nextCats);
        this.saveVideos(payload.videos);
        return { added: payload.videos.length, updated: 0 };
      }

      // Merge mode (dedupe by id or URL)
      const existing = this.getVideos();
      const byId = new Map(existing.map((v) => [v.id, v]));
      const byUrl = new Map(existing.map((v) => [v.url.toLowerCase(), v]));
      let added = 0;

      payload.videos.forEach((item) => {
        const urlKey = item.url.toLowerCase();
        if (byId.has(item.id) || byUrl.has(urlKey)) {
          return;
        }
        existing.unshift(item);
        byId.set(item.id, item);
        byUrl.set(urlKey, item);
        added++;
      });

      this.saveVideos(existing);
      const mergedCats = new Set(this.getCategories());
      payload.categories.filter(Boolean).forEach((c) => mergedCats.add(c));
      payload.videos.forEach((v) => {
        if (v.category) mergedCats.add(v.category);
      });
      this.saveCategories(Array.from(mergedCats));
      return { added, skippedDupes: payload.videos.length - added };
    },

    // Storage estimate (bytes & KB)
    getStorageStats() {
      let totalChars = 0;
      Object.values(STORAGE_KEYS).forEach((key) => {
        const val = global.localStorage.getItem(key);
        if (val) totalChars += val.length + key.length;
      });
      const bytes = totalChars * 2; // UTF-16 estimate
      const kb = (bytes / 1024).toFixed(1);
      const pct = Math.min(100, Math.max(2, (bytes / (5 * 1024 * 1024)) * 100));
      return {
        bytes,
        kb,
        pct,
        videoCount: this.getVideos().length,
        categoryCount: this.getCategories().length
      };
    }
  };

  global.VVStorage = VVStorage;
})(window);
