let stores = [];
let currentPage = 1;
const itemsPerPage = 12;

// DOM Elements
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortSelect = document.getElementById('sortSelect');
const clearBtn = document.getElementById('clearBtn');
const storeGrid = document.getElementById('storeGrid');
const visibleCount = document.getElementById('visibleCount');
const rightSide = storeGrid.parentElement;

// Pagination UI
const pageNav = document.createElement("div");
pageNav.className = 'pagenav';

const preBtn = document.createElement('button');
preBtn.id = "preBtn";
preBtn.type = "button";
preBtn.innerHTML = "Prev";

const pageInfo = document.createElement('span');
pageInfo.id = 'pageInfo';

const nextBtn = document.createElement('button');
nextBtn.id = "nextBtn";
nextBtn.type = 'button';
nextBtn.innerHTML = "Next";

pageNav.append(preBtn, pageInfo, nextBtn);
rightSide.appendChild(pageNav);

/**
 * Normalizes URLs to ensure they are valid for href
 */
function normalizeUrl(url) {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return "https://" + trimmed;
}

/**
 * Populates the district filter dropdown
 */
function populateDistricts() {
  const districts = [...new Set(stores.map(s => s.district).filter(Boolean))].sort();
  
  categoryFilter.innerHTML = '<option value="all">All districts</option>';
  districts.forEach(district => {
    const option = document.createElement('option');
    option.value = district;
    option.textContent = district;
    categoryFilter.appendChild(option);
  });
}

/**
 * Filters stores based on search input and district selection
 */
function getFilteredStores() {
  const keyword = searchInput.value.trim().toLowerCase();
  const districtValue = categoryFilter.value;

  return stores.filter(store => {
    const name = (store.name || "").toLowerCase();
    const matchSearch = name.includes(keyword);
    const matchDistrict = districtValue === 'all' || store.district === districtValue;
    return matchSearch && matchDistrict;
  });
}

/**
 * Sorts the store list based on user selection
 */
function sortStores(list) {
  const sortValue = sortSelect.value;
  return list.sort((a, b) => {
    const nameA = a.name || "";
    const nameB = b.name || "";
    return sortValue === "name-z" 
      ? nameB.localeCompare(nameA) 
      : nameA.localeCompare(nameB);
  });
}

/**
 * Renders the store grid
 */
function renderList(list) {
  storeGrid.innerHTML = "";
  visibleCount.textContent = list.length;

  if (list.length === 0) {
    storeGrid.innerHTML = '<div class="empty-box">No stores match your criteria. Try adjusting your filters.</div>';
    return;
  }

  const fragment = document.createDocumentFragment();

  list.forEach(store => {
    const card = document.createElement("div");
    card.className = 'store-card';

    const district = store.district || "District not listed";
    const url = normalizeUrl(store.url);
    
    const actionPart = url 
      ? `<a class="view-btn" href="${url}" target="_blank" rel="noopener">View Website</a>`
      : '<span class="store-info">Website unavailable</span>';

    card.innerHTML = `
      <h3>${store.name}</h3>
      <div class="store-info">${district}</div>
      <div class="store-footer">${actionPart}</div>
    `;

    fragment.appendChild(card);
  });

  storeGrid.appendChild(fragment);
}

/**
 * Core update function that handles filtering, sorting, and pagination
 */
function updateUI() {
  let filtered = getFilteredStores();
  filtered = sortStores(filtered);

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

  if (currentPage > totalPages) currentPage = totalPages;

  // Pagination slice
  const start = (currentPage - 1) * itemsPerPage;
  const pageItems = filtered.slice(start, start + itemsPerPage);

  renderList(pageItems);
  
  // Update pagination controls
  pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  preBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage === totalPages;
  pageNav.style.display = totalItems > itemsPerPage ? 'flex' : 'none';
}

// Event Listeners
searchInput.addEventListener("input", () => {
  currentPage = 1;
  updateUI();
});

categoryFilter.addEventListener("change", () => {
  currentPage = 1;
  updateUI();
});

sortSelect.addEventListener("change", () => {
  currentPage = 1;
  updateUI();
});

clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  categoryFilter.value = "all";
  sortSelect.value = "name-a";
  currentPage = 1;
  updateUI();
});

preBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    updateUI();
    window.scrollTo({ top: document.getElementById('stores').offsetTop - 100, behavior: 'smooth' });
  }
});

nextBtn.addEventListener("click", () => {
  const filtered = getFilteredStores();
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  if (currentPage < totalPages) {
    currentPage++;
    updateUI();
    window.scrollTo({ top: document.getElementById('stores').offsetTop - 100, behavior: 'smooth' });
  }
});

// Initialization
fetch("/stores")
  .then(res => res.json())
  .then(data => {
    stores = data;
    populateDistricts();
    updateUI();
  })
  .catch(err => {
    console.error("Failed to fetch stores:", err);
    storeGrid.innerHTML = '<div class="empty-box">Error loading store data. Please try again later.</div>';
  });

