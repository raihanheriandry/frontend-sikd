import { ref } from 'vue'

const isOpen = ref(false)

export function requestLogout() {
  isOpen.value = true
}

export function closeLogoutConfirm() {
  isOpen.value = false
}

export function useLogoutConfirm() {
  return {
    isOpen,
    requestLogout,
    closeLogoutConfirm,
  }
}
