<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRoute } from "vue-router";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Profile {
  username: string;
  displayName?: string;
  bio?: string;
  avatar?: string;
  theme: string;
  subscriptionType: string;
}

interface Link {
  id: string;
  title: string;
  url: string;
  icon?: string;
  clicks: number;
}

const route = useRoute();
const username = route.params.username as string;

const profile = ref<Profile | null>(null);
const links = ref<Link[]>([]);
const loading = ref(true);
const error = ref("");

const trackClick = async (linkId: string, url: string) => {
  try {
    await fetch(
      `http://localhost:3001/api/public/${username}/click/${linkId}`,
      {
        method: "POST",
      }
    );
  } catch (error) {
    console.error("Error tracking click:", error);
  }

  // Open link regardless of tracking success
  window.open(url, "_blank");
};

const loadProfile = async () => {
  try {
    const response = await fetch(
      `http://localhost:3001/api/public/${username}`
    );

    if (!response.ok) {
      throw new Error("Профиль не найден");
    }

    const data = await response.json();
    profile.value = data.profile;
    links.value = data.links || [];
  } catch (err: any) {
    error.value = err.message || "Ошибка загрузки профиля";
  } finally {
    loading.value = false;
  }
};

const getThemeClasses = (theme: string) => {
  switch (theme) {
    case "dark":
      return "bg-gray-900 text-white";
    case "colorful":
      return "bg-gradient-to-br from-purple-400 via-pink-500 to-red-500 text-white";
    case "minimal":
      return "bg-white text-gray-900 border border-gray-200";
    default:
      return "bg-gray-50 text-gray-900";
  }
};

const getLinkButtonClasses = (theme: string) => {
  switch (theme) {
    case "dark":
      return "bg-gray-800 hover:bg-gray-700 text-white border-gray-700";
    case "colorful":
      return "bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm";
    case "minimal":
      return "bg-white hover:bg-gray-50 text-gray-900 border border-gray-300";
    default:
      return "bg-white hover:bg-gray-100 text-gray-900 border border-gray-300";
  }
};

const shouldShowWatermark = () => {
  return profile.value?.subscriptionType === "FREE";
};

onMounted(() => {
  loadProfile();
});
</script>

<template>
  <div
    :class="[
      'min-h-screen flex flex-col items-center justify-center p-4',
      profile ? getThemeClasses(profile.theme) : 'bg-gray-50',
    ]"
  >
    <div v-if="loading" class="text-center">
      <div
        class="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"
      />
      <p>Загрузка профиля...</p>
    </div>

    <div v-else-if="error" class="text-center">
      <div class="text-6xl mb-4">😔</div>
      <h1 class="text-2xl font-bold mb-2">Профиль не найден</h1>
      <p class="text-muted-foreground">{{ error }}</p>
    </div>

    <div v-else-if="profile" class="w-full max-w-md">
      <!-- Profile Header -->
      <div class="text-center mb-8">
        <div class="mb-4">
          <div
            v-if="profile.avatar"
            class="w-24 h-24 rounded-full mx-auto mb-4 bg-cover bg-center"
            :style="{ backgroundImage: `url(${profile.avatar})` }"
          />
          <div
            v-else
            :class="[
              'w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl font-bold',
              profile.theme === 'dark'
                ? 'bg-gray-700'
                : profile.theme === 'colorful'
                ? 'bg-white/20 backdrop-blur-sm'
                : profile.theme === 'minimal'
                ? 'bg-gray-100'
                : 'bg-white',
            ]"
          >
            {{
              (profile.displayName || profile.username).charAt(0).toUpperCase()
            }}
          </div>
        </div>

        <h1 class="text-2xl font-bold mb-2">
          {{ profile.displayName || `@${profile.username}` }}
        </h1>

        <p v-if="profile.bio" class="text-opacity-80 mb-4">
          {{ profile.bio }}
        </p>
      </div>

      <!-- Links -->
      <div class="space-y-4 mb-8">
        <div v-if="links.length === 0" class="text-center text-opacity-60">
          Пока нет ссылок для отображения
        </div>

        <button
          v-for="link in links"
          :key="link.id"
          @click="trackClick(link.id, link.url)"
          :class="[
            'w-full p-4 rounded-lg transition-all duration-200 flex items-center justify-between group',
            getLinkButtonClasses(profile.theme),
          ]"
        >
          <div class="flex items-center">
            <div v-if="link.icon" class="mr-3 text-lg">
              {{ link.icon }}
            </div>
            <span class="font-medium">{{ link.title }}</span>
          </div>
          <svg
            class="w-5 h-5 transform group-hover:translate-x-1 transition-transform"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M10 6L16 12L10 18"
            />
          </svg>
        </button>
      </div>

      <!-- Watermark for FREE users -->
      <div v-if="shouldShowWatermark()" class="text-center text-sm opacity-60">
        <p>Создано на <a href="/" class="underline">BIO Конструкторе</a></p>
      </div>
    </div>
  </div>
</template>
