const { Request, Response, NextFunction } = require("express");
const { PrismaClient, SubscriptionType } = require("@prisma/client");
const { AuthRequest } = require("./auth");

const prisma = new PrismaClient();

const checkSubscription = async (req, res, next) => {
  if (!req.userId) {
    return res.status(401).json({ error: "Пользователь не авторизован" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { subscriptionType: true, subscriptionExpiry: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    req.userSubscription = {
      type: user.subscriptionType,
      // @ts-ignore
      expiry: user.subscriptionExpiry,
    };

    next();
  } catch (error) {
    return res.status(500).json({ error: "Ошибка проверки подписки" });
  }
};

const requireSubscription = (minLevel) => {
  return (req, res, next) => {
    if (!req.userSubscription) {
      return res.status(401).json({ error: "Подписка не проверена" });
    }

    const subscriptionLevels = {
      FREE: 0,
      PREMIUM: 1,
      PRO: 2,
      ULTRA: 3,
    };

    const userLevel = subscriptionLevels[req.userSubscription.type];
    const requiredLevel = subscriptionLevels[minLevel];

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        error: "Требуется более высокий уровень подписки",
        required: minLevel,
        current: req.userSubscription.type,
      });
    }

    if (
      req.userSubscription.expiry &&
      req.userSubscription.expiry < new Date() &&
      req.userSubscription.type !== "FREE"
    ) {
      return res.status(403).json({ error: "Подписка истекла" });
    }

    next();
  };
};

module.exports = {
  checkSubscription,
  requireSubscription
};
