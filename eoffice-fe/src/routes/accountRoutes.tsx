import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ChangePasswordPage from '../pages/account/ChangePasswordPage'
import ProfilePage from '../pages/account/ProfilePage'
import { ROUTES } from '../constants/routes'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import type { TokenUser } from '../api/types'

export function ProfileRoute() {
  const user = useAuthStore((state) => state.user)
  const [profile, setProfile] = useState(user)
  const navigate = useNavigate()

  useEffect(() => {
    if (user) setProfile(user)
  }, [user])

  useEffect(() => {
    authApi
      .me()
      .then((response) => {
        const freshUser = (response.data?.data || response.data) as unknown as TokenUser
        if (freshUser) {
          setProfile(freshUser)
          useAuthStore.getState().setUser(freshUser)
        }
      })
      .catch(() => setProfile(user))
  }, [user])
  return profile ? <ProfilePage user={profile} onChangePassword={() => navigate(ROUTES.changePassword)} /> : null
}

export function ChangePasswordRoute() {
  const user = useAuthStore((state) => state.user)
  return user ? <ChangePasswordPage user={user} /> : null
}