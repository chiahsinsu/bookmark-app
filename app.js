const STORAGE_KEY = 'bookmarks';

const CATEGORIES = ['全部', '搜尋功能', '購物網站', 'AI 工具', '社群媒體', '影音串流', '未分類'];

const CATEGORY_KEYWORDS = {
  '搜尋功能': ['google', 'bing', 'duckduckgo'],
  '購物網站': ['amazon', 'ebay', 'shopee', 'momoshop', 'pchome', 'taobao'],
  'AI 工具': ['chatgpt', 'openai', 'claude', 'anthropic', 'midjourney', 'perplexity', 'gemini'],
  '社群媒體': ['facebook', 'instagram', 'twitter', 'x.com', 'threads', 'linkedin'],
  '影音串流': ['youtube', 'netflix', 'spotify', 'twitch'],
};

let activeCategory = '全部';
let searchQuery = '';

function guessCategory(url) {
  let hostname = '';
  try {
    hostname = new URL(normalizeUrl(url)).hostname.toLowerCase();
  } catch {
    return '未分類';
  }
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => hostname.includes(kw))) {
      return category;
    }
  }
  return '未分類';
}

function loadBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveBookmarks(bookmarks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
}

function normalizeUrl(url) {
  url = url.trim();
  if (url && !/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
  }
  return url;
}

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function getFaviconUrl(url) {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return null;
  }
}

function renderFilterTabs() {
  const container = document.getElementById('filter-tabs');
  container.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'filter-tab' + (cat === activeCategory ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      activeCategory = cat;
      renderFilterTabs();
      renderList();
    });
    container.appendChild(btn);
  });
}

function renderList() {
  const bookmarks = loadBookmarks();
  const container = document.getElementById('bookmark-list');
  container.innerHTML = '';

  if (bookmarks.length === 0) {
    container.innerHTML = '<p class="empty-state">尚無書籤，新增一個開始吧</p>';
    return;
  }

  const byCategory = activeCategory === '全部'
    ? bookmarks
    : bookmarks.filter(b => (b.category || '未分類') === activeCategory);

  const query = searchQuery.trim().toLowerCase();
  const filtered = query
    ? byCategory.filter(b => b.name.toLowerCase().includes(query))
    : byCategory;

  if (filtered.length === 0 && query) {
    container.innerHTML = '<p class="empty-state">找不到符合的書籤</p>';
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-state">這個分類還沒有書籤</p>';
    return;
  }

  const sorted = [...filtered].sort((a, b) =>
    a.name.toLowerCase().localeCompare(b.name.toLowerCase())
  );

  sorted.forEach(bookmark => {
    const card = document.createElement('div');
    card.className = 'card';

    const faviconUrl = getFaviconUrl(bookmark.url);
    const faviconEl = document.createElement('img');
    faviconEl.className = 'card-favicon';
    faviconEl.alt = '';
    if (faviconUrl) {
      faviconEl.src = faviconUrl;
      faviconEl.onerror = () => faviconEl.replaceWith(makeFallbackIcon());
    } else {
      faviconEl.replaceWith(makeFallbackIcon());
    }

    const text = document.createElement('div');
    text.className = 'card-text';
    text.innerHTML = `
      <div class="card-name">${escapeHtml(bookmark.name)}</div>
      <div class="card-url">${escapeHtml(bookmark.url)}</div>
    `;

    const categoryTag = document.createElement('span');
    categoryTag.className = 'card-category-tag';
    categoryTag.textContent = bookmark.category || '未分類';

    const menuBtn = document.createElement('button');
    menuBtn.className = 'card-menu-btn';
    menuBtn.title = '編輯書籤';
    menuBtn.textContent = '≡';
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditPopup(bookmark.id);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'card-delete';
    deleteBtn.title = '刪除';
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteBookmark(bookmark.id);
    });

    card.appendChild(faviconEl);
    card.appendChild(text);
    card.appendChild(categoryTag);
    card.appendChild(menuBtn);
    card.appendChild(deleteBtn);

    card.addEventListener('click', () => {
      window.open(bookmark.url, '_blank', 'noopener,noreferrer');
    });

    container.appendChild(card);
  });
}

function makeFallbackIcon() {
  const span = document.createElement('span');
  span.className = 'card-favicon fallback';
  span.textContent = '🔖';
  return span;
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openEditPopup(bookmarkId) {
  const bookmark = loadBookmarks().find(b => b.id === bookmarkId);
  if (!bookmark) return;

  const overlay = document.createElement('div');
  overlay.className = 'popup-overlay';

  const popup = document.createElement('div');
  popup.className = 'popup';
  popup.addEventListener('click', (e) => e.stopPropagation());

  const SELECTABLE = CATEGORIES.filter(c => c !== '全部');

  popup.innerHTML = `
    <h3 class="popup-title">編輯書籤</h3>
    <div class="form-group">
      <label for="edit-name">書籤名稱</label>
      <input type="text" id="edit-name" value="${escapeHtml(bookmark.name)}" />
      <span class="error" id="edit-name-error"></span>
    </div>
    <div class="form-group">
      <label for="edit-url">書籤網址</label>
      <input type="text" id="edit-url" value="${escapeHtml(bookmark.url)}" />
      <span class="error" id="edit-url-error"></span>
    </div>
    <div class="form-group">
      <label for="edit-category">分類</label>
      <select id="edit-category">
        ${SELECTABLE.map(c => `<option value="${c}"${c === (bookmark.category || '未分類') ? ' selected' : ''}>${c}</option>`).join('')}
      </select>
    </div>
    <div class="popup-actions">
      <button class="btn-cancel" id="edit-cancel">取消</button>
      <button class="btn-save" id="edit-save">儲存</button>
    </div>
  `;

  overlay.appendChild(popup);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', closePopup);
  document.getElementById('edit-cancel').addEventListener('click', closePopup);

  document.getElementById('edit-save').addEventListener('click', () => {
    const nameInput = document.getElementById('edit-name');
    const urlInput = document.getElementById('edit-url');
    const nameError = document.getElementById('edit-name-error');
    const urlError = document.getElementById('edit-url-error');

    nameInput.classList.remove('invalid');
    urlInput.classList.remove('invalid');
    nameError.textContent = '';
    urlError.textContent = '';

    const name = nameInput.value.trim();
    const url = normalizeUrl(urlInput.value);
    const category = document.getElementById('edit-category').value;

    let valid = true;
    if (!name) {
      nameError.textContent = '請輸入書籤名稱';
      nameInput.classList.add('invalid');
      valid = false;
    }
    if (!url) {
      urlError.textContent = '請輸入書籤網址';
      urlInput.classList.add('invalid');
      valid = false;
    } else if (!isValidUrl(url)) {
      urlError.textContent = '請輸入有效的網址';
      urlInput.classList.add('invalid');
      valid = false;
    }
    if (!valid) return;

    const bookmarks = loadBookmarks().map(b =>
      b.id === bookmarkId ? { ...b, name, url, category } : b
    );
    saveBookmarks(bookmarks);
    closePopup();
    renderList();
  });
}

function closePopup() {
  document.querySelector('.popup-overlay')?.remove();
}

function deleteBookmark(id) {
  const bookmarks = loadBookmarks().filter(b => b.id !== id);
  saveBookmarks(bookmarks);
  renderList();
}

// Auto-guess category when URL input changes
document.getElementById('url').addEventListener('input', (e) => {
  const guessed = guessCategory(e.target.value);
  document.getElementById('category').value = guessed;
});

document.getElementById('bookmark-form').addEventListener('submit', (e) => {
  e.preventDefault();

  const nameInput = document.getElementById('name');
  const urlInput = document.getElementById('url');
  const categoryInput = document.getElementById('category');
  const nameError = document.getElementById('name-error');
  const urlError = document.getElementById('url-error');

  nameInput.classList.remove('invalid');
  urlInput.classList.remove('invalid');
  nameError.textContent = '';
  urlError.textContent = '';

  const name = nameInput.value.trim();
  const url = normalizeUrl(urlInput.value);
  const category = categoryInput.value;

  let valid = true;

  if (!name) {
    nameError.textContent = '請輸入書籤名稱';
    nameInput.classList.add('invalid');
    valid = false;
  }

  if (!url) {
    urlError.textContent = '請輸入書籤網址';
    urlInput.classList.add('invalid');
    valid = false;
  } else if (!isValidUrl(url)) {
    urlError.textContent = '請輸入有效的網址';
    urlInput.classList.add('invalid');
    valid = false;
  }

  if (!valid) return;

  const bookmarks = loadBookmarks();
  bookmarks.push({ id: crypto.randomUUID(), name, url, category });
  saveBookmarks(bookmarks);

  nameInput.value = '';
  urlInput.value = '';
  categoryInput.value = '未分類';
  nameInput.focus();

  renderList();
});

document.getElementById('search').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderList();
});

renderFilterTabs();
renderList();
