<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const { user, apiCall, isAuthenticated, getProfile } = useAuth();
const router = useRouter();

const loading = ref(true);
const saving = ref(false);
const error = ref('');
const success = ref('');

// Form data
const formData = ref({
  username: '',
  displayName: '',
  bio: '',
  theme: 'default',
});

// Links management
const links = ref<any[]>([]);
const linkForm = ref({
  title: '',
  url: '',
  icon: '',
});
const addingLink = ref(false);

onMounted(async () => {
  if (!isAuthenticated.value) {
    router.push('/login');
    return;
  }

  try {
    await getProfile();

    // Load profile data
    if (user.value?.profile) {
      formData.value = {
        username: user.value.profile.username || '',
        displayName: user.value.profile.displayName || '',
        bio: user.value.profile.bio || '',
        theme: user.value.profile.theme || 'default',
      };
    }

    // Load links
    const linksData = await apiCall('/links');
    links.value = linksData;
  } catch (error: any) {
    console.error('Error loading data:', error);
  } finally {
    loading.value = false;
  }
});

const saveProfile = async () => {
  if (saving.value) return;

  saving.value = true;
  error.value = '';
  success.value = '';

  try {
    await apiCall('/profile', {
      method: 'POST',
      body: JSON.stringify(formData.value),
    });

    success.value = 'Профиль успешно сохранен!';
    await getProfile(); // Refresh profile data
  } catch (err: any) {
    error.value = err.message || 'Ошибка сохранения профиля';
  } finally {
    saving.value = false;
  }
};

const addLink = async () => {
  if (addingLink.value || !linkForm.value.title || !linkForm.value.url) return;

  addingLink.value = true;

  try {
    const newLink = await apiCall('/links', {
      method: 'POST',
      body: JSON.stringify(linkForm.value),
    });

    links.value.push(newLink);
    linkForm.value = { title: '', url: '', icon: '' };
  } catch (err: any) {
    error.value = err.message || 'Ошибка добавления ссылки';
  } finally {
    addingLink.value = false;
  }
};

const removeLink = async (linkId: string) => {
  try {
    await apiCall(`/links/${linkId}`, {
      method: 'DELETE',
    });

    links.value = links.value.filter(link => link.id !== linkId);
  } catch (err: any) {
    error.value = err.message || 'Ошибка удаления ссылки';
  }
};

const themes = [
  { value: 'default', name: 'По умолчанию' },
  { value: 'dark', name: 'Темная' },
  { value: 'colorful', name: 'Яркая' },
  { value: 'minimal', name: 'Минимальная' },
];

const getPublicUrl = () => {
  if (!user.value?.profile?.username && !formData.value.username) return '';
  const username = user.value?.profile?.username || formData.value.username;
  return `${window.location.origin}/${username}`;
};

const isLinkLimitReached = computed(() => {
  return user.value?.subscriptionType === 'FREE' && links.value.length >= 5;
});

const getLinkLimitMessage = () => {
  if (user.value?.subscriptionType === 'FREE') {
    return `Достигнут лимит в 5 ссылок для бесплатного плана (${links.value.length}/5)`;
  }
  return '';
};
</script>

<template>
  <div class="min-h-screen bg-background">
    <!-- Navigation -->
    <nav class="border-b bg-white">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center">
            <router-link to="/dashboard" class="text-xl font-semibold">
              ← Назад к дашборду
            </router-link>
          </div>
          <div class="flex items-center space-x-4">
            <span class="text-sm text-muted-foreground">
              {{ user?.email }}
            </span>
          </div>
        </div>
      </div>
    </nav>

    <div v-if="loading" class="flex justify-center items-center h-64">
      <div class="text-center">Загрузка...</div>
    </div>

    <main v-else class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="mb-8">
        <h1 class="text-3xl font-bold mb-2">Редактирование профиля</h1>
        <p class="text-muted-foreground">
          Настройте свою BIO-страницу и управляйте ссылками
        </p>
      </div>

      <!-- Alerts -->
      <div v-if="error" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
        <div class="text-red-800">{{ error }}</div>
      </div>

      <div v-if="success" class="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
        <div class="text-green-800">{{ success }}</div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- Profile Settings -->
        <Card>
          <CardHeader>
            <CardTitle>Основные настройки</CardTitle>
            <CardDescription>
              Настройте основную информацию о своем профиле
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="space-y-2">
              <Label for="username">Username (обязательно)</Label>
              <Input
                id="username"
                v-model="formData.username"
                placeholder="myusername"
                :disabled="saving"
              />
              <p class="text-sm text-muted-foreground">
                Это будет ваш уникальный адрес: {{ getPublicUrl() }}
              </p>
            </div>

            <div class="space-y-2">
              <Label for="displayName">Отображаемое имя</Label>
              <Input
                id="displayName"
                v-model="formData.displayName"
                placeholder="Ваше имя"
                :disabled="saving"
              />
            </div>

            <div class="space-y-2">
              <Label for="bio">О себе</Label>
              <textarea
                id="bio"
                v-model="formData.bio"
                class="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Расскажите о себе..."
                :disabled="saving"
                rows="3"
              />
            </div>

            <div class="space-y-2">
              <Label for="theme">Тема оформления</Label>
              <select
                id="theme"
                v-model="formData.theme"
                class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="saving"
              >
                <option v-for="theme in themes" :key="theme.value" :value="theme.value">
                  {{ theme.name }}
                </option>
              </select>
            </div>

            <Button @click="saveProfile" :disabled="saving || !formData.username" class="w-full">
              {{ saving ? 'Сохранение...' : 'Сохранить профиль' }}
            </Button>
          </CardContent>
        </Card>

        <!-- Links Management -->
        <Card>
          <CardHeader>
            <CardTitle>Управление ссылками</CardTitle>
            <CardDescription>
              Добавляйте и управляйте ссылками на своей BIO-странице
              <span v-if="user?.subscriptionType === 'FREE'" class="block text-orange-600 mt-1">
                На бесплатном плане доступно максимум 5 ссылок
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <!-- Add Link Form -->
            <div class="space-y-4 mb-6 p-4 bg-muted rounded-lg">
              <h4 class="font-medium">Добавить новую ссылку</h4>

              <div class="space-y-2">
                <Label for="linkTitle">Название ссылки</Label>
                <Input
                  id="linkTitle"
                  v-model="linkForm.title"
                  placeholder="Мой Instagram"
                  :disabled="addingLink"
                />
              </div>

              <div class="space-y-2">
                <Label for="linkUrl">URL</Label>
                <Input
                  id="linkUrl"
                  v-model="linkForm.url"
                  placeholder="https://instagram.com/myusername"
                  :disabled="addingLink"
                />
              </div>

              <div class="space-y-2">
                <Label for="linkIcon">Иконка (необязательно)</Label>
                <Input
                  id="linkIcon"
                  v-model="linkForm.icon"
                  placeholder="instagram"
                  :disabled="addingLink"
                />
              </div>

              <!-- Limit Warning -->
              <div v-if="isLinkLimitReached" class="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                <div class="flex items-center text-orange-800">
                  <svg class="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
                  </svg>
                  <span class="text-sm">{{ getLinkLimitMessage() }}</span>
                </div>
                <router-link to="/subscription" class="text-sm text-orange-600 underline mt-2 block">
                  Обновить план для добавления большего количества ссылок
                </router-link>
              </div>

              <Button
                @click="addLink"
                :disabled="addingLink || !linkForm.title || !linkForm.url || isLinkLimitReached"
                class="w-full"
              >
                {{
                  addingLink ? 'Добавление...' :
                  isLinkLimitReached ? 'Достигнут лимит ссылок' :
                  'Добавить ссылку'
                }}
              </Button>
            </div>

            <!-- Links List -->
            <div class="space-y-3">
              <h4 class="font-medium">Ваши ссылки ({{ links.length }})</h4>

              <div v-if="links.length === 0" class="text-center text-muted-foreground py-8">
                У вас пока нет ссылок. Добавьте первую ссылку выше.
              </div>

              <div
                v-for="link in links"
                :key="link.id"
                class="flex items-center justify-between p-3 border rounded-lg"
              >
                <div class="flex-1">
                  <div class="font-medium">{{ link.title }}</div>
                  <div class="text-sm text-muted-foreground">{{ link.url }}</div>
                  <div class="text-xs text-muted-foreground mt-1">
                    Переходов: {{ link.clicks }}
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  @click="removeLink(link.id)"
                  class="ml-4 text-red-600 hover:text-red-700"
                >
                  Удалить
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Public Link Preview -->
      <Card v-if="user?.profile?.username || formData.username" class="mt-8">
        <CardHeader>
          <CardTitle>Ваша публичная страница</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="flex items-center justify-between">
            <div>
              <p class="font-medium">{{ getPublicUrl() }}</p>
              <p class="text-sm text-muted-foreground">
                Поделитесь этой ссылкой с другими
              </p>
            </div>
            <Button
              variant="outline"
              @click="window.open(getPublicUrl(), '_blank')"
            >
              Открыть
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  </div>
</template>