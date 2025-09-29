<template>
  <div class="min-h-screen bg-background">
    <!-- Hero Section -->
    <section class="bg-gradient-to-br from-blue-50 to-indigo-100 py-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center">
          <h1 class="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Создайте свою<br>
            <span class="text-blue-600">BIO-страницу</span>
          </h1>
          <p class="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Соберите все свои ссылки в одном месте. Простой, красивый и функциональный конструктор BIO-страниц.
          </p>
          <div class="space-x-4">
            <router-link
              to="/register"
              class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition duration-200 inline-block"
            >
              Начать бесплатно
            </router-link>
            <router-link
              to="/login"
              class="bg-white hover:bg-gray-50 text-gray-900 font-bold py-3 px-8 rounded-lg border border-gray-300 transition duration-200 inline-block"
            >
              Войти
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section class="py-20 bg-white">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-16">
          <h2 class="text-3xl font-bold text-gray-900 mb-4">
            Почему выбирают нас?
          </h2>
          <p class="text-xl text-gray-600">
            Все необходимые функции для создания идеальной BIO-страницы
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div class="text-center">
            <div class="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <span class="text-2xl">🎨</span>
            </div>
            <h3 class="text-lg font-semibold mb-2">Красивые темы</h3>
            <p class="text-gray-600">Выберите из множества готовых тем оформления</p>
          </div>

          <div class="text-center">
            <div class="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <span class="text-2xl">📱</span>
            </div>
            <h3 class="text-lg font-semibold mb-2">Мобильная версия</h3>
            <p class="text-gray-600">Ваша страница отлично выглядит на всех устройствах</p>
          </div>

          <div class="text-center">
            <div class="bg-purple-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <span class="text-2xl">📊</span>
            </div>
            <h3 class="text-lg font-semibold mb-2">Аналитика</h3>
            <p class="text-gray-600">Отслеживайте клики и эффективность ссылок</p>
          </div>

          <div class="text-center">
            <div class="bg-orange-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <span class="text-2xl">⚡</span>
            </div>
            <h3 class="text-lg font-semibold mb-2">Быстрая настройка</h3>
            <p class="text-gray-600">Создайте страницу за несколько минут</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing Preview -->
    <section class="py-20 bg-gray-50">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center mb-16">
          <h2 class="text-3xl font-bold text-gray-900 mb-4">
            Простые и честные цены
          </h2>
          <p class="text-xl text-gray-600">
            Начните бесплатно, улучшайте по мере роста
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <!-- Free Plan -->
          <div class="bg-white rounded-lg shadow-sm border p-6 text-center">
            <h3 class="text-xl font-bold mb-2">Бесплатно</h3>
            <div class="text-3xl font-bold mb-4">$0<span class="text-lg text-gray-500">/мес</span></div>
            <ul class="space-y-2 text-sm text-gray-600 mb-6">
              <li>✓ 1 BIO-страница</li>
              <li>✓ До 5 ссылок</li>
              <li>✓ Стандартные темы</li>
              <li>• Реклама сервиса</li>
            </ul>
          </div>

          <!-- Premium Plan -->
          <div class="bg-white rounded-lg shadow-sm border p-6 text-center">
            <h3 class="text-xl font-bold mb-2 text-blue-600">Premium</h3>
            <div class="text-3xl font-bold mb-4">$1.99<span class="text-lg text-gray-500">/мес</span></div>
            <ul class="space-y-2 text-sm text-gray-600 mb-6">
              <li>✓ Все из Free</li>
              <li>✓ Без рекламы</li>
              <li>✓ Премиум-темы</li>
              <li>✓ Базовая аналитика</li>
            </ul>
          </div>

          <!-- Pro Plan -->
          <div class="bg-white rounded-lg shadow-sm border-2 border-blue-500 p-6 text-center relative">
            <div class="absolute -top-3 left-1/2 transform -translate-x-1/2">
              <span class="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                Популярный
              </span>
            </div>
            <h3 class="text-xl font-bold mb-2 text-purple-600">Pro</h3>
            <div class="text-3xl font-bold mb-4">$4.99<span class="text-lg text-gray-500">/мес</span></div>
            <ul class="space-y-2 text-sm text-gray-600 mb-6">
              <li>✓ Все из Premium</li>
              <li>✓ Свой домен</li>
              <li>✓ Детальная аналитика</li>
              <li>✓ YouTube видео</li>
            </ul>
          </div>

          <!-- Ultra Plan -->
          <div class="bg-white rounded-lg shadow-sm border p-6 text-center">
            <h3 class="text-xl font-bold mb-2 text-orange-600">Ultra</h3>
            <div class="text-3xl font-bold mb-4">$9.99<span class="text-lg text-gray-500">/мес</span></div>
            <ul class="space-y-2 text-sm text-gray-600 mb-6">
              <li>✓ Все из Pro</li>
              <li>✓ Командный доступ</li>
              <li>✓ Google Analytics</li>
              <li>✓ Приоритетная поддержка</li>
            </ul>
          </div>
        </div>

        <div class="text-center mt-12">
          <router-link
            to="/register"
            class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition duration-200 inline-block"
          >
            Создать аккаунт
          </router-link>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="py-20 bg-blue-600">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 class="text-3xl font-bold text-white mb-4">
          Готовы создать свою BIO-страницу?
        </h2>
        <p class="text-xl text-blue-100 mb-8">
          Присоединяйтесь к тысячам пользователей, которые уже создали свои страницы
        </p>
        <router-link
          to="/register"
          class="bg-white hover:bg-gray-100 text-blue-600 font-bold py-3 px-8 rounded-lg transition duration-200 inline-block"
        >
          Начать прямо сейчас
        </router-link>
      </div>
    </section>
  </div>
</template>
