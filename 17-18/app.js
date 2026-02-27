import { generateBooks } from './scripts/bookGenerator.js';

let books = [];

const tableBody = document.getElementById('table-body');
const countEl = document.getElementById('count');
const searchInput = document.getElementById('search');
const form = document.getElementById('book-form');

// Загрузка из localStorage при старте
function loadFromStorage() {
  const saved = localStorage.getItem('books');
  if (saved) {
    try {
      books = JSON.parse(saved);
      render();
    } catch (e) {
      console.error('Ошибка загрузки из localStorage', e);
      loadBooks(); // Если ошибка, загружаем новые
    }
  } else {
    loadBooks(); // Если нет сохраненных, загружаем новые
  }
}

// Сохранение в localStorage
function saveToStorage() {
  localStorage.setItem('books', JSON.stringify(books));
}

// Загрузка JSON
async function loadBooks() {
  try {
    books = await generateBooks(10);
    saveToStorage(); // Сохраняем после загрузки
    render();
  } catch (error) {
    console.error('Ошибка при загрузке книг:', error);
    tableBody.innerHTML = '<tr><td colspan="6">Ошибка загрузки книг</td></tr>';
  }
}

document.getElementById('reload').addEventListener('click', loadBooks);

function normalizeBook(data) {
  return {
    title: data.title,
    author: data.author,
    genre: data.genre || null,
    year: data.year ? Number(data.year) : null,
    rating: data.rating ? Number(data.rating) : null
  };
}

function validateBook(data) {
  if (!data.title?.trim()) throw new Error('Название обязательно');
  if (!data.author?.trim()) throw new Error('Автор обязателен');
  if (data.year && (isNaN(data.year) || data.year < 0 || data.year > 2100)) {
    throw new Error('Некорректный год (должен быть от 0 до 2100)');
  }
  if (data.rating && (isNaN(data.rating) || data.rating < 0 || data.rating > 10)) {
    throw new Error('Рейтинг должен быть от 0 до 10');
  }
  return true;
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function render() {
  tableBody.innerHTML = '';

  const query = searchInput.value.toLowerCase().trim();

  const filtered = books.filter(book =>
    book.title.toLowerCase().includes(query) ||
    book.author.toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="6">Книги не найдены</td></tr>';
    countEl.textContent = '0';
    return;
  }

  filtered.forEach(book => {
    const tr = document.createElement('tr');
    tr.dataset.id = book.id;

    tr.innerHTML = `
      <td>${escapeHtml(book.title)}</td>
      <td>${escapeHtml(book.author)}</td>
      <td>${escapeHtml(book.genre || '')}</td>
      <td>${book.year ?? ''}</td>
      <td>${book.rating ?? ''}</td>
      <td>
        <button class="edit">Редактировать</button>
        <button class="delete">Удалить</button>
      </td>
    `;

    tableBody.appendChild(tr);
  });

  countEl.textContent = filtered.length;
}

tableBody.addEventListener('click', e => {
  const row = e.target.closest('tr');
  if (!row) return;

  const id = row.dataset.id;

  if (e.target.classList.contains('delete')) {
    if (!confirm('Действительно удалить книгу?')) return;

    books = books.filter(book => book.id !== id);
    saveToStorage(); // Сохраняем после удаления
    render();
  }

  if (e.target.classList.contains('edit')) {
    const book = books.find(b => b.id === id);
    if (book) fillForm(book);
  }
});

form.addEventListener('submit', e => {
  e.preventDefault();

  try {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    validateBook(data);
    const bookData = normalizeBook(data);

    if (data.id) {
      // Редактирование
      const index = books.findIndex(b => b.id === data.id);
      if (index !== -1) {
        books[index] = { ...books[index], ...bookData };
      }
    } else {
      // Добавление новой книги
      books.push({
        id: crypto.randomUUID(),
        ...bookData
      });
    }

    saveToStorage(); // Сохраняем после добавления/редактирования
    form.reset();
    form.querySelector('[name="id"]').value = '';
    render();
    
    // Прокрутка к таблице после добавления
    document.querySelector('table').scrollIntoView({ behavior: 'smooth' });
    
  } catch (error) {
    alert(error.message);
  }
});

function fillForm(book) {
  form.querySelector('[name="id"]').value = book.id;
  form.querySelector('[name="title"]').value = book.title;
  form.querySelector('[name="author"]').value = book.author;
  form.querySelector('[name="genre"]').value = book.genre || '';
  form.querySelector('[name="year"]').value = book.year || '';
  form.querySelector('[name="rating"]').value = book.rating || '';
  
  // Прокрутка к форме
  form.scrollIntoView({ behavior: 'smooth' });
}

// Поиск в реальном времени
searchInput.addEventListener('input', render);

// Экспорт JSON
document.getElementById('export').addEventListener('click', () => {
  if (books.length === 0) {
    alert('Нет книг для экспорта');
    return;
  }
  
  const json = JSON.stringify(books, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'books.json';
  link.click();

  URL.revokeObjectURL(url);
});

// Кнопка сброса формы (добавим ее динамически, если нет в HTML)
const resetButton = document.createElement('button');
resetButton.type = 'button';
resetButton.id = 'reset-form';
resetButton.textContent = 'Очистить форму';
resetButton.style.marginLeft = '10px';
resetButton.addEventListener('click', () => {
  form.reset();
  form.querySelector('[name="id"]').value = '';
});

// Добавляем кнопку после кнопки сохранения
const submitButton = form.querySelector('button[type="submit"]');
submitButton.parentNode.insertBefore(resetButton, submitButton.nextSibling);

// Старт с загрузкой из localStorage
loadFromStorage();

// Для отладки - показать сохраненные книги в консоли
console.log('Текущие книги:', books);