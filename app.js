
/* =====================================
   DK STREAMING - APP.JS
   Firebase + aplicación principal
===================================== */

/* 1. CONFIGURACIÓN FIREBASE
   Reemplaza estos valores por los de
   tu aplicación web de Firebase.
*/

const firebaseConfig = {
  apiKey: "PEGA_AQUI_TU_API_KEY",
  authDomain: "dk-streaming.firebaseapp.com",
  projectId: "dk-streaming",
  storageBucket: "PEGA_AQUI_TU_STORAGE_BUCKET",
  messagingSenderId: "PEGA_AQUI_TU_MESSAGING_SENDER_ID",
  appId: "PEGA_AQUI_TU_APP_ID"
};

let db = null;
let auth = null;
let currentUser = null;
let cloudReady = false;
let favorites = [];
let selectedContent = null;

/* 2. CONTENIDO TEMPORAL DE MUESTRA
   No representa un catálogo real.
   Más adelante conectaremos el catálogo.
*/

const catalog = [
  {
    id: "demo1",
    title: "Universo DK",
    type: "Película",
    description: "Contenido de demostración para probar la interfaz de DK Streaming.",
    icon: "🌌",
    color: "blue"
  },
  {
    id: "demo2",
    title: "Misterio nocturno",
    type: "Serie",
    description: "Ejemplo de una ficha de serie dentro de la aplicación.",
    icon: "🌙",
    color: "pink"
  },
  {
    id: "demo3",
    title: "Aventura digital",
    type: "Anime",
    description: "Ejemplo de contenido anime para probar el diseño.",
    icon: "🎌",
    color: "green"
  },
  {
    id: "demo4",
    title: "Horizonte",
    type: "Película",
    description: "Ejemplo de una película destacada en DK.",
    icon: "🚀",
    color: ""
  }
];

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.display = "block";

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.style.display = "none";
  }, 2600);
}

/* 3. CONEXIÓN CON FIREBASE */

function validFirebaseConfig() {
  return firebaseConfig.apiKey !== "PEGA_AQUI_TU_API_KEY" &&
    firebaseConfig.appId !== "PEGA_AQUI_TU_APP_ID" &&
    firebaseConfig.messagingSenderId !== "PEGA_AQUI_TU_MESSAGING_SENDER_ID";
}

async function connectFirebase() {
  const status = document.getElementById("cloudStatus");
  const email = document.getElementById("userEmail");

  if (!validFirebaseConfig()) {
    status.textContent = "Falta configurar Firebase";
    email.textContent = "Conexión pendiente";
    console.warn("DK: introduce la configuración web de Firebase.");
    return;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }

    auth = firebase.auth();
    db = firebase.firestore();

    // Se usa acceso anónimo para esta primera versión.
    // Después podremos incorporar registro y contraseña.
    await auth.signInAnonymously();

    auth.onAuthStateChanged(async user => {
      if (!user) return;

      currentUser = user;
      cloudReady = true;

      status.textContent = "☁️ Conectado a Firebase";
      email.textContent = "Usuario DK · Cuenta de prueba";

      await saveUserProfile();
      await loadFavorites();

      renderFavorites();
    });

  } catch (error) {
    console.error("Error Firebase:", error);
    status.textContent = "Error de conexión";
    email.textContent = "Revisa la configuración de Firebase";
    showToast("No se pudo conectar a la nube.");
  }
}

async function saveUserProfile() {
  if (!db || !currentUser) return;

  try {
    await db.collection("users").doc(currentUser.uid).set({
      uid: currentUser.uid,
      lastAccess: firebase.firestore.FieldValue.serverTimestamp(),
      app: "DK Streaming"
    }, { merge: true });
  } catch (error) {
    console.error("No se pudo guardar el perfil:", error);
  }
}

/* 4. FAVORITOS EN LA NUBE */

async function loadFavorites() {
  if (!db || !currentUser) return;

  try {
    const snapshot = await db
      .collection("users")
      .doc(currentUser.uid)
      .collection("favorites")
      .get();

    favorites = snapshot.docs.map(doc => doc.id);
  } catch (error) {
    console.error("Error cargando favoritos:", error);
    showToast("No se pudieron cargar los favoritos.");
  }
}

async function toggleFavorite(id) {
  if (!cloudReady || !db || !currentUser) {
    showToast("Primero debes conectar Firebase.");
    return;
  }

  const ref = db
    .collection("users")
    .doc(currentUser.uid)
    .collection("favorites")
    .doc(id);

  try {
    if (favorites.includes(id)) {
      await ref.delete();
      favorites = favorites.filter(item => item !== id);
      showToast("Eliminado de favoritos.");
    } else {
      await ref.set({
        contentId: id,
        addedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      favorites.push(id);
      showToast("Guardado en tus favoritos.");
    }

    renderFavorites();
    renderCatalog();
    updateFavoriteButton();

  } catch (error) {
    console.error("Error con favoritos:", error);
    showToast("No se pudo guardar. Revisa Firestore.");
  }
}

/* 5. MOSTRAR CONTENIDO */

function createCard(item) {
  const isFavorite = favorites.includes(item.id);

  return `
    <article class="content-card">
      <div class="poster ${item.color || ""}">${item.icon}</div>
      <div class="card-info">
        <h3>${item.title}</h3>
        <p>${item.type}</p>
        <div class="card-actions">
          <button onclick="openDetails('${item.id}')">Ver detalles</button>
          <button onclick="toggleFavorite('${item.id}')">
            ${isFavorite ? "♥" : "♡"}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderCatalog(filter = "Todos", query = "") {
  const normalizedQuery = query.toLowerCase().trim();

  const results = catalog.filter(item => {
    const matchesType = filter === "Todos" || item.type === filter;
    const matchesQuery =
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.type.toLowerCase().includes(normalizedQuery);

    return matchesType && matchesQuery;
  });

  const html = results.map(createCard).join("") ||
    `<div class="empty-state">No se encontraron resultados.</div>`;

  document.getElementById("homeCatalog").innerHTML =
    catalog.slice(0, 4).map(createCard).join("");

  document.getElementById("discoverCatalog").innerHTML = html;
}

function renderFavorites() {
  const favoriteItems = catalog.filter(item =>
    favorites.includes(item.id)
  );

  document.getElementById("favoritesCatalog").innerHTML =
    favoriteItems.map(createCard).join("");

  document.getElementById("noFavorites").style.display =
    favoriteItems.length ? "none" : "block";
}

/* 6. DETALLES */

function openDetails(id) {
  selectedContent = catalog.find(item => item.id === id);
  if (!selectedContent) return;

  document.getElementById("detailArt").textContent =
    selectedContent.icon;

  document.getElementById("detailType").textContent =
    selectedContent.type;

  document.getElementById("detailTitle").textContent =
    selectedContent.title;

  document.getElementById("detailDescription").textContent =
    selectedContent.description;

  document.getElementById("detailModal").classList.remove("hidden");

  updateFavoriteButton();
}

function updateFavoriteButton() {
  const button = document.getElementById("favoriteBtn");
  if (!selectedContent) return;

  const saved = favorites.includes(selectedContent.id);

  button.textContent = saved
    ? "♥ Quitar de favoritos"
    : "♡ Añadir a favoritos";
}

document.getElementById("favoriteBtn").addEventListener("click", () => {
  if (selectedContent) {
    toggleFavorite(selectedContent.id);
  }
});

document.getElementById("closeModal").addEventListener("click", () => {
  document.getElementById("detailModal").classList.add("hidden");
});

/* 7. NAVEGACIÓN */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageId);
  if (selectedPage) selectedPage.classList.add("active");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  if (pageId === "favoritesPage") {
    renderFavorites();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.getElementById("exploreBtn").addEventListener("click", () => {
  showPage("discoverPage");
});

document.getElementById("profileTop").addEventListener("click", () => {
  showPage("profilePage");
});

/* 8. BUSCADOR Y FILTROS */

document.getElementById("searchInput").addEventListener("input", event => {
  renderCatalog(currentFilter, event.target.value);
});

let currentFilter = "Todos";

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    currentFilter = button.dataset.filter;

    renderCatalog(
      currentFilter,
      document.getElementById("searchInput").value
    );
  });
});

/* 9. INICIAR DK */

renderCatalog();
renderFavorites();
connectFirebase();
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA-wuRJIXlIB8FgXCGTnG_VGI5GAkYzQ2o",
  authDomain: "dk-streaming.firebaseapp.com",
  projectId: "dk-streaming",
  storageBucket: "dk-streaming.firebasestorage.app",
  messagingSenderId: "834026606489",
  appId: "1:834026606489:web:d1d93561d73a3abb81cd08",
  measurementId: "G-THQJFRRE1G"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);