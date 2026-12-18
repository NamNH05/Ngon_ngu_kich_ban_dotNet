import { api } from './axios'
import type {
  BaseResponse,
  LoginRequest,
  LoginResponse,
  MeResponse,
  ForgotPasswordRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from './types'

export const authApi = {
  login: (dto: LoginRequest) =>
    api.post<BaseResponse<LoginResponse>>('/auth/login', dto),
  register: (dto: RegisterRequest) =>
    api.post<BaseResponse<LoginResponse>>('/auth/register', dto),
  refresh: () => api.post<BaseResponse<LoginResponse>>('/auth/refresh'),
  logout: () => api.post<BaseResponse<void>>('/auth/logout'),
  me: () => api.get<BaseResponse<MeResponse>>('/auth/me'),
  forgotPassword: (dto: ForgotPasswordRequest) =>
    api.post<BaseResponse<string>>('/auth/forgot-password', dto),
  resetPassword: (dto: ResetPasswordRequest) =>
    api.post<BaseResponse<string>>('/auth/reset-password', dto),
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await authApi.login({ username, password })
  return res.data?.data ?? (res.data as unknown as LoginResponse)
}

export async function logout(): Promise<void> {
  try {
    await authApi.logout()
  } catch {
    // ignore
  }
}

export { profileApi } from './profile.api'
export default authApi

