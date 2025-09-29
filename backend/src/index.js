const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");
const { YooCheckout } = require("@a2seven/yoo-checkout");
const { generateToken, verifyToken, AuthRequest } = require("./auth");
const {
  checkSubscription,
  requireSubscription,
  SubscriptionRequest,
} = require("./subscription");

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3001;

const yooCheckout = new YooCheckout({
  shopId: process.env.YOOKASSA_SHOP_ID || "",
  secretKey: process.env.YOOKASSA_SECRET_KEY || "",
});

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});

app.get("/api", (req, res) => {
  console.log("Hello world!");
  res.send("Hello from Backend!");
});

app.post("/api/register", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email и пароль обязательны" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    const token = generateToken(user.id);

    res.status(201).json({
      id: user.id,
      email: user.email,
      subscriptionType: user.subscriptionType,
      token,
    });
  } catch (error) {
    console.log(error);
    res
      .status(409)
      .json({ error: "Пользователь с таким email уже существует" });
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email и пароль обязательны" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Неверный email или пароль" });
    }

    const token = generateToken(user.id);

    res.json({
      id: user.id,
      email: user.email,
      subscriptionType: user.subscriptionType,
      subscriptionExpiry: user.subscriptionExpiry,
      token,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.get("/api/profile", verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { profile: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json({
      id: user.id,
      email: user.email,
      subscriptionType: user.subscriptionType,
      subscriptionExpiry: user.subscriptionExpiry,
      profile: user.profile,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.post("/api/profile", verifyToken, async (req, res) => {
  const { username, displayName, bio, theme } = req.body;

  if (!username) {
    return res.status(400).json({ error: "Username обязателен" });
  }

  try {
    const profile = await prisma.profile.upsert({
      where: { userId: req.userId },
      update: {
        username,
        displayName: displayName || null,
        bio: bio || null,
        theme: theme || "default",
      },
      create: {
        userId: req.userId,
        username,
        displayName: displayName || null,
        bio: bio || null,
        theme: theme || "default",
      },
    });

    res.json(profile);
  } catch (error) {
    console.log(error);
    // @ts-ignore
    if (error.code === "P2002") {
      res
        .status(409)
        .json({ error: "Пользователь с таким username уже существует" });
    } else {
      res.status(500).json({ error: "Ошибка сервера" });
    }
  }
});

app.get("/api/links", verifyToken, async (req, res) => {
  try {
    const links = await prisma.link.findMany({
      where: { userId: req.userId },
      orderBy: { order: "asc" },
    });

    res.json(links);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.post("/api/links", verifyToken, checkSubscription, async (req, res) => {
  const { title, url, icon } = req.body;

  if (!title || !url) {
    return res.status(400).json({ error: "Название и URL обязательны" });
  }

  try {
    const existingLinksCount = await prisma.link.count({
      where: { userId: req.userId, isActive: true },
    });

    if (req.userSubscription?.type === "FREE" && existingLinksCount >= 5) {
      return res.status(403).json({
        error: "Бесплатный план позволяет создать максимум 5 ссылок",
        upgradeRequired: true,
      });
    }

    const maxOrder = await prisma.link.aggregate({
      where: { userId: req.userId },
      _max: { order: true },
    });

    const link = await prisma.link.create({
      data: {
        userId: req.userId,
        title,
        url,
        icon: icon || null,
        order: (maxOrder._max.order || 0) + 1,
      },
    });

    res.status(201).json(link);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.get("/api/subscriptions/plans", (req, res) => {
  const plans = [
    {
      type: "FREE",
      name: "Бесплатно",
      price: 0,
      features: [
        "1 BIO-страница",
        "До 5 ссылок",
        "Стандартные темы",
        "Реклама сервиса",
      ],
    },
    {
      type: "PREMIUM",
      name: "Premium",
      price: 1.99,
      features: [
        "Все из Free",
        "Убирается реклама",
        "Премиум-темы",
        "Базовая аналитика",
      ],
    },
    {
      type: "PRO",
      name: "Pro",
      price: 4.99,
      features: [
        "Все из Premium",
        "Свой домен",
        "Детальная аналитика",
        "YouTube видео",
      ],
    },
    {
      type: "ULTRA",
      name: "Ultra",
      price: 9.99,
      features: [
        "Все из Pro",
        "Командный доступ",
        "Google Analytics",
        "Приоритетная поддержка",
      ],
    },
  ];

  res.json(plans);
});

app.post("/api/subscriptions/create-payment", verifyToken, async (req, res) => {
  const { subscriptionType } = req.body;

  const prices = {
    PREMIUM: 1.99,
    PRO: 4.99,
    ULTRA: 9.99,
  };

  // @ts-ignore
  if (!prices[subscriptionType]) {
    return res.status(400).json({ error: "Неверный тип подписки" });
  }

  try {
    const payment = await yooCheckout.createPayment({
      amount: {
        // @ts-ignore
        value: prices[subscriptionType].toFixed(2),
        currency: "RUB",
      },
      confirmation: {
        type: "redirect",
        return_url: `${
          process.env.FRONTEND_URL || "http://localhost:5173"
        }/dashboard?payment=success`,
      },
      metadata: {
        userId: req.userId,
        subscriptionType,
      },
      description: `Подписка ${subscriptionType}`,
    });

    await prisma.payment.create({
      data: {
        userId: req.userId,
        yookassaId: payment.id,
        // @ts-ignore
        amount: prices[subscriptionType],
        subscriptionType,
        status: "PENDING",
      },
    });

    res.json({
      paymentId: payment.id,
      confirmationUrl: payment.confirmation?.confirmation_url,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка создания платежа" });
  }
});

// Debug endpoint to check payment status
app.get("/api/payments/:paymentId/status", verifyToken, async (req, res) => {
  const { paymentId } = req.params;

  try {
    const payment = await prisma.payment.findFirst({
      where: {
        AND: [{ yookassaId: paymentId }, { userId: req.userId }],
      },
      include: {
        user: {
          select: {
            subscriptionType: true,
            subscriptionExpiry: true,
          },
        },
      },
    });

    if (!payment) {
      return res.status(404).json({ error: "Платеж не найден" });
    }

    // Check payment status via YooKassa API
    try {
      const yookassaPayment = await yooCheckout.getPayment(paymentId);
      console.log("YooKassa payment status:", yookassaPayment.status);

      // If payment succeeded but not updated in our DB, update it
      if (
        yookassaPayment.status === "succeeded" &&
        payment.status !== "SUCCEEDED"
      ) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: "SUCCEEDED" },
        });

        const subscriptionExpiry = new Date();
        subscriptionExpiry.setMonth(subscriptionExpiry.getMonth() + 1);

        await prisma.user.update({
          where: { id: payment.userId },
          data: {
            subscriptionType: payment.subscriptionType,
            subscriptionExpiry,
          },
        });

        console.log("Manually updated subscription for user:", payment.userId);
      }
    } catch (yookassaError) {
      console.error("Error checking YooKassa payment:", yookassaError);
    }

    res.json({
      payment: {
        id: payment.id,
        yookassaId: payment.yookassaId,
        status: payment.status,
        subscriptionType: payment.subscriptionType,
        amount: payment.amount,
      },
      user: payment.user,
    });
  } catch (error) {
    console.error("Error checking payment status:", error);
    res.status(500).json({ error: "Ошибка проверки платежа" });
  }
});

app.post(
  "/api/yookassa/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    console.log("Webhook received - raw body:", req.body);

    const body = req.body;
    console.log("Webhook received:", JSON.stringify(body, null, 2));

    const { type, event, object } = body;

    if (type === "notification" && (event === "payment.waiting_for_capture" || event === "payment.succeeded")) {
      try {
        console.log(`Processing ${event} for payment:`, object.id);

        const payment = await prisma.payment.findUnique({
          where: { yookassaId: object.id },
        });

        console.log("Found payment:", payment);

        if (payment) {
          // Update payment status
          await prisma.payment.update({
            where: { id: payment.id },
            data: { status: "SUCCEEDED" },
          });

          const subscriptionExpiry = new Date();
          subscriptionExpiry.setMonth(subscriptionExpiry.getMonth() + 1);

          // Update user subscription
          const updatedUser = await prisma.user.update({
            where: { id: payment.userId },
            data: {
              subscriptionType: payment.subscriptionType,
              subscriptionExpiry,
            },
          });

          console.log("User subscription updated:", {
            userId: updatedUser.id,
            subscriptionType: updatedUser.subscriptionType,
            subscriptionExpiry: updatedUser.subscriptionExpiry,
          });
        } else {
          console.log("Payment not found for yookassaId:", object.id);
        }
      } catch (error) {
        console.error("Webhook processing error:", error);
        return res.status(500).json({ error: "Internal server error" });
      }
    }

    res.json({ received: true });
  }
);

app.get("/api/public/:username", async (req, res) => {
  const { username } = req.params;

  try {
    const profile = await prisma.profile.findUnique({
      where: { username },
      include: {
        user: {
          select: {
            subscriptionType: true,
          },
        },
        // @ts-ignore
        user: {
          include: {
            links: {
              where: { isActive: true },
              orderBy: { order: "asc" },
            },
          },
        },
      },
    });

    if (!profile || !profile.isPublic) {
      return res.status(404).json({ error: "Профиль не найден" });
    }

    res.json({
      profile: {
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        avatar: profile.avatar,
        theme: profile.theme,
        subscriptionType: profile.user.subscriptionType,
      },
      links: profile.user.links,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.post("/api/public/:username/click/:linkId", async (req, res) => {
  const { linkId } = req.params;

  try {
    await prisma.link.update({
      where: { id: linkId },
      data: {
        clicks: { increment: 1 },
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

app.listen(port, () => {
  console.log(`🚀 Server is running on http://localhost:${port}`);
});
