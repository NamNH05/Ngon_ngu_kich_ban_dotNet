import { api } from './axios'
import type {
  BaseResponse,
  CompleteProfileRequest,
  CompleteProfileResponse,
  MeResponse,
} from './types'

export const profileApi = {
  completeProfile: (dto: CompleteProfileRequest) =>
    api.put<BaseResponse<CompleteProfileResponse>>('/profile/me', dto),
  getMyProfile: () =>
    api.get<BaseResponse<MeResponse>>('/auth/me'),
}

export default profileApi
