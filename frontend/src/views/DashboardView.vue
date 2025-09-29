<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const { user, logout, getProfile, isAuthenticated, checkPendingPaymentStatus } = useAuth();
const router = useRouter();
const loading = ref(true);

// Removed duplicate onMounted - see below

const handleLogout = () => {
  logout();
};

const getSubscriptionBadgeColor = (type: string) => {
  switch (type) {
    case 'FREE':
      return 'bg-gray-100 text-gray-800';
    case 'PREMIUM':
      return 'bg-blue-100 text-blue-800';
    case 'PRO':
      return 'bg-purple-100 text-purple-800';
    case 'ULTRA':
      return 'bg-gold-100 text-gold-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getSubscriptionName = (type: string) => {
  switch (type) {
    case 'FREE':
      return 'Бесплатно';
    case 'PREMIUM':
      return 'Premium';
    case 'PRO':
      return 'Pro';
    case 'ULTRA':
      return 'Ultra';
    default:
      return type;
  }
};

// Check for payment success on page load
onMounted(async () => {
  if (!isAuthenticated.value) {
    router.push('/login');
    return;
  }

  try {
    let pendingHandled = false;

    try {
      pendingHandled = await checkPendingPaymentStatus();
    } catch (pendingError) {
      console.error('Error checking pending payment on dashboard:', pendingError);
    }

    if (!pendingHandled) {
      await getProfile();
    }

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('payment') === 'success') {
        // Refresh profile to get updated subscription
        setTimeout(async () => {
          try {
            const processed = await checkPendingPaymentStatus();
            if (!processed) {
              await getProfile();
            }
          } catch (refreshError) {
            console.error('Error refreshing profile after payment success:', refreshError);
          }
        }, 2000); // Wait 2 seconds for webhook to process
      }
    }
  } catch (error) {
    console.error('Error loading profile:', error);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="min-h-screen bg-background">
    <!-- Navigation -->
    <nav class="border-b bg-white">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center">
            <h1 class="text-xl font-semibold">BIO Конструктор</h1>
          </div>
          <div class="flex items-center space-x-4">
            <span class="text-sm text-muted-foreground">
              {{ user?.email }}
            </span>
            <div
              :class="[
                'px-2 py-1 rounded-full text-xs font-medium',
                getSubscriptionBadgeColor(user?.subscriptionType || 'FREE'),
              ]"
            >
              {{ getSubscriptionName(user?.subscriptionType || 'FREE') }}
            </div>
            <Button variant="outline" size="sm" @click="handleLogout">
              Выйти
            </Button>
          </div>
        </div>
      </div>
    </nav>

    <div v-if="loading" class="flex justify-center items-center h-64">
      <div class="text-center">Загрузка...</div>
    </div>

    <main v-else class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Welcome Section -->
      <div class="mb-8">
        <h2 class="text-2xl font-bold mb-2">
          Добро пожаловать{{ user?.profile?.displayName ? `, ${user.profile.displayName}` : '' }}!
        </h2>
        <p class="text-muted-foreground">
          Управляйте своими BIO-страницами и ссылками
        </p>
      </div>

      <!-- Quick Actions -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card class="cursor-pointer hover:shadow-lg transition-shadow" @click="router.push('/profile/edit')">
          <CardHeader class="pb-2">
            <CardTitle class="text-lg">Редактировать профиль</CardTitle>
            <CardDescription>
              Настройте свою BIO-страницу
            </CardDescription>
          </CardHeader>
        </Card>

        <Card class="cursor-pointer hover:shadow-lg transition-shadow" @click="router.push('/links')">
          <CardHeader class="pb-2">
            <CardTitle class="text-lg">Управление ссылками</CardTitle>
            <CardDescription>
              Добавляйте и редактируйте ссылки
            </CardDescription>
          </CardHeader>
        </Card>

        <Card class="cursor-pointer hover:shadow-lg transition-shadow" @click="router.push('/subscription')">
          <CardHeader class="pb-2">
            <CardTitle class="text-lg">Подписка</CardTitle>
            <CardDescription>
              Управляйте подпиской
            </CardDescription>
          </CardHeader>
        </Card>

        <Card class="cursor-pointer hover:shadow-lg transition-shadow" @click="router.push('/analytics')">
          <CardHeader class="pb-2">
            <CardTitle class="text-lg">Аналитика</CardTitle>
            <CardDescription>
              Статистика переходов
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <!-- Profile Status -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Статус профиля</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-2">
              <div class="flex justify-between">
                <span>Username:</span>
                <span class="font-medium">
                  {{ user?.profile?.username || 'Не указан' }}
                </span>
              </div>
              <div class="flex justify-between">
                <span>Публичная страница:</span>
                <span class="font-medium">
                  {{ user?.profile?.isPublic ? 'Активна' : 'Неактивна' }}
                </span>
              </div>
              <div class="flex justify-between">
                <span>Тема:</span>
                <span class="font-medium">
                  {{ user?.profile?.theme || 'По умолчанию' }}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Подписка</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-2">
              <div class="flex justify-between">
                <span>Тип:</span>
                <div
                  :class="[
                    'px-2 py-1 rounded text-xs font-medium',
                    getSubscriptionBadgeColor(user?.subscriptionType || 'FREE'),
                  ]"
                >
                  {{ getSubscriptionName(user?.subscriptionType || 'FREE') }}
                </div>
              </div>
              <div v-if="user?.subscriptionExpiry" class="flex justify-between">
                <span>Активна до:</span>
                <span class="font-medium">
                  {{ new Date(user.subscriptionExpiry).toLocaleDateString('ru-RU') }}
                </span>
              </div>
            </div>

            <Button
              v-if="user?.subscriptionType === 'FREE'"
              class="w-full mt-4"
              @click="router.push('/subscription')"
            >
              Улучшить план
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  </div>
</template>