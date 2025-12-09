document.addEventListener('DOMContentLoaded', () => {
        // Получаем все элементы <img>, которые находятся внутри #slider-images
        const allImages = document.querySelectorAll('#slider-images .slider-slide');
        const sliderDots = document.getElementById('slider-dots');
        let currentSlide = 0;

        // Если изображений нет, останавливаем выполнение скрипта
        if (allImages.length === 0) {
            console.warn("Слайдер не содержит изображений.");
            return;
        }

        // 1. Создание элементов точек-индикаторов на основе количества изображений
        allImages.forEach((_, index) => {
            const dot = document.createElement('span');
            dot.className = 'w-2 h-2 rounded-full cursor-pointer transition-colors duration-300';
            dot.style.backgroundColor = index === 0 ? '#6D4C41' : '#a1a1aa'; // Активный или неактивный цвет
            dot.setAttribute('data-index', index);
            
            // Добавление обработчика клика для переключения вручную
            dot.addEventListener('click', () => {
                showSlide(index);
                resetAutoSlide(); 
            });
            
            sliderDots.appendChild(dot);
        });

        const allDots = sliderDots.querySelectorAll('span');

        // Функция показа слайда
        function showSlide(index) {
            if (index < 0 || index >= allImages.length) return;

            // Скрытие всех изображений и сброс активных точек
            allImages.forEach(img => img.classList.remove('active'));
            allDots.forEach(dot => dot.style.backgroundColor = '#a1a1aa'); // Серый цвет
            
            // Показ текущего изображения и активация точки
            allImages[index].classList.add('active');
            allDots[index].style.backgroundColor = '#6D4C41'; // Активный цвет
            
            currentSlide = index;
        }

        // Функция автоматического переключения
        function nextSlide() {
            currentSlide = (currentSlide + 1) % allImages.length;
            showSlide(currentSlide);
        }

        // Автоматическое переключение слайдов
        let autoSlideInterval = setInterval(nextSlide, 5000); // Смена каждые 5 секунд

        // Сброс интервала при ручном взаимодействии 
        function resetAutoSlide() {
            clearInterval(autoSlideInterval);
            autoSlideInterval = setInterval(nextSlide, 5000);
        }
    });