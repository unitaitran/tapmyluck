/** localStorage, nhưng trình duyệt trong app chặn bộ nhớ thì coi như trống */
export const store = {
  get<T>(key: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null')
    } catch {
      return null
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Bị chặn hoặc đầy bộ nhớ thì thôi
    }
  },
  drop(key: string) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Như trên
    }
  },
}
