import { ref, computed } from "vue";
import { useRouter } from "vue-router";

interface User {
  id: string;
  email: string;
  subscriptionType: string;
  subscriptionExpiry?: string;
  profile?: {
    username?: string;
    displayName?: string;
    bio?: string;
    avatar?: string;
    theme?: string;
  };
}

const user = ref<User | null>(null);

const getStorage = (): Storage | null => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch (error) {
    console.warn("localStorage is not available:", error);
    return null;
  }
};

const readStorage = (key: string): string | null => {
  const storage = getStorage();
  if (!storage) return null;

  try {
    return storage.getItem(key);
  } catch (error) {
    console.warn(`Unable to read localStorage key "${key}":`, error);
    return null;
  }
};

const writeStorage = (key: string, value: string | null) => {
  const storage = getStorage();
  if (!storage) return;

  try {
    if (value === null) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, value);
    }
  } catch (error) {
    console.warn(`Unable to write localStorage key "${key}":`, error);
  }
};

const token = ref<string | null>(readStorage("token"));
const pendingPaymentIdState = ref<string | null>(readStorage("pendingPaymentId"));

export const useAuth = () => {
  const router = useRouter();

  const isAuthenticated = computed(() => !!token.value);

  const API_BASE = "http://localhost:3001/api";

  const setPendingPaymentId = (paymentId: string | null) => {
    pendingPaymentIdState.value = paymentId;
    writeStorage("pendingPaymentId", paymentId);
  };

  const refreshPendingPaymentId = () => {
    pendingPaymentIdState.value = readStorage("pendingPaymentId");
    return pendingPaymentIdState.value;
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "�?�?��+��� �?�:�?�?��");
      }

      const data = await response.json();
      token.value = data.token;
      user.value = data;

      writeStorage("token", data.token);
      return data;
    } catch (error) {
      throw error;
    }
  };

  const register = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "�?�?��+��� �?��?��?�'�?���Ő��");
      }

      const data = await response.json();
      token.value = data.token;
      user.value = data;

      writeStorage("token", data.token);
      return data;
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    token.value = null;
    user.value = null;
    writeStorage("token", null);
    setPendingPaymentId(null);
    router.push("/");
  };

  const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    };

    if (token.value) {
      headers["Authorization"] = `Bearer ${token.value}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMessage = "�?�?��+��� API";
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } catch (parseError) {
        console.warn("Unable to parse API error response:", parseError);
      }
      throw new Error(errorMessage);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  };

  const getProfile = async () => {
    if (!token.value) return null;

    try {
      const profile = await apiCall("/profile");
      user.value = profile;
      return profile;
    } catch (error) {
      console.error("Error fetching profile:", error);
      throw error;
    }
  };

  const checkPendingPaymentStatus = async () => {
    const currentPaymentId = refreshPendingPaymentId();
    if (!currentPaymentId) {
      return false;
    }

    try {
      await apiCall(`/payments/${currentPaymentId}/status`);
      await getProfile();
      setPendingPaymentId(null);
      return true;
    } catch (error) {
      console.error("Error checking pending payment:", error);
      throw error;
    }
  };

  return {
    user: computed(() => user.value),
    isAuthenticated,
    login,
    register,
    logout,
    getProfile,
    apiCall,
    pendingPaymentId: computed(() => pendingPaymentIdState.value),
    setPendingPaymentId,
    refreshPendingPaymentId,
    checkPendingPaymentStatus,
  };
};
