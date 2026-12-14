import { COLLECTIONS, getCollection, type CollectionKey, type Item } from '~/data/adminSchema'

export type Toast = {
  id: number
  kind: 'success' | 'error' | 'info'
  text: string
  action?: { label: string; run: () => void }
}

type SaveError = { index: number; field: string; message: string; count?: number }

// The confirm dialog is one shared, client-only piece of state.
const confirmState = ref<{
  title: string
  body: string
  confirmLabel: string
  danger: boolean
  resolve: (ok: boolean) => void
} | null>(null)

export function useAdminConfirm() {
  function ask(opts: { title: string; body?: string; confirmLabel?: string; danger?: boolean }) {
    return new Promise<boolean>((resolve) => {
      confirmState.value = {
        title: opts.title,
        body: opts.body ?? '',
        confirmLabel: opts.confirmLabel ?? 'Confirm',
        danger: opts.danger ?? false,
        resolve
      }
    })
  }
  function answer(ok: boolean) {
    confirmState.value?.resolve(ok)
    confirmState.value = null
  }
  return { state: confirmState, ask, answer }
}

let toastId = 0

export function useAdmin() {
  const phase = useState<'loading' | 'login' | 'app'>('admin-phase', () => 'loading')
  const configured = useState('admin-configured', () => true)
  const sessionExpired = useState('admin-expired', () => false)
  const storage = useState<'file' | 'github'>('admin-storage', () => 'file')
  const writable = useState('admin-writable', () => true)
  const isDev = useState('admin-dev', () => false)
  const loaded = useState('admin-loaded', () => false)
  const items = useState<Record<string, Item[]>>('admin-items', () => ({}))
  const original = useState<Record<string, string>>('admin-original', () => ({}))
  const saving = useState<Record<string, boolean>>('admin-saving', () => ({}))
  const toasts = useState<Toast[]>('admin-toasts', () => [])
  /** Set when a save fails on a specific item, so the editor can jump to it. */
  const saveError = useState<(SaveError & { key: string }) | null>('admin-save-error', () => null)

  function errorText(e: unknown, fallback: string) {
    const err = e as { statusMessage?: string; data?: { statusMessage?: string } }
    return err?.data?.statusMessage || err?.statusMessage || fallback
  }

  function toast(kind: Toast['kind'], text: string, action?: Toast['action']) {
    const id = ++toastId
    toasts.value.push({ id, kind, text, action })
    const ttl = action ? 9000 : kind === 'error' ? 7000 : 4000
    setTimeout(() => dismissToast(id), ttl)
  }
  function dismissToast(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  /** $fetch that sends the user back to sign-in if the session has ended. */
  async function api<T>(url: string, opts?: Parameters<typeof $fetch>[1]) {
    try {
      return await ($fetch as any)(url, opts) as T
    } catch (e: any) {
      if ((e?.statusCode === 401 || e?.response?.status === 401) && phase.value === 'app') {
        sessionExpired.value = true
        phase.value = 'login'
      }
      throw e
    }
  }

  const snapshot = (list: Item[]) => JSON.stringify(list)
  const isDirty = (key: string) => (items.value[key] ? snapshot(items.value[key]) !== original.value[key] : false)
  const dirtyKeys = computed(() => COLLECTIONS.filter((c) => isDirty(c.key)).map((c) => c.key))
  const anyDirty = computed(() => dirtyKeys.value.length > 0)

  function applyServerData(collections: Record<string, Item[]>, only?: string) {
    for (const def of COLLECTIONS) {
      if (only && def.key !== only) continue
      const list = collections[def.key] ?? []
      items.value[def.key] = JSON.parse(JSON.stringify(list))
      original.value[def.key] = snapshot(list)
    }
  }

  async function loadAll(only?: string) {
    const res = await api<{ collections: Record<string, Item[]>; storage: 'file' | 'github'; writable: boolean; dev: boolean }>(
      '/api/admin/content'
    )
    applyServerData(res.collections, only)
    storage.value = res.storage
    writable.value = res.writable
    isDev.value = res.dev
    loaded.value = true
  }

  async function init() {
    try {
      const s = await $fetch<{ configured: boolean; authenticated: boolean }>('/api/admin/session')
      configured.value = s.configured
      if (s.authenticated) {
        if (!loaded.value) await loadAll()
        phase.value = 'app'
      } else {
        phase.value = 'login'
      }
    } catch {
      phase.value = 'login'
    }
  }

  async function login(email: string, password: string) {
    await $fetch('/api/admin/login', { method: 'POST', body: { email, password } })
    sessionExpired.value = false
    // After an expired session, keep any edits that were in progress.
    if (!loaded.value) await loadAll()
    phase.value = 'app'
  }

  async function logout() {
    await $fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
    items.value = {}
    original.value = {}
    loaded.value = false
    sessionExpired.value = false
    phase.value = 'login'
  }

  async function save(key: CollectionKey) {
    const def = getCollection(key)!
    saving.value[key] = true
    saveError.value = null
    try {
      const res = await api<{ items: Item[]; storage: 'file' | 'github' }>(`/api/admin/content/${key}`, {
        method: 'PUT',
        body: { items: items.value[key] }
      })
      items.value[key] = JSON.parse(JSON.stringify(res.items))
      original.value[key] = snapshot(res.items)
      storage.value = res.storage
      toast(
        'success',
        res.storage === 'github'
          ? `${def.label} saved to GitHub. The live site updates when it finishes redeploying (usually a minute or two).`
          : `${def.label} saved. Rebuild the site to see it on the public pages.`
      )
      return true
    } catch (e: any) {
      const d = e?.data?.data as SaveError | undefined
      if (d && typeof d.index === 'number') saveError.value = { ...d, key }
      if (e?.statusCode !== 401) toast('error', errorText(e, `Could not save ${def.label.toLowerCase()}.`))
      return false
    } finally {
      saving.value[key] = false
    }
  }

  async function discard(key: CollectionKey) {
    await loadAll(key)
  }

  // --- list edits (all staged in memory until saved) ---
  function insertItem(key: CollectionKey, item: Item, at?: number) {
    const list = items.value[key]
    if (at === undefined) {
      if (getCollection(key)!.addAtTop) list.unshift(item)
      else list.push(item)
    } else list.splice(at, 0, item)
  }
  function replaceItem(key: CollectionKey, index: number, item: Item) {
    items.value[key][index] = item
  }
  function removeItem(key: CollectionKey, index: number) {
    return items.value[key].splice(index, 1)[0]
  }
  function moveItem(key: CollectionKey, index: number, by: number) {
    const list = items.value[key]
    const target = index + by
    if (target < 0 || target >= list.length) return
    const [it] = list.splice(index, 1)
    list.splice(target, 0, it)
  }
  function sortNewest(key: CollectionKey) {
    const def = getCollection(key)!
    if (!def.sortDate) return
    items.value[key] = [...items.value[key]].sort((a, b) => String(b[def.sortDate!] ?? '').localeCompare(String(a[def.sortDate!] ?? '')))
  }

  return {
    phase,
    configured,
    sessionExpired,
    storage,
    writable,
    isDev,
    loaded,
    items,
    saving,
    toasts,
    saveError,
    dirtyKeys,
    anyDirty,
    isDirty,
    errorText,
    toast,
    dismissToast,
    init,
    login,
    logout,
    loadAll,
    save,
    discard,
    insertItem,
    replaceItem,
    removeItem,
    moveItem,
    sortNewest
  }
}
