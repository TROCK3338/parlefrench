import type { ParleApi } from '../shared/types'

declare global {
  interface Window {
    parle: ParleApi
  }
}

export {}
