document.addEventListener('DOMContentLoaded', () => {
            const form = document.getElementById('contactForm');
            const successMessage = document.getElementById('successMessage');

            if (form) {
                form.addEventListener('submit', function(event) {
                    // Отменяем стандартное действие формы (отправку на сервер)
                    event.preventDefault();

                    // Проверка валидации браузером (если поля required не заполнены)
                    if (!form.checkValidity()) {
                        // Если форма невалидна, браузер сам покажет стандартные сообщения
                        return;
                    }

                    // Симулируем отправку запроса с небольшой задержкой (для реалистичности)
                    console.log("Симуляция отправки запроса...");
                    
                    setTimeout(() => {
                        // Показываем сообщение об успехе
                        successMessage.classList.remove('hidden');

                        // Очищаем поля формы после успешной "отправки"
                        form.reset();

                        // Скрываем сообщение через 5 секунд
                        setTimeout(() => {
                            successMessage.classList.add('hidden');
                        }, 5000);

                    }, 700); // 700ms задержка
                });
            }
        });