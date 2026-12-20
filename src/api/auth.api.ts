import type z from "zod";
import apiClient from "@/lib/apiClient";
import type { UserRole } from "@/lib/auth";
import type { userRegisterSchema } from "@/validation";

export type { UserRole };

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  metaData?: unknown;
  errorDetails?: unknown;
};

export type AuthTokenData = {
  accessToken: string;
  refreshToken: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: "UNBAN" | "BAN";
  phoneNumber?: string | null;
  address?: string | null;
  image?: string | null;
  technicianProfile?: {
    id: string;
    userName?: string | null;
    bio: string;
    skills: string[];
    experienceYears: number;
    hourlyRate: string | number;
    avgRating?: string | number | null;
    isAvailable: boolean;
    status?: "ACTIVE" | "PENDING" | "INACTIVE";
  } | null;
};

export function userLogin(payload: { email: string; password: string }) {
  return apiClient<ApiEnvelope<AuthTokenData>>("/auth/login", {
    method: "POST",
    body: payload,
  });
}

export type UserRegisterPayload = z.infer<typeof userRegisterSchema>;
export function userRegister(payload: UserRegisterPayload) {
  return apiClient<ApiEnvelope<AuthTokenData>>("/auth/register", {
    method: "POST",
    body: payload,
  });
}

export function userLogout() {
  return apiClient<ApiEnvelope<unknown>>("/auth/logout", { method: "POST" });
}

export function getMe() {
  return apiClient<ApiEnvelope<AuthUser>>("/auth/me");
}
