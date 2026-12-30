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

  /* ---- Recurring Inquiry Popup Form (8s initial, every 60s after close) ---- */
  function initInquiryPopup(options = {}) {
    const INITIAL_DELAY_MS = Number(options.initialDelayMs) || 8000;
    const REPEAT_INTERVAL_MS = Number(options.repeatIntervalMs) || 60000;
    const MAX_CLOSES_BEFORE_MUTE = 2; // Auto-suppress after closing more than 2 times (on the 3rd close)
    const SESSION_DONE_KEY = 'w3share_inquiry_submitted_v1';
    const DISMISSED_KEY = 'w3share_inquiry_dismissed_v1';
    const CLOSE_COUNT_KEY = 'w3share_inquiry_close_count_v1';

    let timerId = null;
    let isOpen = false;
    let backdrop = null;
    let lastFocused = null;

    const isSubmitted = () => {
      try {
        return sessionStorage.getItem(SESSION_DONE_KEY) === '1';
      } catch {
        return false;
      }
    };

    const isDismissed = () => {
      try {
        return localStorage.getItem(DISMISSED_KEY) === '1';
      } catch {
        return false;
      }
    };

    const isSuppressed = () => isSubmitted() || isDismissed();

    const getCloseCount = () => {
      try {
        const val = parseInt(localStorage.getItem(CLOSE_COUNT_KEY) || '0', 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch {
        return 0;
      }
    };

    const incrementCloseCount = () => {
      const next = getCloseCount() + 1;
      try {
        localStorage.setItem(CLOSE_COUNT_KEY, String(next));
      } catch {
        /* ignore private mode storage errors */
      }
      return next;
    };

    const markSubmitted = () => {
      try {
        sessionStorage.setItem(SESSION_DONE_KEY, '1');
      } catch {
        /* ignore private mode storage errors */
      }
    };

    const markDismissed = () => {
      try {
        localStorage.setItem(DISMISSED_KEY, '1');
      } catch {
        /* ignore private mode storage errors */
      }
      clearTimeout(timerId);
    };

    const shouldDefer = () => {
      if (isSuppressed() || isOpen) return true;
      // Don't stack over another modal or lightbox
      if (document.body.classList.contains('modal-open')) return true;
      // Don't interrupt users already on the Quote or Book Consultation page
      const hash = (window.location.hash || '').toLowerCase();
      if (hash.startsWith('#/quote') || hash.startsWith('#/book')) return true;
      // Don't interrupt someone actively typing inside a form
      const active = document.activeElement;
      if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) && !active.closest('#inquiry-popup-backdrop')) {
        return true;
      }
      return false;
    };

    const schedule = (delayMs) => {
      clearTimeout(timerId);
      if (isSuppressed()) return;
      timerId = setTimeout(() => {
        if (shouldDefer()) {
          schedule(REPEAT_INTERVAL_MS);
          return;
        }
        openPopup();
      }, delayMs);
    };

    const closePopup = (reason = 'dismiss') => {
      if (!backdrop || !isOpen) return;
      isOpen = false;
      backdrop.classList.remove('active');
      document.body.classList.remove('inquiry-popup-open');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        try { lastFocused.focus({ preventScroll: true }); } catch {}
      }

      if (reason === 'submitted') {
        clearTimeout(timerId);
        return;
      }

      if (reason === 'never') {
        markDismissed();
        showToast("Got it — we won't show this again.", 'checkmark-outline');
        return;
      }

      // User closed via X, backdrop, Escape, or "Maybe later"
      const count = incrementCloseCount();
      if (count > MAX_CLOSES_BEFORE_MUTE) {
        markDismissed();
        showToast("Got it — we won't show this again.", 'checkmark-outline');
        return;
      }

      if (!isSuppressed()) {
        schedule(REPEAT_INTERVAL_MS);
      }
    };

    const ensurePopup = () => {
      if (backdrop) return backdrop;
      const cfg = window.PORTFOLIO_DATA?.profile?.web3forms || {
        endpoint: 'https://api.web3forms.com/submit',
        accessKey: 'c08c03d8-8a30-4a67-8826-162c4246c6d7',
        fromName: 'W3share Dev Team Portfolio'
      };

      backdrop = document.createElement('div');
      backdrop.id = 'inquiry-popup-backdrop';
      backdrop.className = 'inquiry-popup-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-labelledby', 'inquiry-popup-title');

      backdrop.innerHTML = `
        <div class="inquiry-popup-dialog">
          <button type="button" class="inquiry-popup-close" aria-label="Close inquiry form" data-inquiry-close>
            <ion-icon name="close-outline" aria-hidden="true"></ion-icon>
          </button>

          <div class="inquiry-popup-head">
            <span class="inquiry-popup-eyebrow">
              <span class="inquiry-popup-dot" aria-hidden="true"></span>
              Quick Inquiry
            </span>
            <h2 id="inquiry-popup-title" class="title inquiry-popup-title">Discuss</h2>
            <p class="inquiry-popup-sub">I reply directly within 24 hours.</p>
          </div>

          <form class="contact-form inquiry-popup-form" data-inquiry-popup-form novalidate>
            <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true">
            <div class="field-group inquiry-need-group">
              <p class="inquiry-need-label" id="inquiry-need-label">What do you need?</p>
              <div class="inquiry-need-options" role="radiogroup" aria-labelledby="inquiry-need-label">
                <label class="inquiry-need-chip">
                  <input type="radio" name="need" value="Website" checked>
                  <span>Website</span>
                </label>
                <label class="inquiry-need-chip">
                  <input type="radio" name="need" value="Mobile App">
                  <span>Mobile App</span>
                </label>
                <label class="inquiry-need-chip">
                  <input type="radio" name="need" value="Other">
                  <span>Other</span>
                </label>
              </div>
              <span class="field-error" data-need-error></span>
            </div>
            <div class="inquiry-popup-row">
              <div class="field-group">
                <input type="text" name="name" placeholder="Name" autocomplete="name" required class="input-field">
                <span class="field-error"></span>
              </div>
              <div class="field-group">
                <input type="email" name="email" placeholder="Email" autocomplete="email" required class="input-field">
                <span class="field-error"></span>
              </div>
            </div>
            <div class="field-group phone-field-group">
              <input type="tel" name="phone" placeholder="Phone (optional, +91...)" inputmode="numeric" maxlength="14" pattern="\\+[0-9]{1,13}" autocomplete="tel" class="input-field">
              <span class="field-hint">Include country code (e.g. +91).</span>
              <span class="field-error"></span>
            </div>
            <div class="field-group">
              <textarea name="message" placeholder="Tell me about your project..." required class="input-field inquiry-popup-textarea"></textarea>
              <span class="field-error"></span>
            </div>
            <div class="inquiry-popup-actions">
              <button type="submit" class="btn btn:hover inquiry-popup-submit">
                <span class="span">Send Inquiry</span>
                <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon>
              </button>
              <button type="button" class="inquiry-popup-later" data-inquiry-close>Maybe later</button>
            </div>
            <div class="inquiry-popup-dismiss-row">
              <button type="button" class="inquiry-popup-never" data-inquiry-never>Don&rsquo;t show this again</button>
            </div>
            <div class="form-status" data-inquiry-status role="status" aria-live="polite"></div>
          </form>
        </div>`;

      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', (e) => {
        if (e.target.closest('[data-inquiry-never]')) {
          closePopup('never');
          return;
        }
        if (e.target === backdrop || e.target.closest('[data-inquiry-close]')) {
          closePopup('dismiss');
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen) closePopup('dismiss');
      });

      const form = backdrop.querySelector('[data-inquiry-popup-form]');
      const statusEl = backdrop.querySelector('[data-inquiry-status]');
      const phoneField = form.elements.phone;
      const setErr = (inp, msg) => {
        const el = inp.closest('.field-group')?.querySelector('.field-error');
        if (el) el.textContent = msg || '';
      };

      if (phoneField) {
        const phoneGroup = phoneField.closest('.phone-field-group');
        phoneField.addEventListener('input', () => {
          const digits = phoneField.value.replace(/\D/g, '').slice(0, 13);
          phoneField.value = digits ? `+${digits}` : '';
          phoneGroup?.classList.toggle('has-value', Boolean(digits));
        });
      }

      const msgField = form.elements.message;
      const needError = form.querySelector('[data-need-error]');
      const getSelectedNeed = () =>
        form.querySelector('input[name="need"]:checked')?.value || '';

      form.querySelectorAll('input[name="need"]').forEach((rb) => {
        rb.addEventListener('change', () => {
          const selected = getSelectedNeed();
          if (needError) needError.textContent = '';
          if (msgField) {
            msgField.placeholder = selected === 'Other'
              ? 'Briefly describe what you need...'
              : 'Briefly tell me what you want to build or solve...';
          }
        });
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (form.elements.botcheck?.checked) return;

        const need = getSelectedNeed();
        const nameInp = form.elements.name;
        const emailInp = form.elements.email;
        const msgInp = form.elements.message;
        const name = nameInp.value.trim();
        const email = emailInp.value.trim();
        const phone = phoneField ? phoneField.value.trim() : '';
        const message = msgInp.value.trim();

        let valid = true;
        if (!need) {
          if (needError) needError.textContent = 'Please select an option.';
          valid = false;
        } else if (needError) {
          needError.textContent = '';
        }

        setErr(nameInp, name.length >= 2 ? '' : 'Please enter your name.');
        if (name.length < 2) valid = false;

        const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        setErr(emailInp, okEmail ? '' : 'Please enter a valid email address.');
        if (!okEmail) valid = false;

        if (phoneField) {
          const okPhone = !phone || /^\+[0-9]{1,13}$/.test(phone);
          setErr(phoneField, okPhone ? '' : 'Enter up to 13 digits with country code.');
          if (!okPhone) valid = false;
        }

        setErr(msgInp, message.length >= 6 ? '' : 'Please share a brief message.');
        if (message.length < 6) valid = false;

        if (!valid) {
          statusEl.textContent = 'Please check the highlighted fields.';
          return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        const origHtml = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="span">Sending...</span>';
        statusEl.textContent = 'Sending your inquiry...';

        try {
          const popupPayload = {
            source: 'popup',
            need,
            name,
            email,
            phone: phone || '',
            pageUrl: window.location.href,
            message
          };
          const adminSave = submitToAdmin(popupPayload);
          const res = await fetch(cfg.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              access_key: cfg.accessKey,
              subject: `Popup Inquiry (${need}) from ${name}`,
              from_name: cfg.fromName || 'W3share Dev Team Portfolio',
              need,
              name,
              email,
              phone: phone || 'Not provided',
              page: window.location.href,
              message
            })
          });
          const json = await res.json().catch(() => ({}));
          await adminSave;
          if (!res.ok || json.success === false) {
            throw new Error(json.message || 'Could not send inquiry.');
          }
          markSubmitted();
          clearTimeout(timerId);
          form.reset();
          form.querySelector('.phone-field-group')?.classList.remove('has-value');
          statusEl.textContent = 'Thank you! Your inquiry has been sent.';
          showToast('Inquiry sent! I will reply within 24 hours.', 'checkmark-circle-outline');
          setTimeout(() => closePopup('submitted'), 1200);
        } catch (err) {
          statusEl.textContent = `Could not send: ${err.message || 'Network error'}. Please try again.`;
          showToast('Failed to send inquiry.', 'alert-circle-outline');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origHtml;
        }
      });

      return backdrop;
    };

    const openPopup = () => {
      ensurePopup();
      if (isOpen) return;
      lastFocused = document.activeElement;
      isOpen = true;
      backdrop.classList.add('active');
      document.body.classList.add('inquiry-popup-open');
      clearTimeout(timerId);
      setTimeout(() => {
        backdrop.querySelector('input[name="name"]')?.focus({ preventScroll: true });
      }, 220);
    };

    window.PortfolioUI_openInquiry = openPopup;
    if (!isSuppressed()) {
      schedule(INITIAL_DELAY_MS);
    }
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

  /* ---- Optional Backend Intake Helper (safe no-op on static hosts) ---- */
  async function submitToAdmin(payload) {
    try {
      const res = await fetch('/api/public/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  window.PortfolioUI = {
    STORAGE_KEYS,
    utils,
    showToast,
    submitToAdmin,
    animateProgressBars,
    initTilt,
    initCursor,
    initCookieBanner,
    initInquiryPopup,
    openInquiryPopup: () => window.PortfolioUI_openInquiry?.(),
    initThemeToggle,
    openModal,
    closeModal,
    openLightbox,
    openMediaPlayer,
    bindGlobalEvents
  };
})();
