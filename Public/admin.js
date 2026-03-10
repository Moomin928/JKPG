// Page elements
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const loginModal = document.getElementById('loginModal');
const closeLogin = document.getElementById('closeLogin');
const submitLogin = document.getElementById('submitLogin');
const loginMessage = document.getElementById('loginMessage');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const authText = document.getElementById('authText');

const storeList = document.getElementById('storeList');
const storeCount = document.getElementById('storeCount');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortSelect = document.getElementById('sortSelect');
const resetFilterBtn = document.getElementById('resetFilterBtn');

const addForm = document.getElementById('addForm');
const editForm = document.getElementById('editForm');
const clearEditBtn = document.getElementById('clearEditBtn');

// State
let stores = [];
let isLoggedIn = false;
let currentUser = null;
let currentPage = 1;
const itemsPerPage = 4;

// Pagination UI
const pageNav = document.createElement('div');
pageNav.className = 'pagenav';

const preBtn = document.createElement('button');
preBtn.textContent = 'Prev';

const pageInfo = document.createElement('span');

const nextBtn = document.createElement('button');
nextBtn.textContent = 'Next';

pageNav.append(preBtn, pageInfo, nextBtn);

// --- Auth logic ---

function checkStatus() {
  fetch('/api/auth-status')
    .then(res => {
      if (!res.ok) {
        throw new Error('Failed to check auth status');
      }
      return res.json();
    })
    .then(data => {
      if (data.loggedIn) {
        isLoggedIn = true;
        currentUser = data.user;
      } else {
        isLoggedIn = false;
        currentUser = null;
      }
      updateUI();
    })
    .catch(() => {
      isLoggedIn = false;
      currentUser = null;
      updateUI();
    });
}

function updateUI() {
  if (isLoggedIn) {
    loginBtn.classList.add('hidden');
    logoutBtn.classList.remove('hidden');
    authText.textContent = 'Admin: ' + currentUser;
  } else {
    loginBtn.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
    authText.textContent = 'Not logged in';
  }

  renderStores();
}

loginBtn.onclick = function() {
  loginModal.classList.remove('hidden');
  loginMessage.textContent = '';
};

closeLogin.onclick = function() {
  loginModal.classList.add('hidden');
  loginMessage.textContent = '';
  usernameInput.value = '';
  passwordInput.value = '';
};

submitLogin.onclick = function() {
  const user = usernameInput.value.trim();
  const pass = passwordInput.value.trim();

  fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user, password: pass })
  })
    .then(res => {
      if (!res.ok) {
        throw new Error('Invalid credentials');
      }
      return res.json();
    })
    .then(data => {
      isLoggedIn = true;
      currentUser = data.user;
      loginModal.classList.add('hidden');
      loginMessage.textContent = '';
      usernameInput.value = '';
      passwordInput.value = '';
      updateUI();
    })
    .catch(() => {
      loginMessage.textContent = 'Invalid credentials';
      loginMessage.style.color = 'red';
    });
};

logoutBtn.onclick = function() {
  fetch('/api/logout', { method: 'POST' })
    .then(() => {
      isLoggedIn = false;
      currentUser = null;
      updateUI();
    })
    .catch(() => {
      isLoggedIn = false;
      currentUser = null;
      updateUI();
    });
};

// --- Store logic ---

function getStoresFromServer() {
  fetch('/stores')
    .then(res => {
      if (!res.ok) {
        throw new Error('Failed to fetch stores');
      }
      return res.json();
    })
    .then(data => {
      stores = data;

      const districts = [];
      data.forEach(s => {
        if (s.district && !districts.includes(s.district)) {
          districts.push(s.district);
        }
      });

      districts.sort();
      categoryFilter.innerHTML = '<option value="all">All Districts</option>';

      districts.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d;
        opt.textContent = d;
        categoryFilter.appendChild(opt);
      });

      renderStores();
    })
    .catch(err => {
      console.error('Failed to fetch stores:', err);
      storeList.innerHTML = '<div class="empty-box">Failed to load store data.</div>';
      storeCount.textContent = '0';
    });
}

function renderStores() {
  if (!isLoggedIn) {
    storeList.innerHTML = `
      <div class="locked-box">
        <h3>Access Restricted</h3>
        <p>Please login to manage stores.</p>
      </div>
    `;
    storeCount.textContent = '0';
    if (pageNav.parentElement) pageNav.remove();
    return;
  }

  const key = searchInput.value.trim().toLowerCase();
  const dist = categoryFilter.value;

  let filtered = stores.filter(s => {
    const name = (s.name || '').toLowerCase();
    return name.includes(key) && (dist === 'all' || s.district === dist);
  });

  if (sortSelect.value === 'name-z') {
    filtered.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
  } else {
    filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }

  storeCount.textContent = filtered.length;

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * itemsPerPage;
  const pageData = filtered.slice(start, start + itemsPerPage);

  storeList.innerHTML = '';

  pageData.forEach(s => {
    const div = document.createElement('div');
    div.className = 'store-card';
    div.innerHTML = `
      <div class="store-district">${s.district || 'General'}</div>
      <h3>${s.name || 'Unnamed Store'}</h3>
      <div class="store-info">${s.url || 'No website'}</div>
      <div class="store-actions">
        <button class="edit-btn" onclick="editItem(${s.id})">Edit</button>
        <button class="delete-btn" onclick="deleteItem(${s.id})">Delete</button>
      </div>
    `;
    storeList.appendChild(div);
  });

  if (filtered.length > itemsPerPage) {
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    preBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
    storeList.after(pageNav);
  } else {
    if (pageNav.parentElement) pageNav.remove();
  }
}

// Pagination
preBtn.onclick = function() {
  if (currentPage > 1) {
    currentPage--;
    renderStores();
    window.scrollTo({
      top: document.getElementById('storeList').offsetTop - 100,
      behavior: 'smooth'
    });
  }
};

nextBtn.onclick = function() {
  const filteredCount = stores.filter(s => {
    const key = searchInput.value.trim().toLowerCase();
    const dist = categoryFilter.value;
    const name = (s.name || '').toLowerCase();
    return name.includes(key) && (dist === 'all' || s.district === dist);
  }).length;

  const totalPages = Math.ceil(filteredCount / itemsPerPage) || 1;

  if (currentPage < totalPages) {
    currentPage++;
    renderStores();
    window.scrollTo({
      top: document.getElementById('storeList').offsetTop - 100,
      behavior: 'smooth'
    });
  }
};

// Global actions
window.deleteItem = function(id) {
  if (!confirm('Are you sure you want to delete this store?')) return;

  fetch('/stores/' + id, { method: 'DELETE' })
    .then(res => {
      if (!res.ok) {
        throw new Error('Delete failed');
      }
      return res.json();
    })
    .then(() => {
      getStoresFromServer();
    })
    .catch(() => {
      alert('Failed to delete store');
    });
};

window.editItem = function(id) {
  const s = stores.find(item => item.id == id);
  if (!s) return;

  document.getElementById('editId').value = s.id;
  document.getElementById('editName').value = s.name || '';
  document.getElementById('editDistrict').value = s.district || '';
  document.getElementById('editUrl').value = s.url || '';

  window.scrollTo({
    top: document.getElementById('editForm').offsetTop - 100,
    behavior: 'smooth'
  });
};

// Add store
addForm.onsubmit = function(e) {
  e.preventDefault();

  const body = {
    name: document.getElementById('addName').value.trim(),
    district: document.getElementById('addDistrict').value.trim(),
    url: document.getElementById('addUrl').value.trim()
  };

  fetch('/stores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
    .then(res => {
      if (!res.ok) {
        throw new Error('Add failed');
      }
      return res.json();
    })
    .then(() => {
      addForm.reset();
      getStoresFromServer();
    })
    .catch(() => {
      alert('Failed to add store');
    });
};

// Edit store
editForm.onsubmit = function(e) {
  e.preventDefault();

  const id = document.getElementById('editId').value;

  if (!id) {
    alert('Please choose a store first');
    return;
  }

  const body = {
    name: document.getElementById('editName').value.trim(),
    district: document.getElementById('editDistrict').value.trim(),
    url: document.getElementById('editUrl').value.trim()
  };

  fetch('/stores/' + id, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
    .then(res => {
      if (!res.ok) {
        throw new Error('Update failed');
      }
      return res.json();
    })
    .then(() => {
      editForm.reset();
      document.getElementById('editId').value = '';
      getStoresFromServer();
    })
    .catch(() => {
      alert('Failed to update store');
    });
};

// Filters
searchInput.oninput = () => {
  currentPage = 1;
  renderStores();
};

categoryFilter.onchange = () => {
  currentPage = 1;
  renderStores();
};

sortSelect.onchange = () => {
  currentPage = 1;
  renderStores();
};

resetFilterBtn.onclick = () => {
  searchInput.value = '';
  categoryFilter.value = 'all';
  sortSelect.value = 'name-a';
  currentPage = 1;
  renderStores();
};

clearEditBtn.onclick = () => {
  editForm.reset();
  document.getElementById('editId').value = '';
};

// Init
checkStatus();
getStoresFromServer();