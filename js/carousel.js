const track = document.getElementById('carouselTrack');
const viewport = document.getElementById('carouselViewport');
const dotsContainer = document.getElementById('carouselDots');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const startBtn = document.getElementById('startBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const modalTitle = document.getElementById('modalTitle');
const previewVideo = document.getElementById('previewVideo');

const cards = document.querySelectorAll('.game-card');
const gameNames = ['Sharp Shooter', 'Red Light Green Light', 'Find The Color', 'Escape The Lava'];

const gameVideos = [
  'https://samplelib.com/lib/preview/mp4/sample-5s.mp4',
  'https://samplelib.com/lib/preview/mp4/sample-10s.mp4',
  'https://samplelib.com/lib/preview/mp4/sample-15s.mp4',
  'https://samplelib.com/lib/preview/mp4/sample-20s.mp4'
];
const CARD_WIDTH = 420;
const CARD_GAP = 24;

let currentIndex = 0;
let isDragging = false;
let dragStartX = 0;
let dragDelta = 0;

// Build dots
cards.forEach((_, i) => {
  const dot = document.createElement('div');
  dot.className = 'dot';
  dot.addEventListener('click', () => goTo(i));
  dotsContainer.appendChild(dot);
});

function goTo(index) {
  currentIndex = index;
  updateCarousel();
}

function updateCarousel() {
  const viewportWidth = viewport.offsetWidth;
  // Center the active card inside viewport
  const offset = (viewportWidth / 2) - (currentIndex * (CARD_WIDTH + CARD_GAP)) - (CARD_WIDTH / 2);
  track.style.transform = `translateX(${offset}px)`;

  cards.forEach((card, i) => {
    card.classList.remove('active', 'side-1', 'side-2');
    const dist = Math.abs(i - currentIndex);
    if (dist === 0) card.classList.add('active');
    else if (dist === 1) card.classList.add('side-1');
    else card.classList.add('side-2');
  });

  // Update dots
  document.querySelectorAll('.dot').forEach((dot, i) => {
    dot.classList.toggle('active', i === currentIndex);
  });

  // Update modal title
  modalTitle.textContent = gameNames[currentIndex].toUpperCase();
}

// Arrow buttons
prevBtn.addEventListener('click', () => {
  currentIndex = (currentIndex - 1 + cards.length) % cards.length;
  updateCarousel();
});

nextBtn.addEventListener('click', () => {
  currentIndex = (currentIndex + 1) % cards.length;
  updateCarousel();
});

// Click active card to open modal
cards.forEach((card, i) => {
  card.addEventListener('click', () => {
    if (i === currentIndex) {
      openModal();
    } else {
      goTo(i);
    }
  });
});

// START GAME button
startBtn.addEventListener('click', openModal);

// Modal open/close
function openModal() {
  modalTitle.textContent = gameNames[currentIndex].toUpperCase();
  previewVideo.src = gameVideos[currentIndex];
  previewVideo.load();
  modalOverlay.classList.add('open');
  previewVideo.muted = true;  // ← muted allows autoplay in all browsers
  previewVideo.play().catch(() => {
    console.log('Autoplay blocked, user must click play');
  });
}

function closeModal() {
  modalOverlay.classList.remove('open');
  previewVideo.pause();
  previewVideo.currentTime = 0;
}

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// Drag / swipe
viewport.addEventListener('mousedown', (e) => {
  isDragging = true;
  dragStartX = e.clientX;
  dragDelta = 0;
});

viewport.addEventListener('touchstart', (e) => {
  isDragging = true;
  dragStartX = e.touches[0].clientX;
  dragDelta = 0;
}, { passive: true });

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  dragDelta = e.clientX - dragStartX;
});

window.addEventListener('touchmove', (e) => {
  if (!isDragging) return;
  dragDelta = e.touches[0].clientX - dragStartX;
}, { passive: true });

window.addEventListener('mouseup', endDrag);
window.addEventListener('touchend', endDrag);

function endDrag() {
  if (!isDragging) return;
  isDragging = false;
  if (dragDelta < -60) {
    currentIndex = (currentIndex + 1) % cards.length;
  } else if (dragDelta > 60) {
    currentIndex = (currentIndex - 1 + cards.length) % cards.length;
  }
  updateCarousel();
  dragDelta = 0;
}

window.addEventListener('resize', updateCarousel);

// Init
updateCarousel();
