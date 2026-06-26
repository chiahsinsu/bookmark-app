const STORAGE_KEY = 'bookmarks';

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

function renderList() {
  const bookmarks = loadBookmarks();
  const container = document.getElementById('bookmark-list');
  container.innerHTML = '';

  if (bookmarks.length === 0) {
    container.innerHTML = '<p class="empty-state">尚無書籤，新增一個開始吧</p>';
    return;
  }

  const sorted = [...bookmarks].sort((a, b) =>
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
      faviconEl.onerror = () => {
        faviconEl.replaceWith(makeFallbackIcon());
      };
    } else {
      faviconEl.replaceWith(makeFallbackIcon());
    }

    const text = document.createElement('div');
    text.className = 'card-text';
    text.innerHTML = `
      <div class="card-name">${escapeHtml(bookmark.name)}</div>
      <div class="card-url">${escapeHtml(bookmark.url)}</div>
    `;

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

function deleteBookmark(id) {
  const bookmarks = loadBookmarks().filter(b => b.id !== id);
  saveBookmarks(bookmarks);
  renderList();
}

document.getElementById('bookmark-form').addEventListener('submit', (e) => {
  e.preventDefault();

  const nameInput = document.getElementById('name');
  const urlInput = document.getElementById('url');
  const nameError = document.getElementById('name-error');
  const urlError = document.getElementById('url-error');

  nameInput.classList.remove('invalid');
  urlInput.classList.remove('invalid');
  nameError.textContent = '';
  urlError.textContent = '';

  const name = nameInput.value.trim();
  const url = normalizeUrl(urlInput.value);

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
  bookmarks.push({ id: crypto.randomUUID(), name, url });
  saveBookmarks(bookmarks);

  nameInput.value = '';
  urlInput.value = '';
  nameInput.focus();

  renderList();
});

renderList();
