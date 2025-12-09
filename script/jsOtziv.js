tailwind.config = {
    theme: {
        extend: {
            colors: {
                'logo-brown': '#5B3A36',
                'nav-inactive': '#6B7280',
                'active-nav': '#5B3A36',
                'add-to-cart': '#a0522d',
                'grey-dark': '#4B4B4B',
                'grey-light': '#888888',
                'star-color': '#fcd34d', // Добавлен специальный цвет для звезд
            },
            borderColor: {
                'active-nav': '#5B3A36',
                'gray-300': '#D1D5DB',
            }
        }
    }
}

// Имитация данных
const MOCK_REVIEWS = [
    {
        username: 'Анна К.',
        city: 'Москва',
        product: 'Диван "Облако"',
        comment: 'Очень мягкий и удобный диван! Доставка была быстрой и без проблем. Цвет соответствует фотографии.',
        rating: 5,
        timestamp: new Date(Date.now() - 86400000 * 2) // 2 дня назад
    },
    {
        username: 'Иван С.',
        city: 'Санкт-Петербург',
        product: 'Комплект стульев "Лофт"',
        comment: 'Стулья стильные, но немного жестковаты. Собираются легко. За свою цену - отлично!',
        rating: 4,
        timestamp: new Date(Date.now() - 86400000 * 5) // 5 дней назад
    },
    {
        username: 'Елена М.',
        city: 'Казань',
        product: 'Кровать "Морфей"',
        comment: 'Кровать просто огромная и очень прочная. Спим теперь как младенцы. Спасибо!',
        rating: 5,
        timestamp: new Date(Date.now() - 86400000 * 10) // 10 дней назад
    }
];

let currentReviews = [...MOCK_REVIEWS]; // Текущий список отзывов
let isDbReady = false; // Флаг готовности

// --- Утилиты для звезд и форматирования ---

/** Генерирует HTML для звезд рейтинга. */
const generateStarsHtml = (rating) => {
    let stars = '';
    const fullStars = Math.floor(rating);
    for (let i = 1; i <= 5; i++) {
        // !!! Проверка: используем прямой цвет для теста !!!
        const color = i <= fullStars ? '#fcd34d' : 'rgb(209, 213, 219)'; // #fcd34d это 'star-color', D1D5DB это 'gray-300'
        
        // Вставляем цвет прямо в атрибут 'fill' SVG
        stars += `<svg class="w-5 h-5 fill-current" style="fill: ${color};" viewBox="0 0 24 24"><path d="M12 2l3.09 6.31 6.91.87-5 4.88 1.18 6.87L12 18.06l-6.18 3.24 1.18-6.87-5-4.88 6.91-.87L12 2z"/></svg>`;
    }
    return stars;
};

/** Генерирует HTML для карточки отзыва. */
const createReviewCard = (review) => {
    // Используем обычный объект Date
    const timestamp = review.timestamp instanceof Date ? review.timestamp : new Date();
    const dateString = timestamp.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });

    return `
        <div class="bg-white p-6 rounded-xl shadow-xl transition hover:shadow-2xl duration-300 border border-gray-100">
        <div class="flex mb-3">
            ${generateStarsHtml(review.rating)}
        </div>
        <p class="text-xl font-semibold mb-4 text-grey-dark">${review.product}</p>
        <p class="text-gray-600 italic mb-4">
            "${review.comment}"
        </p>
        <div class="pt-3 border-t border-gray-100">
            <p class="font-medium text-grey-dark">${review.username}, ${review.city}</p>
            <p class="text-sm text-gray-400">Куплен ${dateString}</p>
        </div>
        </div>
    `;
};

// --- Управление модальным окном и сообщениями ---

const formMessage = document.getElementById('form-message');
const openModalButton = document.getElementById('open-modal-button');

function displayMessage(message, type = 'error') {
    formMessage.textContent = message;
    formMessage.classList.remove('hidden', 'bg-red-100', 'text-red-800', 'bg-green-100', 'text-green-800', 'bg-blue-100', 'text-blue-800');

    if (type === 'success') {
        formMessage.classList.add('bg-green-100', 'text-green-800');
    } else if (type === 'error') {
        formMessage.classList.add('bg-red-100', 'text-red-800');
    }
    formMessage.classList.remove('hidden');
}

function setDbStatus(isReady, message = null) {
    isDbReady = isReady;
    // Убрана логика отображения сообщения о тестовом режиме (dbErrorMessage)

    openModalButton.disabled = !isReady;
    // Если isReady=false, отображаем сообщение об ошибке, иначе обычный текст
    openModalButton.textContent = isReady ? 'Оставить свой отзыв' : (message || 'Ошибка загрузки тестовых данных');
}

window.openReviewModal = () => {
    if (!isDbReady) return;
    document.getElementById('review-modal').classList.remove('hidden');
    formMessage.classList.add('hidden'); // Скрыть сообщения при открытии
};

window.closeReviewModal = () => {
    document.getElementById('review-modal').classList.add('hidden');
    // Сброс формы и рейтинга
    document.getElementById('review-form').reset();
    document.getElementById('rating-value').value = 0;
    updateStarInput(0);
};

// --- Логика Рейтинга Звезд (Ввод) ---

function setupStarInput() {
    const container = document.getElementById('star-rating-input');
    const ratingInput = document.getElementById('rating-value');

    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('span');
        // Используем text-gray-300 как дефолтный цвет для незаполненных звезд
        star.innerHTML = `<svg class="w-8 h-8 cursor-pointer text-gray-300 transition duration-150 fill-current" viewBox="0 0 24 24"><path d="M12 2l3.09 6.31 6.91.87-5 4.88 1.18 6.87L12 18.06l-6.18 3.24 1.18-6.87-5-4.88 6.91-.87L12 2z"/></svg>`;
        star.dataset.rating = i;

        star.addEventListener('click', () => {
            ratingInput.value = i;
            updateStarInput(i);
        });

        star.addEventListener('mouseover', () => {
            updateStarInput(i); // При наведении, звезды заполняются до текущей
        });

        star.addEventListener('mouseout', () => {
            updateStarInput(parseInt(ratingInput.value)); // При уходе, возвращается к выбранному рейтингу
        });

        container.appendChild(star);
    }
}

function updateStarInput(rating) {
    const stars = document.getElementById('star-rating-input').children;
    
    // ИЗМЕНИТЬ ЭТУ СТРОКУ: Добавьте 'text-' для корректной работы с кастомным цветом Tailwind
    const targetColorClass = 'text-star-color'; // <-- ИЗМЕНЕНИЕ ЗДЕСЬ
    
    const defaultColorClass = 'text-gray-300'; 

    for (let i = 0; i < stars.length; i++) {
        const starSvg = stars[i].querySelector('svg');
        const starRating = i + 1;

        if (starRating <= rating) {
            // Звезда должна быть ЖЁЛТОЙ
            starSvg.classList.add(targetColorClass);
            starSvg.classList.remove(defaultColorClass);
        } else {
            // Звезда должна быть СЕРОЙ
            starSvg.classList.remove(targetColorClass);
            starSvg.classList.add(defaultColorClass);
        }
    }
}

// --- Логика Mock Data ---

function renderReviews() {
    const reviewsGrid = document.getElementById('reviews-grid');
    const ratingContainer = document.getElementById('average-rating-container');
    const reviewCountP = document.getElementById('review-count');

    const currentLoadingMessage = document.getElementById('loading-message');
    if (currentLoadingMessage) {
        currentLoadingMessage.remove();
    }

    let totalRating = 0;
    let reviewCount = currentReviews.length;

    currentReviews.forEach(review => {
        if (typeof review.rating === 'number' && !isNaN(review.rating)) {
            totalRating += review.rating;
        }
    });

    // Сортировка отзывов по времени (новые сверху)
    currentReviews.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    reviewsGrid.innerHTML = ''; // Очищаем сетку

    // Обновление статистики
    const avgRating = reviewCount > 0 ? (totalRating / reviewCount).toFixed(1) : '0.0';

    // Обновление звезд среднего рейтинга
    ratingContainer.innerHTML = generateStarsHtml(parseFloat(avgRating)) +
                                `<span id="average-rating" class="text-4xl font-bold text-grey-dark ml-2">${avgRating}</span>`;
    reviewCountP.textContent = `Средний рейтинг из ${reviewCount} отзывов`;

    if (reviewCount === 0) {
        reviewsGrid.innerHTML = '<p class="col-span-full text-center text-gray-500">Отзывов пока нет. Будьте первыми!</p>';
    } else {
        currentReviews.forEach(review => {
            reviewsGrid.innerHTML += createReviewCard(review);
        });
    }
}

// Имитация инициализации
function initMockData() {
    setDbStatus(true);
    renderReviews();
}

// --- Логика обработки формы (имитация сохранения) ---

document.getElementById('review-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!isDbReady) return;

    const form = e.target;
    const submitButton = document.getElementById('submit-review-btn');
    submitButton.disabled = true;
    submitButton.textContent = 'Отправка...';
    formMessage.classList.add('hidden');

    try {
        const ratingValue = parseInt(form['rating-value'].value);
        if (ratingValue === 0) {
            displayMessage("Пожалуйста, выберите оценку (от 1 до 5)!");
            submitButton.disabled = false;
            submitButton.textContent = 'Отправить отзыв';
            return;
        }

        const newReview = {
            username: form['user-name'].value || 'Аноним',
            city: form['user-city'].value || 'Не указан',
            product: form['product-name'].value,
            comment: form['review-comment'].value,
            rating: ratingValue,
            timestamp: new Date() // Текущее время
        };

        // Имитация сетевой задержки (вместо вызова addDoc)
        await new Promise(resolve => setTimeout(resolve, 800));

        // Добавление нового отзыва в список и его перерисовка
        currentReviews.push(newReview);
        renderReviews();

        displayMessage("Отзыв успешно отправлен! Спасибо!", 'success');
        // Закрываем модальное окно
        setTimeout(closeReviewModal, 1500);

    } catch (error) {
        // Это должно произойти, только если есть ошибка в JS
        console.error("Ошибка при добавлении отзыва:", error);
        displayMessage("Не удалось отправить отзыв (имитация ошибки).");
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Отправить отзыв';
    }
});

// Запуск инициализации при загрузке окна
window.addEventListener('load', () => {
    initMockData();
    setupStarInput();
});
