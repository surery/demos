import { initDocklands3D } from './docklands-3d.js';

const GALLERY_ITEMS = [
  {
    src: './assets/living_work.jpg',
    caption: 'Гостиная: панорамные окна в пол, ТВ, шторы блэкаут и рабочая зона'
  },
  {
    src: './assets/living_sofa.jpg',
    caption: 'Зона отдыха с кожаным раскладным диваном, дубовой панелью и столиком'
  },
  {
    src: './assets/bedroom_view.jpg',
    caption: 'Изолированная спальня с кроватью, дубовой перегородкой, ТВ и консолью'
  },
  {
    src: './assets/kitchen_bar.jpg',
    caption: 'Белая кухня с индукционной плитой Kuppersberg, LED-подсветкой и техникой'
  },
  {
    src: './assets/living_console.jpg',
    caption: 'Длинная дубовая консоль в гостиной у белой плитки с розетками'
  },
  {
    src: './assets/bath_shower.jpg',
    caption: 'Санузел 1: стеклянная душевая, чёрный тропический душ, раковина и стиральная машина'
  },
  {
    src: './assets/bath_tub2.jpg',
    caption: 'Санузел 2: полноценная ванна, чёрная сантехника и накладная раковина'
  },
  {
    src: './assets/bath_shower_tub.jpg',
    caption: 'Тропический душ, тёмная шторка и белая плитка в ванной комнате'
  }
];

const PHONE_RAW = '+7 (911) 021-21-01';
const WHATSAPP_NUMBER = '79110212101';

// Toast helper
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

// Copy phone
const copyBtn = document.getElementById('btnCopyPhone');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PHONE_RAW);
      showToast('Номер +7 (911) 021-21-01 скопирован');
    } catch {
      showToast('Телефон: ' + PHONE_RAW);
    }
  });
}

// Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');
let currentIdx = 0;

function openLightbox(idx) {
  currentIdx = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
  const item = GALLERY_ITEMS[currentIdx];
  lightboxImg.src = item.src;
  lightboxImg.alt = item.caption;
  lightboxCaption.textContent = item.caption;
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = '';
}

document.querySelectorAll('#galleryGrid .gallery-card').forEach((card) => {
  const idx = Number(card.dataset.index || 0);
  card.addEventListener('click', () => openLightbox(idx));
  card.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      openLightbox(idx);
    }
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightboxPrev?.addEventListener('click', () => openLightbox(currentIdx - 1));
lightboxNext?.addEventListener('click', () => openLightbox(currentIdx + 1));
lightbox?.addEventListener('click', (ev) => {
  if (ev.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (ev) => {
  if (lightbox && !lightbox.hidden) {
    if (ev.key === 'Escape') closeLightbox();
    if (ev.key === 'ArrowLeft') openLightbox(currentIdx - 1);
    if (ev.key === 'ArrowRight') openLightbox(currentIdx + 1);
  }
});

// Inquiry form -> pre-filled WhatsApp
const inquiryForm = document.getElementById('inquiryForm');
const formStatus = document.getElementById('formStatus');
if (inquiryForm) {
  inquiryForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = document.getElementById('guestName')?.value.trim() || '';
    const date = document.getElementById('moveInDate')?.value || '';
    const term = document.getElementById('rentTerm')?.value || '';
    const comment = document.getElementById('guestComment')?.value.trim() || '';

    if (!name) {
      if (formStatus) formStatus.textContent = 'Пожалуйста, укажите ваше имя.';
      document.getElementById('guestName')?.focus();
      return;
    }

    const parts = [
      `Здравствуйте, Эльвира! Меня зовут ${name}.`,
      'Интересует аренда 2-к апартаментов в Докландс 2 (наб. Макарова, 58, 62,3 м², 80 000 ₽/мес).'
    ];
    if (date) parts.push(`Планируемая дата заезда: ${date}.`);
    if (term) parts.push(`Срок аренды: ${term}.`);
    if (comment) parts.push(`Комментарий: ${comment}`);

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(parts.join(' '))}`;
    if (formStatus) formStatus.textContent = 'Открываем WhatsApp с готовым текстом сообщения…';
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

// Initialize 3D apartment model
const stage = document.getElementById('docklands3dStage');
const loader = document.getElementById('viewerLoader');
if (stage) {
  try {
    const labelsBtn = document.getElementById('btnToggleLabels');
    const autoBtn = document.getElementById('btnAutoRotate');
    function syncToggle(button, active) {
      button?.classList.toggle('is-active', active);
      button?.setAttribute('aria-pressed', String(active));
    }
    const controller = initDocklands3D(stage, {
      onAutoRotateChange: active => syncToggle(autoBtn, active),
      onRoomChange(roomKey) {
        document.querySelectorAll('.room-tab').forEach((btn) => {
          btn.classList.toggle('is-active', btn.dataset.view === roomKey);
        });
      }
    });

    if (loader) {
      setTimeout(() => loader.classList.add('is-hidden'), 350);
    }

    document.querySelectorAll('.room-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.view;
        document.querySelectorAll('.room-tab').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        controller?.setView?.(key);
      });
    });

    document.querySelectorAll('.light-switch .ctrl-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.light;
        document.querySelectorAll('.light-switch .ctrl-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        controller?.setLighting?.(mode);
      });
    });

    syncToggle(labelsBtn, controller.labelsVisible);
    labelsBtn?.addEventListener('click', () => {
      syncToggle(labelsBtn, controller.toggleLabels());
    });

    autoBtn?.addEventListener('click', () => {
      syncToggle(autoBtn, controller.toggleAutoRotate());
    });

    const resetBtn = document.getElementById('btnResetView');
    resetBtn?.addEventListener('click', () => {
      controller?.resetView?.();
      document.querySelectorAll('.room-tab').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.view === 'overview');
      });
    });
  } catch (err) {
    console.error('3D init error:', err);
    if (loader) {
      loader.textContent = '3D-модель недоступна в текущем браузере (требуется WebGL).';
    }
  }
}
