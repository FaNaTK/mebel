// --- ГЛОБАЛЬНОЕ СОСТОЯНИЕ КОРЗИНЫ ---
        let cart = []; 
        let allProducts = []; // Содержит ссылки на HTML-элементы карточек

        // Переменные для элементов DOM
        let productGrid, toastElement, filterBar;
        let cartList, emptyMessage, totalPriceElement, checkoutButton;
        let sidebar, panel;
        let checkoutModal, checkoutContent, checkoutTotalDisplay, checkoutForm;

        // НОВЫЕ ПЕРЕМЕННЫЕ ДЛЯ МОДАЛЬНОГО ОКНА ПРОДУКТА
        let productModal, productModalContent, closeProductModalBtn;
        let productTitle, productPrice, productDescription, productFeatures, modalAddToCartBtn;
        
        // Категории для кнопок фильтрации
        const filterCategories = ['Все товары', 'Диваны/Кресла', 'Столы/Тумбы', 'Хранение']; 
        let activeFilter = 'Все товары'; 


        // --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---

        // Преобразует цену из атрибута (например, "625000") в число
        const formatPrice = (priceNumber) => {
            // Убеждаемся, что priceNumber - это строка или число, и корректно парсим
            if (typeof priceNumber === 'string') {
                // Если цена пришла из data-атрибута как строка
                // Исключаем все пробелы, если они есть, и преобразуем в целое число
                return parseInt(priceNumber.replace(/\s/g, ''));
            } else if (typeof priceNumber === 'number') {
                // Если цена уже хранится как число в объекте cart
                return priceNumber;
            }
            return 0;
        };

        // Форматирует число в строку с валютой "X тг."
        const formatCurrency = (amount) => {
            const formattedAmount = new Intl.NumberFormat('ru-RU', {
                minimumFractionDigits: 0
            }).format(amount);
            return formattedAmount + ' тг.';
        };
        
        const getCartTotalAmount = () => {
            return cart.reduce((total, item) => {
                // Важно: цена в cart хранится уже как число благодаря formatPrice при добавлении в корзину
                const itemPrice = typeof item.price === 'number' ? item.price : formatPrice(item.price);
                return total + (itemPrice * item.quantity);
            }, 0);
        };

        /**
         * Собирает данные всех продуктов из HTML (data-атрибутов)
         */
        function collectProductDataFromHTML() {
            if (!productGrid) return [];
            return Array.from(productGrid.querySelectorAll('.product-card')).map(card => {
                // Если image не указан в data-image, пробуем взять его из src тега img
                const imageUrl = card.dataset.image || card.querySelector('img')?.src || '';
                
                return {
                    id: parseInt(card.dataset.id),
                    name: card.dataset.name,
                    price: formatPrice(card.dataset.price), // Цена как число для расчетов
                    priceDisplay: formatCurrency(formatPrice(card.dataset.price)), // Цена для отображения
                    category: card.dataset.category,
                    imageUrl: imageUrl,
                    description: card.dataset.description, 
                    features: card.dataset.features 
                };
            });
        }


        // --- УВЕДОМЛЕНИЯ ---

        function showToast(productName) {
            if (toastElement) {
                toastElement.style.backgroundColor = '#10B981'; 
                toastElement.textContent = `✅ «${productName}» добавлен в корзину!`;
                toastElement.classList.add('show');
                
                setTimeout(() => {
                    toastElement.classList.remove('show');
                }, 3000);
            }
        }

        function showOrderConfirmationToast(message) {
            if (toastElement) {
                // Используем цвет, похожий на цвет кнопки (коричневый)
                toastElement.style.backgroundColor = '#6d4c41'; 

                toastElement.textContent = `🎉 ${message}`;
                toastElement.classList.add('show');
                
                setTimeout(() => {
                    toastElement.classList.remove('show');
                }, 5000);
            }
        }

        // --- ЛОГИКА ФИЛЬТРАЦИИ И РЕНДЕРИНГА ПРОДУКТОВ ---

        /**
         * Рендерит кнопки фильтров и прикрепляет к ним обработчики.
         */
        function renderFilterButtons() {
            if (!filterBar) return;
            filterBar.innerHTML = ''; 
            
            // Получаем все уникальные категории из HTML
            const uniqueCategories = [...new Set(allProducts.map(p => p.category))];
            const categories = ['Все товары', ...uniqueCategories].filter(Boolean); // Убедимся, что нет пустых

            categories.forEach(category => {
                const button = document.createElement('button');
                button.textContent = category;
                button.setAttribute('data-category', category);
                button.className = 'filter-btn px-4 py-2 border rounded-full text-sm font-medium transition-all duration-200 ' +
                                    'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-[#8B4543]';
                
                button.addEventListener('click', () => filterProducts(category));
                filterBar.appendChild(button);
            });
            
            updateFilterButtons();
        }

        /**
         * Обновляет визуальное состояние кнопок фильтров, выделяя активный.
         */
        function updateFilterButtons() {
            if (!filterBar) return;
            filterBar.querySelectorAll('.filter-btn').forEach(button => {
                if (button.getAttribute('data-category') === activeFilter) {
                    button.classList.add('filter-active');
                } else {
                    button.classList.remove('filter-active');
                }
            });
        }
        
        /**
         * Фильтрует продукты по выбранной категории, скрывая/показывая HTML-карточки.
         * @param {string} category - Выбранная категория фильтра.
         */
        function filterProducts(category) {
            activeFilter = category;
            
            productGrid.querySelectorAll('.product-card').forEach(card => {
                const cardCategory = card.dataset.category;
                
                if (category === 'Все товары' || cardCategory === category) {
                    card.classList.remove('hidden');
                } else {
                    card.classList.add('hidden');
                }
            });
            
            updateFilterButtons();
        }

        // --- ЛОГИКА КОРЗИНЫ (CART LOGIC) ---
        
        function saveAndRenderCart() {
            renderCart();
            updateCartCount();
        }

        function updateCartCount() {
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
            const countElement = document.getElementById('cart-item-count');
            
            if (countElement) {
                countElement.textContent = totalItems;
                if (totalItems > 0) {
                    countElement.classList.remove('hidden');
                    if (checkoutButton) checkoutButton.disabled = false;
                } else {
                    countElement.classList.add('hidden');
                    if (checkoutButton) checkoutButton.disabled = true; 
                }
            }
        }
        
        function renderCart() {
            if (!cartList || !emptyMessage || !totalPriceElement) return;

            const total = getCartTotalAmount();
            cartList.innerHTML = ''; 

            if (cart.length === 0) {
                emptyMessage.classList.remove('hidden'); 
            } else {
                emptyMessage.classList.add('hidden');
                
                cart.forEach(item => {
                    const itemPrice = typeof item.price === 'number' ? item.price : formatPrice(item.price);
                    const subtotal = itemPrice * item.quantity;

                    const listItem = document.createElement('li');
                    listItem.className = 'py-4 flex';
                    listItem.innerHTML = `
                        <div class="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border">
                            <img src="${item.imageUrl}" alt="Изображение товара ${item.name}" class="w-full h-full object-cover">
                        </div>
                        <div class="ml-4 flex-1 flex flex-col">
                            <div>
                                <div class="flex justify-between text-base font-medium text-gray-900">
                                    <h3>${item.name}</h3>
                                    <p class="ml-4">${formatCurrency(subtotal)}</p>
                                </div>
                            </div>
                            <div class="flex flex-1 items-end justify-between text-sm pt-2">
                                <div class="inline-flex items-center space-x-2 border border-gray-200 rounded-lg p-1">
                                    <button data-id="${item.id}" data-action="decrease" class="cart-quantity-btn w-6 h-6 flex items-center justify-center text-gray-700 hover:text-gray-900 rounded-md transition-colors hover:bg-gray-100">
                                        <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4" /></svg>
                                    </button>
                                    <span class="font-medium text-center min-w-[1.5rem]">${item.quantity}</span>
                                    <button data-id="${item.id}" data-action="increase" class="cart-quantity-btn w-6 h-6 flex items-center justify-center text-gray-700 hover:text-gray-900 rounded-md transition-colors hover:bg-gray-100">
                                        <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" /></svg>
                                    </button>
                                </div>
                                
                                <button data-id="${item.id}" data-action="remove" class="cart-remove-btn font-medium text-red-600 hover:text-red-500 p-1 rounded-md hover:bg-red-50 transition-colors">
                                    Удалить
                                </button>
                            </div>
                        </div>
                    `;
                    cartList.appendChild(listItem);
                });

                cartList.querySelectorAll('.cart-quantity-btn').forEach(button => {
                    button.addEventListener('click', handleCartControls);
                });
                cartList.querySelectorAll('.cart-remove-btn').forEach(button => {
                    button.addEventListener('click', handleCartControls);
                });
            }

            totalPriceElement.textContent = formatCurrency(total);
            if (checkoutTotalDisplay) {
                checkoutTotalDisplay.textContent = formatCurrency(total);
            }
        }

        function updateQuantity(productId, delta) {
            const itemIndex = cart.findIndex(item => item.id === productId);
            if (itemIndex > -1) {
                cart[itemIndex].quantity += delta;
                if (cart[itemIndex].quantity <= 0) {
                    cart.splice(itemIndex, 1);
                }
            }
            saveAndRenderCart();
        }

        function removeItem(productId) {
            cart = cart.filter(item => item.id !== productId);
            saveAndRenderCart();
        }

        function handleCartControls(event) {
            const button = event.currentTarget;
            const productId = parseInt(button.getAttribute('data-id'));
            const action = button.getAttribute('data-action');

            switch (action) {
                case 'increase':
                    updateQuantity(productId, 1);
                    break;
                case 'decrease':
                    updateQuantity(productId, -1);
                    break;
                case 'remove':
                    removeItem(productId);
                    break;
            }
        }

        function handleAddToCart(event) {
            const button = event.currentTarget;
            const card = button.closest('.product-card');
            if (!card) return;

            const productId = parseInt(card.dataset.id);
            const productName = card.dataset.name;

            // Находим полные данные продукта из нашего JS-массива (который был собран из HTML)
            const productData = allProducts.find(p => p.id === productId);

            const existingItem = cart.find(item => item.id === productId);

            if (existingItem) {
                existingItem.quantity += 1;
            } else if (productData) { 
                // Проверяем, что продукт найден
                cart.push({
                    id: productData.id,
                    name: productData.name,
                    price: productData.price, // Число
                    imageUrl: productData.imageUrl,
                    quantity: 1
                });
            } else {
                console.error("Продукт с ID", productId, "не найден в allProducts.");
                return;
            }

            saveAndRenderCart();
            showToast(productName);
            
            // Если добавлено из модального окна продукта, закрываем его
            if (button.id === 'modal-add-to-cart-btn') {
                closeProductDetails();
            }
        }

        // --- УПРАВЛЕНИЕ SIDEBAR ---

        function openCart() {
            if (!sidebar || !panel) return;
            // Используем 'invisible' для оверлея и 'translate-x-full' для панели (Tailwind)
            sidebar.classList.remove('invisible');
            panel.classList.remove('translate-x-full'); 
            panel.classList.add('translate-x-0'); 

            document.body.style.overflow = 'hidden';
            renderCart();
        }

        function closeCart() {
            if (!sidebar || !panel) return;
            panel.classList.add('translate-x-full');
            panel.classList.remove('translate-x-0');

            // Убедимся, что оверлей скрывается только после завершения анимации
            panel.addEventListener('transitionend', function handler() {
                if (panel.classList.contains('translate-x-full')) {
                    sidebar.classList.add('invisible');
                    document.body.style.overflow = '';
                    panel.removeEventListener('transitionend', handler);
                }
            });
        }

        // --- ЛОГИКА ОФОРМЛЕНИЯ ЗАКАЗА (CHECKOUT LOGIC) ---

        /**
         * Открывает модальное окно оформления заказа.
         */
        function openCheckout() {
            if (cart.length === 0) {
                showOrderConfirmationToast("Корзина пуста. Добавьте товары, чтобы оформить заказ.");
                return;
            }
            closeCart(); // Закрываем корзину
            
            const total = getCartTotalAmount();
            
            if (checkoutTotalDisplay) {
                checkoutTotalDisplay.textContent = formatCurrency(total);
            }
            
            if (checkoutModal) {
                // Показываем оверлей (убираем класс 'invisible')
                checkoutModal.classList.remove('invisible');
                document.body.style.overflow = 'hidden';
            }
        }

        /**
         * Закрывает модальное окно оформления заказа.
         */
        function closeCheckout() {
            if (!checkoutModal) return;
            
            // Скрываем оверлей (добавляем класс 'invisible')
            checkoutModal.classList.add('invisible');
            document.body.style.overflow = '';
            
            // Очищаем ошибки валидации, если они есть
            if (checkoutForm) {
                checkoutForm.querySelectorAll('input, textarea').forEach(input => {
                    input.classList.remove('border-red-500');
                });
            }
        }


        /**
         * Обрабатывает отправку формы оформления заказа.
         */
        function handleCheckoutSubmit(event) {
            event.preventDefault(); 
            
            const form = event.target;
            // Используем ID, которые будут в HTML: checkout-name, checkout-phone, checkout-address
            const requiredFields = ['checkout-name', 'checkout-phone', 'checkout-address'];
            let allValid = true;

            // 1. Валидация полей
            requiredFields.forEach(id => {
                const input = document.getElementById(id);
                if (input) {
                    // Используем trim() для проверки на пустое поле
                    if (!input.value.trim()) {
                        input.classList.add('border-red-500'); // Добавляем класс ошибки
                        allValid = false;
                    } else {
                        input.classList.remove('border-red-500'); // Удаляем класс ошибки
                    }
                }
            });

            if (!allValid) {
                showOrderConfirmationToast("Пожалуйста, заполните все обязательные поля!");
                return;
            }

            // 2. Сбор данных заказа
            const orderData = {
                items: cart.map(item => ({
                    name: item.name,
                    quantity: item.quantity,
                    price: typeof item.price === 'number' ? item.price : formatPrice(item.price) 
                })),
                total: getCartTotalAmount(),
                customer: {
                    name: form.querySelector('#checkout-name')?.value,
                    phone: form.querySelector('#checkout-phone')?.value,
                    email: form.querySelector('#checkout-email')?.value,
                    address: form.querySelector('#checkout-address')?.value
                }
            };
            
            console.log("ОФОРМЛЕН ЗАКАЗ:", orderData);
            
            // 3. Обработка завершения заказа
            cart = []; // Очищаем корзину
            saveAndRenderCart(); // Обновляем UI
            
            closeCheckout(); // Закрываем модальное окно
            
            // 4. Показ сообщения об успехе
            showOrderConfirmationToast("Спасибо! Ваш заказ оформлен и оператор скоро свяжется с вами.");
            
            // 5. Очистка полей формы
            form.reset();
        }

        // --- ЛОГИКА МОДАЛЬНОГО ОКНА ПРОДУКТА ---

        // Эта функция должна быть добавлена ко всем кнопкам "Подробнее"
        function attachEventListeners() {
            document.querySelectorAll('.add-to-cart-btn').forEach(button => {
                button.addEventListener('click', handleAddToCart);
            });
            document.querySelectorAll('.details-btn').forEach(button => {
                button.addEventListener('click', openProductDetails);
            });
            // Если модальное окно продукта присутствует, прикрепляем слушатель к кнопке "В корзину" внутри него
            if (modalAddToCartBtn) {
                modalAddToCartBtn.addEventListener('click', handleAddToCart);
            }
        }

        function openProductDetails(event) {
            const button = event.currentTarget;
            const card = button.closest('.product-card');
            if (!card || !productModal) return;

            const productId = parseInt(card.dataset.id);
            const product = allProducts.find(p => p.id === productId);

            if (!product) {
                console.error("Данные продукта не найдены:", productId);
                return;
            }

            // Заполнение модального окна данными
            document.getElementById('modal-product-image').src = product.imageUrl || '';
            document.getElementById('modal-product-image').alt = product.name;
            productTitle.textContent = product.name;
            productPrice.textContent = formatCurrency(product.price);
            productDescription.textContent = product.description;
            modalAddToCartBtn.setAttribute('data-id', product.id);

            // Заполнение характеристик
            productFeatures.innerHTML = '';
            if (product.features) {
                // Строка "Ключ: Значение, Ключ: Значение"
                product.features.split(',').forEach(featurePair => {
                    const [key, value] = featurePair.split(':').map(s => s.trim());
                    if (key && value) {
                        const featureItem = document.createElement('li');
                        featureItem.className = 'flex justify-between border-b border-gray-100 py-2';
                        featureItem.innerHTML = `
                            <span class="text-gray-600">${key}:</span>
                            <span class="font-medium text-gray-900">${value}</span>
                        `;
                        productFeatures.appendChild(featureItem);
                    }
                });
            }

            // Показ модального окна (убираем класс 'hidden')
            productModal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }

        function closeProductDetails() {
            if (productModal) {
                // Скрываем модальное окно (добавляем класс 'hidden')
                productModal.classList.add('hidden');
                document.body.style.overflow = '';
            }
        }


        // --- ИНИЦИАЛИЗАЦИЯ ---

        function init() {
            // --- 1. ИНИЦИАЛИЗАЦИЯ DOM ---
            productGrid = document.getElementById('product-grid');
            toastElement = document.getElementById('toast-message');
            filterBar = document.getElementById('filter-bar');

            cartList = document.getElementById('cart-list');
            emptyMessage = document.getElementById('cart-empty-message');
            totalPriceElement = document.getElementById('cart-total-price');
            checkoutButton = document.getElementById('checkout-btn');
            
            sidebar = document.getElementById('cart-overlay'); 
            panel = document.getElementById('cart-sidebar'); 
            
            // Инициализация элементов модального окна оформления заказа
            checkoutModal = document.getElementById('checkout-overlay'); 
            checkoutTotalDisplay = document.getElementById('checkout-total-display');
            checkoutForm = document.getElementById('checkout-form');

            // Инициализация элементов модального окна продукта (Важно: productModal - это оверлей)
            productModal = document.getElementById('product-overlay'); 
            closeProductModalBtn = document.getElementById('close-product-modal-btn'); 
            productTitle = document.getElementById('modal-product-title');
            productPrice = document.getElementById('modal-product-price');
            productDescription = document.getElementById('modal-product-description');
            productFeatures = document.getElementById('modal-product-features');
            modalAddToCartBtn = document.getElementById('modal-add-to-cart-btn');

            // --- 2. ИНИЦИАЛИЗАЦИЯ ТОВАРОВ И ФИЛЬТРОВ ---
            allProducts = collectProductDataFromHTML();
            renderFilterButtons(allProducts); 
            filterProducts(activeFilter); 
            attachEventListeners(); 

            // --- 3. НАСТРОЙКА СЛУШАТЕЛЕЙ КОРЗИНЫ/ЗАКАЗА ---
            document.getElementById('open-cart-btn').addEventListener('click', openCart);
            document.getElementById('close-cart-btn').addEventListener('click', closeCart);
            // Закрытие при клике по оверлею корзины
            document.getElementById('cart-overlay').addEventListener('click', (e) => {
                // Важно: проверяем, что клик был именно по оверлею, а не по боковой панели
                if (e.target.id === 'cart-overlay') { 
                    closeCart();
                }
            });
            
            if (checkoutButton) {
                checkoutButton.addEventListener('click', openCheckout); 
            }

            if (checkoutModal) {
                document.getElementById('close-checkout-btn').addEventListener('click', closeCheckout);
                // Закрытие при клике по оверлею оформления заказа
                document.getElementById('checkout-overlay').addEventListener('click', (e) => {
                    if (e.target.id === 'checkout-overlay') { 
                        closeCheckout();
                    }
                });
            }

            if (checkoutForm) {
                checkoutForm.addEventListener('submit', handleCheckoutSubmit);
            }
            
            // СЛУШАТЕЛИ для модального окна продукта
            if (productModal) {
                closeProductModalBtn.addEventListener('click', closeProductDetails);
                // Закрытие при клике по оверлею продукта
                document.getElementById('product-overlay').addEventListener('click', (e) => {
                    if (e.target.id === 'product-overlay') { 
                        closeProductDetails();
                    }
                });
            }

            // Инициализация счетчика корзины
            updateCartCount();
        }

        // Запуск инициализации при загрузке страницы
        document.addEventListener('DOMContentLoaded', init);