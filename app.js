
const catalog = document.getElementById('catalog');
const searchInput = document.getElementById('searchInput');
const resultCount = document.getElementById('resultCount');
const sectionTitle = document.getElementById('sectionTitle');
const detailsModal = document.getElementById('detailsModal');
const playerModal = document.getElementById('playerModal');
const videoPlayer = document.getElementById('videoPlayer');

let items = [];
let selectedItem = null;
let activeCategory = 'Todos';
let favoritesOnly = false;

let favorites = JSON.parse(
  localStorage.getItem('dk_favorites') || '[]'
);

// CARGAR CATÁLOGO
async function loadCatalog() {
  try {
    const response = await fetch('./peliculas.json');

    if (!response.ok) {
      throw new Error('No se pudo cargar peliculas.json');
    }

    items = await response.json();
    renderCatalog();

  } catch (error) {
    catalog.innerHTML = `
      <p class="muted">
        No se pudo cargar el catálogo.
        Comprueba que peliculas.json esté en la misma carpeta.
      </p>
    `;

    console.error(error);
  }
}

// MOSTRAR CATÁLOGO
function renderCatalog() {
  const query = searchInput.value
    .trim()
    .toLocaleLowerCase('es');

  const filtered = items.filter(item => {
    const matchesCategory =
      activeCategory === 'Todos' ||
      item.tipo === activeCategory;

    const matchesSearch =
      `${item.titulo} ${item.genero} ${item.anio}`
        .toLocaleLowerCase('es')
        .includes(query);

    const matchesFavorite =
      !favoritesOnly || favorites.includes(item.id);

    return (
      matchesCategory &&
      matchesSearch &&
      matchesFavorite
    );
  });

  resultCount.textContent =
    `${filtered.length} títulos`;

  catalog.innerHTML = '';

  if (filtered.length === 0) {
    catalog.innerHTML =
      '<p class="muted">No se encontraron resultados.</p>';
    return;
  }

  filtered.forEach(item => {
    const card = document.createElement('article');
    card.className = 'movie-card';

    const img = document.createElement('img');
    img.src = item.portada;
    img.alt = `Portada de ${item.titulo}`;
    img.loading = 'lazy';

    img.onerror = () => {
      img.src =
        'https://placehold.co/400x600/19152d/ffffff?text=DK+Streaming';
    };

    const info = document.createElement('div');
    info.className = 'card-info';

    const title = document.createElement('h3');
    title.textContent = item.titulo;

    const meta = document.createElement('p');
    meta.textContent =
      `${item.tipo} · ${item.anio}`;

    info.append(title, meta);
    card.append(img, info);

    card.addEventListener('click', () => {
      openDetails(item);
    });

    catalog.append(card);
  });
}

// ABRIR DETALLES
function openDetails(item) {
  selectedItem = item;

  document.getElementById('detailPoster').src =
    item.portada;

  document.getElementById('detailPoster').alt =
    `Portada de ${item.titulo}`;

  document.getElementById('detailTitle').textContent =
    item.titulo;

  document.getElementById('detailMeta').textContent =
    `${item.tipo} · ${item.genero} · ${item.anio}`;

  document.getElementById('detailSynopsis').textContent =
    item.sinopsis || 'Sin descripción disponible.';

  document.getElementById('favoriteBtn').textContent =
    favorites.includes(item.id)
      ? '★ En favoritos'
      : '☆ Favorito';

  detailsModal.classList.remove('hidden');
}

// CERRAR DETALLES
function closeDetails() {
  detailsModal.classList.add('hidden');
}

// REPRODUCIR CONTENIDO
function playSelected() {
  if (!selectedItem || !selectedItem.video) {
    document.getElementById('playerNote').textContent =
      'Este título todavía no tiene una fuente de reproducción.';
    return;
  }

  document.getElementById('playerTitle').textContent =
    selectedItem.titulo;

  document.getElementById('playerNote').textContent =
    selectedItem.esDemo
      ? 'Video de demostración de Blender. No corresponde al título ficticio mostrado.'
      : `Fuente: ${selectedItem.fuente || 'No especificada'}`;

  videoPlayer.src = selectedItem.video;

  playerModal.classList.remove('hidden');

  videoPlayer.play().catch(() => {});
}

// CERRAR REPRODUCTOR
function closePlayer() {
  videoPlayer.pause();

  videoPlayer.removeAttribute('src');

  videoPlayer.load();

  playerModal.classList.add('hidden');
}

// CATEGORÍAS
document.querySelectorAll('.nav-btn[data-category]')
  .forEach(button => {

    button.addEventListener('click', () => {
      activeCategory = button.dataset.category;

      favoritesOnly = false;

      document.querySelectorAll('.nav-btn')
        .forEach(btn => btn.classList.remove('active'));

      button.classList.add('active');

      sectionTitle.textContent =
        activeCategory === 'Todos'
          ? 'Catálogo'
          : activeCategory + 's';

      renderCatalog();
    });
  });

// BUSCADOR
searchInput.addEventListener('input', renderCatalog);

// FAVORITOS
document.getElementById('favoritesBtn')
  .addEventListener('click', () => {

    favoritesOnly = !favoritesOnly;

    document.getElementById('favoritesBtn')
      .classList.toggle('active', favoritesOnly);

    sectionTitle.textContent =
      favoritesOnly ? 'Mis favoritos' : 'Catálogo';

    renderCatalog();
  });

// BOTONES
document.getElementById('closeModal')
  .addEventListener('click', closeDetails);

document.getElementById('closePlayer')
  .addEventListener('click', closePlayer);

document.getElementById('playBtn')
  .addEventListener('click', playSelected);

// GUARDAR FAVORITOS
document.getElementById('favoriteBtn')
  .addEventListener('click', () => {

    if (!selectedItem) return;

    favorites = favorites.includes(selectedItem.id)
      ? favorites.filter(id => id !== selectedItem.id)
      : [...favorites, selectedItem.id];

    localStorage.setItem(
      'dk_favorites',
      JSON.stringify(favorites)
    );

    document.getElementById('favoriteBtn').textContent =
      favorites.includes(selectedItem.id)
        ? '★ En favoritos'
        : '☆ Favorito';

    renderCatalog();
  });

// CERRAR AL TOCAR FUERA
detailsModal.addEventListener('click', event => {
  if (event.target === detailsModal) {
    closeDetails();
  }
});

playerModal.addEventListener('click', event => {
  if (event.target === playerModal) {
    closePlayer();
  }
});

// INICIAR APLICACIÓN
loadCatalog();
