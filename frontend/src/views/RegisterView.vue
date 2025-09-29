<script setup lang="ts">
import { ref } from 'vue';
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

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

const { register } = useAuth();
const router = useRouter();

async function handleRegister() {
  if (loading.value) return;

  loading.value = true;
  error.value = '';

  try {
    await register(email.value, password.value);
    router.push('/dashboard');
  } catch (err: any) {
    error.value = err.message || 'Произошла ошибка';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="w-full h-screen flex justify-center items-center bg-muted">
    <Card class="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle class="text-2xl"> Регистрация </CardTitle>
        <CardDescription>
          Введите свой email и пароль для создания аккаунта
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form @submit.prevent="handleRegister" class="grid gap-4">
          <div v-if="error" class="text-red-500 text-sm">
            {{ error }}
          </div>

          <div class="grid gap-2">
            <Label for="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              required
              v-model="email"
              :disabled="loading"
            />
          </div>

          <div class="grid gap-2">
            <Label for="password">Пароль</Label>
            <Input
              id="password"
              type="password"
              required
              v-model="password"
              :disabled="loading"
            />
          </div>

          <Button type="submit" class="w-full" :disabled="loading">
            {{ loading ? 'Создание...' : 'Создать аккаунт' }}
          </Button>

          <div class="text-center text-sm">
            Уже есть аккаунт?
            <router-link to="/login" class="underline">
              Войти
            </router-link>
          </div>
        </form>
      </CardContent>
    </Card>
  </div>
</template>
