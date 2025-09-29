import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import RegisterView from "../views/RegisterView.vue";
import LoginView from "../views/LoginView.vue";
import DashboardView from "../views/DashboardView.vue";
import SubscriptionView from "../views/SubscriptionView.vue";
import ProfileEditView from "../views/ProfileEditView.vue";
import PublicBioView from "../views/PublicBioView.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "home",
      component: HomeView,
    },
    {
      path: "/register",
      name: "register",
      component: RegisterView,
    },
    {
      path: "/login",
      name: "login",
      component: LoginView,
    },
    {
      path: "/dashboard",
      name: "dashboard",
      component: DashboardView,
      meta: { requiresAuth: true },
    },
    {
      path: "/subscription",
      name: "subscription",
      component: SubscriptionView,
      meta: { requiresAuth: true },
    },
    {
      path: "/profile/edit",
      name: "profile-edit",
      component: ProfileEditView,
      meta: { requiresAuth: true },
    },
    {
      path: "/:username",
      name: "public-bio",
      component: PublicBioView,
    },
  ],
});

export default router;
