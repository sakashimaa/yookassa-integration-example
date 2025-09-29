<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useAuth } from "@/composables/useAuth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Plan {
  type: string;
  name: string;
  price: number;
  features: string[];
}

const {
  user,
  apiCall,
  isAuthenticated,
  pendingPaymentId,
  setPendingPaymentId,
  checkPendingPaymentStatus,
} = useAuth();
const router = useRouter();
const plans = ref<Plan[]>([]);
const loading = ref(true);
const purchaseLoading = ref<string | null>(null);

onMounted(async () => {
  if (!isAuthenticated.value) {
    router.push("/login");
    return;
  }

  try {
    const plansData = await apiCall("/subscriptions/plans");
    plans.value = plansData;

    // Check if there's a pending payment to verify
    await checkPendingPayment();
  } catch (error) {
    console.error("Error loading plans:", error);
  } finally {
    loading.value = false;
  }
});

const purchaseSubscription = async (subscriptionType: string) => {
  if (purchaseLoading.value) return;

  purchaseLoading.value = subscriptionType;

  try {
    const result = await apiCall("/subscriptions/create-payment", {
      method: "POST",
      body: JSON.stringify({ subscriptionType }),
    });

    if (result.confirmationUrl) {
      // Store payment ID in localStorage to check later
      setPendingPaymentId(result.paymentId);
      window.location.href = result.confirmationUrl;
    }
  } catch (error: any) {
    alert(error.message || "Ошибка создания платежа");
  } finally {
    purchaseLoading.value = null;
  }
};

// Check payment status when returning from payment
const checkPendingPayment = async () => {
  if (!pendingPaymentId.value) return;

  try {
    console.log("Checking payment status for:", pendingPaymentId.value);
    const wasUpdated = await checkPendingPaymentStatus();
    if (wasUpdated) {
      alert("Subscription updated successfully!");
    }
  } catch (error) {
    console.error("Error checking payment:", error);
    // Don't remove payment ID if check failed - try again next time
  }
};

const getCardStyle = (planType: string) => {
  const currentType = user.value?.subscriptionType || "FREE";
  if (planType === currentType) {
    return "border-blue-500 bg-blue-50";
  }
  return "border-gray-200 hover:border-gray-300";
};

const getPlanColor = (planType: string) => {
  switch (planType) {
    case "FREE":
      return "text-gray-600";
    case "PREMIUM":
      return "text-blue-600";
    case "PRO":
      return "text-purple-600";
    case "ULTRA":
      return "text-orange-600";
    default:
      return "text-gray-600";
  }
};

const formatPrice = (price: number) => {
  return price === 0 ? "Бесплатно" : `$${price}/мес`;
};

const isCurrentPlan = (planType: string) => {
  return (user.value?.subscriptionType || "FREE") === planType;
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

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold mb-4">Выберите план подписки</h1>
        <p class="text-muted-foreground">
          Улучшите свою BIO-страницу с дополнительными функциями
        </p>
      </div>

      <div v-if="loading" class="flex justify-center items-center h-64">
        <div class="text-center">Загрузка планов...</div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card
          v-for="plan in plans"
          :key="plan.type"
          :class="[
            'relative transition-all duration-200',
            getCardStyle(plan.type),
          ]"
        >
          <div
            v-if="isCurrentPlan(plan.type)"
            class="absolute -top-3 left-1/2 transform -translate-x-1/2"
          >
            <span
              class="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium"
            >
              Текущий план
            </span>
          </div>

          <CardHeader class="text-center">
            <CardTitle :class="['text-2xl', getPlanColor(plan.type)]">
              {{ plan.name }}
            </CardTitle>
            <div class="text-3xl font-bold mt-2">
              {{ formatPrice(plan.price) }}
            </div>
          </CardHeader>

          <CardContent>
            <ul class="space-y-3 mb-6">
              <li
                v-for="feature in plan.features"
                :key="feature"
                class="flex items-center text-sm"
              >
                <svg
                  class="w-4 h-4 text-green-500 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                {{ feature }}
              </li>
            </ul>

            <Button
              v-if="!isCurrentPlan(plan.type) && plan.price > 0"
              class="w-full"
              :disabled="!!purchaseLoading"
              @click="purchaseSubscription(plan.type)"
            >
              {{
                purchaseLoading === plan.type
                  ? "Создание платежа..."
                  : `Выбрать ${plan.name}`
              }}
            </Button>

            <Button
              v-else-if="isCurrentPlan(plan.type)"
              variant="outline"
              class="w-full"
              disabled
            >
              Активный план
            </Button>

            <Button v-else variant="outline" class="w-full" disabled>
              Текущий план
            </Button>
          </CardContent>
        </Card>
      </div>

      <!-- Current Subscription Info -->
      <div v-if="user" class="mt-12 max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Информация о текущей подписке</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="space-y-4">
              <div class="flex justify-between items-center">
                <span>Тип подписки:</span>
                <div
                  :class="[
                    'px-3 py-1 rounded-full text-sm font-medium',
                    user.subscriptionType === 'FREE'
                      ? 'bg-gray-100 text-gray-800'
                      : user.subscriptionType === 'PREMIUM'
                      ? 'bg-blue-100 text-blue-800'
                      : user.subscriptionType === 'PRO'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-orange-100 text-orange-800',
                  ]"
                >
                  {{
                    plans.find((p) => p.type === user?.subscriptionType)
                      ?.name || user.subscriptionType
                  }}
                </div>
              </div>

              <div
                v-if="user.subscriptionExpiry"
                class="flex justify-between items-center"
              >
                <span>Активна до:</span>
                <span class="font-medium">
                  {{
                    new Date(user.subscriptionExpiry).toLocaleDateString(
                      "ru-RU"
                    )
                  }}
                </span>
              </div>

              <div v-if="pendingPaymentId" class="pt-4 border-t">
                <div class="flex items-center justify-between">
                  <p class="text-sm text-orange-600">
                    Есть необработанный платеж
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    @click="checkPendingPayment"
                  >
                    Проверить статус
                  </Button>
                </div>
              </div>

              <div
                v-if="user.subscriptionType !== 'FREE'"
                class="pt-4 border-t"
              >
                <p class="text-sm text-muted-foreground">
                  Подписка будет автоматически продлена. Для отмены обратитесь в
                  поддержку.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  </div>
</template>
