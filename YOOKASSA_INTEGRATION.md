# Интеграция ЮКассы для подписок

Это руководство описывает полную интеграцию платежной системы ЮКасса для работы с подписками в проекте на Node.js + Express (бэкенд) и Vue.js (фронтенд).

## Что такое вебхуки и зачем они нужны

**Вебхуки (webhooks)** — это механизм уведомлений, при котором ЮКасса автоматически отправляет HTTP-запросы на ваш сервер при изменении статуса платежа. Это необходимо для:

- Получения уведомлений об успешных платежах в режиме реального времени
- Активации подписки пользователя сразу после оплаты
- Обработки различных статусов платежей (ожидание подтверждения, успех, отмена)
- Защиты от потери данных о платежах

## Модели базы данных

### User (Пользователь)
```sql
model User {
  id                 String    @id @default(cuid())
  email              String    @unique
  subscriptionType   String    @default("FREE") // FREE, PREMIUM
  subscriptionExpiry DateTime?
  payments           Payment[]
  // ... другие поля
}
```

### Payment (Платеж)
```sql
model Payment {
  id               String   @id @default(cuid())
  userId           String
  amount           Float
  currency         String   @default("RUB")
  status           String   @default("PENDING") // PENDING, SUCCEEDED, FAILED
  subscriptionType String   // PREMIUM
  yookassaId       String   @unique
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  user User @relation(fields: [userId], references: [id])
}
```

## Настройка личного кабинета ЮКассы

### 1. Регистрация и получение ключей

1. Зарегистрируйтесь на [yookassa.ru](https://yookassa.ru)
2. Создайте магазин в личном кабинете
3. Получите тестовые ключи в разделе "Настройки" → "Ключи API":
   - **Shop ID** (идентификатор магазина)
   - **Secret Key** (секретный ключ)

### 2. Настройка вебхуков

1. В личном кабинете ЮКассы перейдите в "Настройки" → "Уведомления"
2. Добавьте новый HTTP-уведомление:
   - **URL**: `https://your-domain.com/api/yookassa/webhook` (для прода)
   - **URL**: `https://abcd1234.ngrok.io/api/yookassa/webhook` (для разработки)
   - **События**: выберите `payment.waiting_for_capture` и `payment.succeeded`
   - **Формат**: JSON
3. Сохраните настройки

## Локальная разработка с ngrok

### Установка ngrok

```bash
# Через npm
npm install -g ngrok

# Или скачать с официального сайта
# https://ngrok.com/download
```

### Запуск локального туннеля

```bash
# Запустите ваш локальный сервер (например, на порту 3001)
npm run dev

# В другом терминале создайте туннель
ngrok http 3001
```

Вы получите публичный URL вида `https://abcd1234.ngrok.io`, который нужно указать в настройках вебхуков ЮКассы.

### Важные моменты при работе с ngrok

- При каждом перезапуске ngrok генерирует новый URL
- Обновляйте URL вебхука в личном кабинете ЮКассы после перезапуска
- Для стабильной работы рекомендуется платная версия ngrok с фиксированным доменом

## Настройка переменных окружения

Создайте файл `.env` в корне проекта:

```env
# ЮКасса
YOOKASSA_SHOP_ID=your_shop_id_here
YOOKASSA_SECRET_KEY=your_secret_key_here

# Для продакшена используйте боевые ключи
# YOOKASSA_SHOP_ID=prod_shop_id
# YOOKASSA_SECRET_KEY=prod_secret_key
```

## Установка зависимостей

```bash
# Основные зависимости для работы с ЮКассой
npm install axios uuid
```

## Реализация на бэкенде (Node.js + Express)

### 1. Создание платежа

```javascript
// Эндпоинт для создания платежа
app.post('/api/subscriptions/create-payment', authenticateToken, async (req, res) => {
  try {
    const { subscriptionType } = req.body;
    const userId = req.user.id;

    // Определяем стоимость подписки
    const subscriptionPrices = {
      PREMIUM: 1.99 // в рублях
    };

    const amount = subscriptionPrices[subscriptionType];
    if (!amount) {
      return res.status(400).json({ error: 'Invalid subscription type' });
    }

    // Создаем платеж в ЮКассе
    const paymentData = {
      amount: {
        value: amount.toFixed(2),
        currency: 'RUB'
      },
      confirmation: {
        type: 'redirect',
        return_url: `${process.env.FRONTEND_URL}/profile`
      },
      description: `Подписка ${subscriptionType}`,
      metadata: {
        subscriptionType,
        userId
      }
    };

    const response = await axios.post(
      'https://api.yookassa.ru/v3/payments',
      paymentData,
      {
        auth: {
          username: process.env.YOOKASSA_SHOP_ID,
          password: process.env.YOOKASSA_SECRET_KEY
        },
        headers: {
          'Idempotence-Key': uuidv4(),
          'Content-Type': 'application/json'
        }
      }
    );

    const payment = response.data;

    // Сохраняем платеж в базе данных
    const dbPayment = await prisma.payment.create({
      data: {
        userId,
        amount,
        currency: 'RUB',
        status: 'PENDING',
        subscriptionType,
        yookassaId: payment.id
      }
    });

    res.json({
      paymentId: payment.id,
      confirmationUrl: payment.confirmation.confirmation_url
    });
  } catch (error) {
    console.error('Payment creation error:', error);
    res.status(500).json({ error: 'Failed to create payment' });
  }
});
```

### 2. Обработчик вебхуков

```javascript
// Обработчик вебхуков от ЮКассы
app.post(
  '/api/yookassa/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    console.log('Webhook received - raw body:', req.body);

    const body = req.body;
    console.log('Webhook received:', JSON.stringify(body, null, 2));

    const { type, event, object } = body;

    if (type === 'notification' && (event === 'payment.waiting_for_capture' || event === 'payment.succeeded')) {
      try {
        console.log(`Processing ${event} for payment:`, object.id);

        const payment = await prisma.payment.findUnique({
          where: { yookassaId: object.id },
        });

        console.log('Found payment:', payment);

        if (payment) {
          // Обновляем статус платежа
          await prisma.payment.update({
            where: { id: payment.id },
            data: { status: 'SUCCEEDED' },
          });

          // Устанавливаем срок действия подписки (1 месяц)
          const subscriptionExpiry = new Date();
          subscriptionExpiry.setMonth(subscriptionExpiry.getMonth() + 1);

          // Обновляем подписку пользователя
          const updatedUser = await prisma.user.update({
            where: { id: payment.userId },
            data: {
              subscriptionType: payment.subscriptionType,
              subscriptionExpiry,
            },
          });

          console.log('User subscription updated:', {
            userId: updatedUser.id,
            subscriptionType: updatedUser.subscriptionType,
            subscriptionExpiry: updatedUser.subscriptionExpiry,
          });
        } else {
          console.log('Payment not found for yookassaId:', object.id);
        }
      } catch (error) {
        console.error('Webhook processing error:', error);
        return res.status(500).json({ error: 'Internal server error' });
      }
    }

    res.json({ received: true });
  }
);
```

### 3. Проверка статуса платежа

```javascript
// Эндпоинт для проверки статуса платежа
app.get('/api/payments/:paymentId/status', async (req, res) => {
  try {
    const { paymentId } = req.params;

    const response = await axios.get(
      `https://api.yookassa.ru/v3/payments/${paymentId}`,
      {
        auth: {
          username: process.env.YOOKASSA_SHOP_ID,
          password: process.env.YOOKASSA_SECRET_KEY
        }
      }
    );

    const payment = response.data;
    console.log('YooKassa payment status:', payment.status);

    res.json({
      status: payment.status,
      paid: payment.paid
    });
  } catch (error) {
    console.error('Payment status check error:', error);
    res.status(500).json({ error: 'Failed to check payment status' });
  }
});
```

## Реализация на фронтенде (Vue.js)

### 1. Компонент выбора подписки

```vue
<template>
  <div class="subscription-plans">
    <h2>Выберите подписку</h2>

    <div class="plans">
      <div class="plan">
        <h3>FREE</h3>
        <p>Бесплатно</p>
        <button :disabled="currentPlan === 'FREE'">
          {{ currentPlan === 'FREE' ? 'Текущий план' : 'Выбрать' }}
        </button>
      </div>

      <div class="plan premium">
        <h3>PREMIUM</h3>
        <p>1.99 ₽/месяц</p>
        <button
          @click="subscribeToPremium"
          :disabled="isLoading || currentPlan === 'PREMIUM'"
        >
          {{ currentPlan === 'PREMIUM' ? 'Текущий план' : 'Подписаться' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'SubscriptionPlans',
  data() {
    return {
      isLoading: false,
      currentPlan: 'FREE'
    };
  },
  async mounted() {
    await this.loadUserProfile();
  },
  methods: {
    async loadUserProfile() {
      try {
        const response = await axios.get('/api/profile', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });
        this.currentPlan = response.data.user.subscriptionType;
      } catch (error) {
        console.error('Failed to load profile:', error);
      }
    },

    async subscribeToPremium() {
      this.isLoading = true;

      try {
        // Создаем платеж
        const response = await axios.post('/api/subscriptions/create-payment', {
          subscriptionType: 'PREMIUM'
        }, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });

        const { confirmationUrl } = response.data;

        // Перенаправляем пользователя на страницу оплаты
        window.location.href = confirmationUrl;

      } catch (error) {
        console.error('Payment creation failed:', error);
        alert('Ошибка при создании платежа');
      } finally {
        this.isLoading = false;
      }
    }
  }
};
</script>
```

### 2. Проверка статуса подписки

```javascript
// Утилита для проверки статуса подписки
export const checkSubscriptionStatus = (user) => {
  if (!user.subscriptionExpiry || user.subscriptionType === 'FREE') {
    return 'FREE';
  }

  const now = new Date();
  const expiry = new Date(user.subscriptionExpiry);

  return now < expiry ? user.subscriptionType : 'FREE';
};

// Миксин для проверки премиум-функций
export const subscriptionMixin = {
  computed: {
    isPremium() {
      return checkSubscriptionStatus(this.$store.state.user) === 'PREMIUM';
    }
  }
};
```

## Тестирование интеграции

### 1. Локальное тестирование

1. Запустите локальный сервер: `npm run dev`
2. Запустите ngrok: `ngrok http 3001`
3. Обновите URL вебхука в личном кабинете ЮКассы
4. Создайте тестовый платеж через фронтенд
5. Используйте тестовые карты ЮКассы для оплаты

### 2. Тестовые карты ЮКассы

- **Успешная оплата**: 5555 5555 5555 4477
- **Отклоненная оплата**: 5555 5555 5555 4444
- **Срок**: любая будущая дата
- **CVC**: любые 3 цифры

### 3. Мониторинг логов

```bash
# Просмотр логов сервера
tail -f server.log

# Просмотр логов ngrok
ngrok http 3001 --log=stdout
```

## Важные моменты безопасности

1. **Никогда не храните секретные ключи в коде** — используйте переменные окружения
2. **Проверяйте подпись вебхуков** (опционально, но рекомендуется)
3. **Используйте HTTPS** для продакшена
4. **Валидируйте данные** от вебхуков
5. **Логируйте все операции** для отладки

## Переход в продакшен

1. Получите боевые ключи API в личном кабинете ЮКассы
2. Обновите переменные окружения
3. Настройте URL вебхука на ваш продакшн-домен
4. Настройте SSL-сертификат
5. Протестируйте с реальными (небольшими) суммами

## Полезные ссылки

- [Документация API ЮКассы](https://yookassa.ru/developers/api)
- [Примеры интеграции](https://github.com/yoomoney/yookassa-sdk-nodejs)
- [Тестовая среда ЮКассы](https://yookassa.ru/developers/using-api/testing)
- [ngrok документация](https://ngrok.com/docs)

## Troubleshooting

### Часто встречающиеся проблемы

1. **"Failed to parse webhook body"** — проверьте, что не используете `JSON.parse()` для уже распарсенного объекта
2. **"Payment not found"** — убедитесь, что `yookassaId` совпадает в БД и вебхуке
3. **"Webhook не приходят"** — проверьте URL ngrok и настройки в ЮКассе
4. **"Invalid JSON"** — используйте `express.raw()` middleware для вебхуков

### Отладка

```javascript
// Добавьте подробное логирование в обработчик вебхуков
console.log('Webhook received:', {
  type,
  event,
  objectId: object?.id,
  objectStatus: object?.status
});
```

Эта инструкция покрывает все аспекты интеграции ЮКассы для подписок и поможет легко настроить платежную систему в вашем проекте.