const OVERLAY_ID = 'celebration-overlay';

export function ensureCelebrationOverlay() {
  if (document.getElementById(OVERLAY_ID)) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  overlay.className = 'celebration-overlay hidden';
  overlay.innerHTML = `
    <div class="celebration-popup">
      <img class="celebration-banner" src="./assets/celebration_1.png" alt="Selamat" />
      <p class="celebration-text">Kamu Mendapatkan</p>
      <img class="celebration-item" src="" alt="Hadiah" />
      <button class="celebration-close" type="button">Lanjut</button>
    </div>
  `;

  document.body.appendChild(overlay);
}

export function showCelebration(prizeKey, onClose) {
  const overlay = document.getElementById(OVERLAY_ID);
  const itemImg = overlay.querySelector('.celebration-item');
  const closeBtn = overlay.querySelector('.celebration-close');

  itemImg.src = `./assets/${prizeKey}.png`;
  overlay.classList.remove('hidden');

  const handleClose = () => {
    overlay.classList.add('hidden');
    closeBtn.removeEventListener('click', handleClose);
    overlay.removeEventListener('click', handleOverlayClick);
    onClose?.();
  };

  const handleOverlayClick = (event) => {
    if (event.target === overlay) {
      handleClose();
    }
  };

  closeBtn.addEventListener('click', handleClose);
  overlay.addEventListener('click', handleOverlayClick);
}
