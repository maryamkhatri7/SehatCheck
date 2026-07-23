import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      doctorProfile: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: ({ user, accessToken, refreshToken, doctorProfile }) =>
        set({
          user,
          accessToken,
          refreshToken,
          doctorProfile: doctorProfile || null,
          isAuthenticated: true,
        }),

      setAccessToken: (accessToken) => set({ accessToken }),
      setDoctorProfile: (doctorProfile) => set({ doctorProfile }),

      logout: () =>
        set({
          user: null,
          doctorProfile: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        }),
    }),
    { name: "symptom-checker-auth" }
  )
);
