import { apiRequest } from "./client";
import type { LoginRequest, RegisterRequest, TokenResponse, UserResponse } from "../types/api";

export const authApi = {
  register(payload: RegisterRequest): Promise<UserResponse> {
    return apiRequest<UserResponse>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      { auth: false }
    );
  },

  login(payload: LoginRequest): Promise<TokenResponse> {
    return apiRequest<TokenResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      { auth: false }
    );
  },
};
