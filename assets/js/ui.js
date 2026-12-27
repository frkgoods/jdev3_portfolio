'use strict';

/**
 * Shared lightweight UI primitives:
 * escape/storage utils, toast notifications, modal manager,
 * lightbox viewer, video/transcript + Web Audio player,
 * 3D tilt, delegated custom cursor, FAQ accordion, copy/download handlers.
 */

(function () {
  const STORAGE_KEYS = {
    inquiries: 'w3share_inquiries_v1',
    reviews: 'w3share_reviews_v1',
    cookieConsent: 'w3share_cookie_consent_v1',
    theme: 'nitesh_theme_v1'
  };

  const utils = {
    escapeHtml(str = '') {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },
    formatTime(sec = 0) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    },
    getStored(key, fallback = []) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    setStored(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch {
        /* ignore storage quota / private mode */
      }
    }
  };

  /* ---- Toast Notifications ---- */
  let toastContainer = null;

  function showToast(message, icon = 'checkmark-circle-outline') {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-container';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<ion-icon name="${icon}" aria-hidden="true"></ion-icon><span>${utils.escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 260);
    }, 3000);
  }

  /* ---- Progress Bars ---- */
  function animateProgressBars(scope = document) {
    scope.querySelectorAll('.progress-fill[data-width]').forEach((bar) => {
      bar.style.width = '0%';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          bar.style.width = bar.dataset.width;
        });
      });
    });
  }

  /* ---- 3D Tilt ---- */
  function initTilt(scope = document) {
    if (window.matchMedia('(hover: none)').matches) return;
    scope.querySelectorAll('[data-tilt]').forEach((el) => {
      if (el.dataset.tiltReady) return;
      el.dataset.tiltReady = '1';

      el.addEventListener('mousemove', function (e) {
        const rect = this.getBoundingClientRect();
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const tiltY = ((e.clientX - rect.left - cx) / cx) * 10;
        const tiltX = ((e.clientY - rect.top - cy) / cy) * 10;
        this.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${-tiltY}deg)`;
      });

      el.addEventListener('mouseout', function () {
        this.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
      });
    });
  }

  /* ---- Delegated Custom Cursor ---- */
  function initCursor() {
    const cursors = document.querySelectorAll('[data-cursor]');
    if (cursors.length < 2 || window.matchMedia('(hover: none)').matches) return;

    window.addEventListener('mousemove', (e) => {
      const x = e.clientX;
      const y = e.clientY;
      cursors[0].style.left = `${x}px`;
      cursors[0].style.top = `${y}px`;
      setTimeout(() => {
        cursors[1].style.left = `${x}px`;
        cursors[1].style.top = `${y}px`;
      }, 75);
    }, { passive: true });

    const hoverSelector = 'a, button, label.choice-card, [role="button"], .award-card, .exhibition-card';

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverSelector)) cursors.forEach((c) => c.classList.add('hovered'));
    });

    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverSelector)) cursors.forEach((c) => c.classList.remove('hovered'));
    });
  }

  /* ---- Modal Manager ---- */
  let activeModal = null;
  let activeCleanup = null;

  function ensureModalRoot() {
    let root = document.getElementById('portfolio-modal-backdrop');
    if (!root) {
      root = document.createElement('div');
      root.id = 'portfolio-modal-backdrop';
      root.className = 'modal-backdrop';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.innerHTML = `
        <div class="modal-dialog">
          <div class="modal-header">
            <div>
              <p class="modal-eyebrow" data-modal-eyebrow></p>
              <h3 class="title modal-title" data-modal-title></h3>
            </div>
            <button type="button" class="modal-close" aria-label="Close modal" data-modal-close>
              <ion-icon name="close-outline" aria-hidden="true"></ion-icon>
            </button>
          </div>
          <div class="modal-body" data-modal-body></div>
        </div>`;
      document.body.appendChild(root);

      root.addEventListener('click', (e) => {
        if (e.target === root || e.target.closest('[data-modal-close]')) closeModal();
      });
    }
    return root;
  }

  function openModal({ eyebrow = '', title = '', bodyHtml = '', onCleanup = null, onMount = null }) {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    const root = ensureModalRoot();
    const ey = root.querySelector('[data-modal-eyebrow]');
    ey.textContent = eyebrow;
    ey.style.display = eyebrow ? 'block' : 'none';
    root.querySelector('[data-modal-title]').textContent = title;
    const body = root.querySelector('[data-modal-body]');
    body.innerHTML = bodyHtml;

    activeModal = root;
    activeCleanup = onCleanup;
    document.body.classList.add('modal-open');
    root.classList.add('active');

    if (typeof onMount === 'function') onMount(body, root);
  }

  function closeModal() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    if (activeModal) {
      activeModal.classList.remove('active');
      activeModal = null;
    }
    document.body.classList.remove('modal-open');
  }

  /* ---- Lightbox ---- */
  function openLightbox(items, startIndex = 0) {
    let idx = startIndex;
    const render = () => {
      const item = items[idx];
      const hasNav = items.length > 1;
      openModal({
        eyebrow: item.eyebrow || `${idx + 1} / ${items.length}`,
        title: item.title || 'Preview',
        bodyHtml: `
          <div class="lightbox-stage">
            <img src="${utils.escapeHtml(item.image)}" alt="${utils.escapeHtml(item.title || 'Gallery image')}">
            ${hasNav ? `
              <button type="button" class="lightbox-nav prev" aria-label="Previous image" data-lb-prev>
                <ion-icon name="chevron-back-outline" aria-hidden="true"></ion-icon>
              </button>
              <button type="button" class="lightbox-nav next" aria-label="Next image" data-lb-next>
                <ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon>
              </button>
            ` : ''}
          </div>
          <div class="lightbox-meta">
            <p>${utils.escapeHtml(item.description || '')}</p>
            ${item.meta ? `<span class="badge">${utils.escapeHtml(item.meta)}</span>` : ''}
          </div>`,
        onMount(body) {
          body.querySelector('[data-lb-prev]')?.addEventListener('click', () => { idx = (idx - 1 + items.length) % items.length; render(); });
          body.querySelector('[data-lb-next]')?.addEventListener('click', () => { idx = (idx + 1) % items.length; render(); });
        }
      });
    };

    render();

    const onKey = (e) => {
      if (!activeModal) {
        document.removeEventListener('keydown', onKey);
        return;
      }
      if (items.length <= 1) return;
      if (e.key === 'ArrowRight') { idx = (idx + 1) % items.length; render(); }
      if (e.key === 'ArrowLeft') { idx = (idx - 1 + items.length) % items.length; render(); }
    };
    document.addEventListener('keydown', onKey);
  }

  /* ---- Interactive Video / Transcript + Web Audio Player ---- */
  function openMediaPlayer(item, mode = 'video') {
    const totalSec = item.durationSec || 180;
    let currentSec = 0;
    let isPlaying = false;
    let isMuted = false;
    let timerId = null;
    let audioCtx = null;
    let gainNode = null;
    let chordInterval = null;

    const startSynth = () => {
      if (mode !== 'audio' || isMuted) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!audioCtx) {
          audioCtx = new AudioContext();
          gainNode = audioCtx.createGain();
          gainNode.gain.value = 0.08;
          gainNode.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const chords = [
          [220, 261.63, 329.63],
          [174.61, 220, 261.63],
          [196, 246.94, 293.66],
          [164.81, 196, 246.94]
        ];
        let cIdx = 0;

        const playChord = () => {
          if (!audioCtx || !gainNode || isMuted || !isPlaying) return;
          const now = audioCtx.currentTime;
          chords[cIdx % chords.length].forEach((freq) => {
            const osc = audioCtx.createOscillator();
            const nGain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            nGain.gain.setValueAtTime(0.001, now);
            nGain.gain.exponentialRampToValueAtTime(0.35, now + 0.4);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
            osc.connect(nGain);
            nGain.connect(gainNode);
            osc.start(now);
            osc.stop(now + 2.4);
          });
          cIdx += 1;
        };

        playChord();
        clearInterval(chordInterval);
        chordInterval = setInterval(playChord, 2200);
      } catch {
        /* ignore Web Audio errors */
      }
    };

    const stopSynth = () => {
      clearInterval(chordInterval);
      chordInterval = null;
    };

    const parseTs = (ts = '00:00') => {
      const [m, s] = ts.split(':').map(Number);
      return (m || 0) * 60 + (s || 0);
    };

    const transcriptHtml = Array.isArray(item.transcript) && item.transcript.length
      ? `<div class="transcript-list">${item.transcript.map((t, i) => `
          <div class="transcript-item" data-seek-sec="${parseTs(t.time)}" data-t-idx="${i}">
            <span class="badge">${utils.escapeHtml(t.time)}</span>
            <div><strong>${utils.escapeHtml(t.speaker)}:</strong> ${utils.escapeHtml(t.text)}</div>
          </div>`).join('')}</div>`
      : '';

    openModal({
      eyebrow: mode === 'audio' ? `${item.venue || 'Audio'} · Live Web Audio Synth` : (item.show || item.venue || 'Video Preview'),
      title: item.title,
      bodyHtml: `
        <div class="media-player-screen" data-player-screen>
          <img src="${utils.escapeHtml(item.image)}" alt="${utils.escapeHtml(item.title)}">
          <div class="media-player-overlay">
            <div class="eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
            <p class="media-caption-box" data-player-caption>${utils.escapeHtml(item.summary || item.description || '')}</p>
          </div>
        </div>
        <div class="media-controls">
          <button type="button" class="icon-circle-btn" aria-label="Play or pause" data-player-toggle><ion-icon name="play-outline" aria-hidden="true"></ion-icon></button>
          <input type="range" class="media-seek" min="0" max="${totalSec}" value="0" aria-label="Playback position" data-player-seek>
          <span class="media-time" data-player-time>00:00 / ${utils.formatTime(totalSec)}</span>
          <button type="button" class="icon-circle-btn" aria-label="Toggle mute" data-player-mute><ion-icon name="volume-high-outline" aria-hidden="true"></ion-icon></button>
        </div>
        <p style="margin-top:16px;font-size:1.45rem;">${utils.escapeHtml(item.summary || item.description || '')}</p>
        ${transcriptHtml}`,
      onCleanup() {
        clearInterval(timerId);
        stopSynth();
        if (audioCtx) {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      },
      onMount(body) {
        const screen = body.querySelector('[data-player-screen]');
        const toggleBtn = body.querySelector('[data-player-toggle]');
        const muteBtn = body.querySelector('[data-player-mute]');
        const seekInput = body.querySelector('[data-player-seek]');
        const timeLabel = body.querySelector('[data-player-time]');
        const captionBox = body.querySelector('[data-player-caption]');
        const rows = body.querySelectorAll('[data-seek-sec]');

        const sync = () => {
          seekInput.value = String(currentSec);
          timeLabel.textContent = `${utils.formatTime(currentSec)} / ${utils.formatTime(totalSec)}`;
          toggleBtn.innerHTML = `<ion-icon name="${isPlaying ? 'pause-outline' : 'play-outline'}" aria-hidden="true"></ion-icon>`;
          muteBtn.innerHTML = `<ion-icon name="${isMuted ? 'volume-mute-outline' : 'volume-high-outline'}" aria-hidden="true"></ion-icon>`;
          screen.classList.toggle('is-playing', isPlaying);

          if (Array.isArray(item.transcript) && item.transcript.length) {
            let activeIdx = 0;
            rows.forEach((row, i) => { if (Number(row.dataset.seekSec) <= currentSec) activeIdx = i; });
            rows.forEach((row, i) => row.classList.toggle('active', i === activeIdx));
            const line = item.transcript[activeIdx];
            if (line) captionBox.textContent = `${line.speaker}: "${line.text}"`;
          }
        };

        const setPlaying = (next) => {
          isPlaying = next;
          clearInterval(timerId);
          if (isPlaying) {
            if (currentSec >= totalSec) currentSec = 0;
            startSynth();
            timerId = setInterval(() => {
              currentSec += 1;
              if (currentSec >= totalSec) {
                currentSec = totalSec;
                setPlaying(false);
              }
              sync();
            }, 1000);
          } else {
            stopSynth();
          }
          sync();
        };

        toggleBtn.addEventListener('click', () => setPlaying(!isPlaying));
        muteBtn.addEventListener('click', () => {
          isMuted = !isMuted;
          if (gainNode) gainNode.gain.value = isMuted ? 0 : 0.08;
          if (isMuted) stopSynth();
          else if (isPlaying) startSynth();
          sync();
        });
        seekInput.addEventListener('input', () => { currentSec = Number(seekInput.value); sync(); });
        rows.forEach((row) => row.addEventListener('click', () => {
          currentSec = Number(row.dataset.seekSec);
          if (!isPlaying) setPlaying(true);
          else sync();
        }));

        setPlaying(true);
      }
    });
  }

  /* ---- Global delegated interactions ---- */
  function bindGlobalEvents() {
    document.addEventListener('click', (e) => {
      const copyEl = e.target.closest('[data-copy]');
      if (copyEl) {
        const val = copyEl.dataset.copy;
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(val).then(
            () => showToast(`Copied: ${val}`, 'copy-outline'),
            () => showToast(val, 'information-circle-outline')
          );
        } else {
          showToast(val, 'information-circle-outline');
        }
      }

      if (e.target.closest('[data-download-cv]')) {
        showToast('Downloading Nitesh-Yadav-CV.pdf', 'cloud-download-outline');
      }

      const faqTrigger = e.target.closest('[data-faq-trigger]');
      if (faqTrigger) {
        const item = faqTrigger.closest('.faq-item');
        const isOpen = item.classList.contains('open');
        item.closest('.faq-list')?.querySelectorAll('.faq-item.open').forEach((el) => el.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  /* ---- Cookie / Storage Consent Banner ---- */
  function initCookieBanner(force = false) {
    try {
      if (!force && localStorage.getItem(STORAGE_KEYS.cookieConsent)) return;
    } catch {
      /* ignore storage errors */
    }
    if (document.getElementById('cookie-banner')) return;

    const banner = document.createElement('aside');
    banner.id = 'cookie-banner';
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie and storage preferences');
    banner.innerHTML = `
      <div class="cookie-banner-inner">
        <div class="cookie-copy">
          <div class="cookie-title-row">
            <ion-icon name="shield-checkmark-outline" aria-hidden="true"></ion-icon>
            <h3 class="title h6">Cookies &amp; Privacy</h3>
          </div>
          <p>This site uses essential browser storage and third-party embeds (like Google Maps) to give you the best experience—no ad trackers. Read our <a href="#/cookies" class="legal-link">Cookie Policy</a> and <a href="#/privacy" class="legal-link">Privacy Policy</a>.</p>
        </div>
        <div class="cookie-actions">
          <button type="button" class="btn-outline btn-sm" data-cookie-choice="essential">Essential Only</button>
          <button type="button" class="btn-primary-solid btn-sm" data-cookie-choice="all">Accept All</button>
        </div>
      </div>`;

    document.body.appendChild(banner);
    requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('active')));

    banner.querySelectorAll('[data-cookie-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = btn.dataset.cookieChoice;
        try { localStorage.setItem(STORAGE_KEYS.cookieConsent, choice); } catch {}
        banner.classList.remove('active');
        setTimeout(() => banner.remove(), 300);
        showToast(choice === 'all' ? 'Preferences saved: All cookies accepted.' : 'Preferences saved: Essential only.');
      });
    });
  }

  /* ---- Light / Dark Theme Toggle ---- */
  function initThemeToggle() {
    const btns = document.querySelectorAll('[data-theme-toggle]');
    if (!btns.length) return;

    const syncButtons = (theme) => {
      const isLight = theme === 'light';
      btns.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(isLight));
        btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
        btn.title = isLight ? 'Switch to dark mode' : 'Switch to light mode';
      });
    };

    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    syncButtons(current);

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        if (next === 'light') {
          document.documentElement.setAttribute('data-theme', 'light');
        } else {
          document.documentElement.removeAttribute('data-theme');
        }
        try { localStorage.setItem(STORAGE_KEYS.theme, next); } catch {}
        syncButtons(next);
        showToast(next === 'light' ? 'Light mode enabled' : 'Dark mode enabled', next === 'light' ? 'sunny-outline' : 'moon-outline');
      });
    });
  }

  window.PortfolioUI = {
    STORAGE_KEYS,
    utils,
    showToast,
    animateProgressBars,
    initTilt,
    initCursor,
    initCookieBanner,
    initThemeToggle,
    openModal,
    closeModal,
    openLightbox,
    openMediaPlayer,
    bindGlobalEvents
  };
})();
