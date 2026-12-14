<script setup lang="ts">
import { COLLECTIONS, getCollection, type CollectionKey } from '~/data/adminSchema'

type Section = 'overview' | CollectionKey

const admin = useAdmin()
const confirm = useAdminConfirm()

const section = ref<Section>('overview')
const addRequest = ref(0)
const collectionRef = ref<{ focusSearch: () => void } | null>(null)

const nav = computed(() => [
  { key: 'overview' as Section, label: 'Overview', icon: 'grid' },
  ...COLLECTIONS.map((c) => ({ key: c.key as Section, label: c.label, icon: collectionIcon[c.key] }))
])

const currentDef = computed(() => (section.value === 'overview' ? undefined : getCollection(section.value)))
const currentDirty = computed(() => (currentDef.value ? admin.isDirty(currentDef.value.key) : false))
const currentSaving = computed(() => (currentDef.value ? !!admin.saving.value[currentDef.value.key] : false))
const anySaving = computed(() => Object.values(admin.saving.value).some(Boolean))

function go(next: Section) {
  section.value = next
  if (import.meta.client) history.replaceState(null, '', next === 'overview' ? location.pathname : `#${next}`)
  window.scrollTo({ top: 0 })
}

function openAdd(key: CollectionKey) {
  go(key)
  nextTick(() => (addRequest.value += 1))
}

async function saveCurrent() {
  if (currentDef.value && currentDirty.value) await admin.save(currentDef.value.key)
}

async function saveAll() {
  for (const key of [...admin.dirtyKeys.value]) {
    const ok = await admin.save(key)
    if (!ok) {
      go(key)
      return
    }
  }
}

async function discardCurrent() {
  if (!currentDef.value) return
  const ok = await confirm.ask({
    title: `Discard unsaved ${currentDef.value.label.toLowerCase()} changes?`,
    body: 'This reloads the last saved version and removes your edits.',
    confirmLabel: 'Discard changes',
    danger: true
  })
  if (ok) {
    await admin.discard(currentDef.value.key)
    admin.toast('info', `${currentDef.value.label} restored to the last saved version.`)
  }
}

async function signOut() {
  if (admin.anyDirty.value) {
    const ok = await confirm.ask({
      title: 'Sign out with unsaved changes?',
      body: 'Your unsaved edits will be lost.',
      confirmLabel: 'Sign out',
      danger: true
    })
    if (!ok) return
  }
  await admin.logout()
}

// Follow a failed save to the section it belongs to.
watch(
  () => admin.saveError.value,
  (e) => {
    if (e) go(e.key as Section)
  }
)

function onKey(e: KeyboardEvent) {
  const mod = e.metaKey || e.ctrlKey
  if (mod && e.key.toLowerCase() === 's') {
    e.preventDefault()
    if (section.value === 'overview') saveAll()
    else saveCurrent()
    return
  }
  const el = e.target as HTMLElement | null
  const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
  if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
    e.preventDefault()
    collectionRef.value?.focusSearch()
  }
}

function beforeUnload(e: BeforeUnloadEvent) {
  if (admin.anyDirty.value) e.preventDefault()
}

onMounted(() => {
  const hash = location.hash.replace('#', '')
  if (hash && getCollection(hash)) section.value = hash as Section
  window.addEventListener('keydown', onKey)
  window.addEventListener('beforeunload', beforeUnload)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('beforeunload', beforeUnload)
})
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <!-- Top bar -->
    <header class="sticky top-0 z-30 border-b border-navy-lightest bg-navy/90 backdrop-blur">
      <div class="flex items-center gap-3 px-4 py-3 sm:px-6">
        <NuxtLink to="/" class="whitespace-nowrap font-serif text-lg font-semibold tracking-tight text-slate-100">Wayne Gift</NuxtLink>
        <span class="hidden rounded-full border border-navy-lightest px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-widest text-slate-500 sm:inline">Admin</span>

        <span
          class="a-chip ml-1 hidden md:inline-flex"
          :class="admin.storage.value === 'github' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber/30 bg-amber/10 text-amber'"
          :title="admin.storage.value === 'github' ? 'Saves are committed to GitHub' : 'Saves write the data files on this machine'"
        >
          {{ admin.storage.value === 'github' ? 'Saves to GitHub' : 'Saves to local files' }}
        </span>

        <span class="flex-1"></span>

        <span v-if="admin.anyDirty.value" class="hidden items-center gap-1.5 text-xs text-amber sm:flex">
          <span class="h-1.5 w-1.5 rounded-full bg-amber"></span> Unsaved changes
        </span>

        <button
          v-if="currentDef && currentDirty"
          type="button"
          class="a-btn a-btn-sm hidden sm:inline-flex"
          :disabled="currentSaving"
          @click="discardCurrent"
        >
          <AdminIcon name="refresh" class="h-3.5 w-3.5" /> Discard
        </button>

        <button
          v-if="currentDef"
          type="button"
          class="a-btn a-btn-sm"
          :class="currentDirty ? 'a-btn-primary' : ''"
          :disabled="!currentDirty || currentSaving"
          title="Save (Ctrl+S)"
          @click="saveCurrent"
        >
          <AdminIcon :name="currentSaving ? 'spinner' : 'save'" class="h-3.5 w-3.5" />
          {{ currentSaving ? 'Saving…' : currentDirty ? `Save ${currentDef.label.toLowerCase()}` : 'Saved' }}
        </button>
        <button
          v-else-if="admin.anyDirty.value"
          type="button"
          class="a-btn a-btn-sm a-btn-primary"
          :disabled="anySaving"
          title="Save all (Ctrl+S)"
          @click="saveAll"
        >
          <AdminIcon :name="anySaving ? 'spinner' : 'save'" class="h-3.5 w-3.5" /> Save all
        </button>

        <NuxtLink to="/" target="_blank" class="a-icon-btn hidden sm:inline-flex" aria-label="View site" title="View site">
          <AdminIcon name="external" class="h-4 w-4" />
        </NuxtLink>
        <button type="button" class="a-icon-btn" aria-label="Sign out" title="Sign out" @click="signOut">
          <AdminIcon name="logout" class="h-4 w-4" />
        </button>
      </div>

      <!-- Mobile section tabs -->
      <nav class="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden" aria-label="Sections">
        <button
          v-for="n in nav"
          :key="n.key"
          type="button"
          class="a-btn a-btn-sm shrink-0"
          :class="section === n.key ? '!border-amber/50 !bg-amber/10 !text-amber' : ''"
          :aria-current="section === n.key ? 'page' : undefined"
          @click="go(n.key)"
        >
          {{ n.label }}
          <span v-if="n.key !== 'overview' && admin.isDirty(n.key)" class="h-1.5 w-1.5 rounded-full bg-amber"></span>
        </button>
      </nav>
    </header>

    <div class="flex flex-1">
      <!-- Sidebar -->
      <aside class="sticky top-[57px] hidden h-[calc(100vh-57px)] w-60 shrink-0 flex-col border-r border-navy-lightest px-3 py-5 lg:flex">
        <nav class="space-y-1" aria-label="Sections">
          <button
            v-for="n in nav"
            :key="n.key"
            type="button"
            class="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber/40"
            :class="section === n.key ? 'bg-amber/10 text-amber' : 'text-slate-400 hover:bg-navy-light hover:text-slate-100'"
            :aria-current="section === n.key ? 'page' : undefined"
            @click="go(n.key)"
          >
            <AdminIcon :name="n.icon" class="h-4 w-4 shrink-0" />
            <span class="flex-1">{{ n.label }}</span>
            <span v-if="n.key !== 'overview' && admin.isDirty(n.key)" class="h-1.5 w-1.5 rounded-full bg-amber" title="Unsaved changes"></span>
            <span v-else-if="n.key !== 'overview'" class="text-xs tabular-nums text-slate-600">{{ (admin.items.value[n.key] ?? []).length }}</span>
          </button>
        </nav>

        <div class="mt-auto space-y-1 px-1 text-xs text-slate-600">
          <p><kbd class="rounded border border-navy-lightest px-1 font-mono">Ctrl</kbd> + <kbd class="rounded border border-navy-lightest px-1 font-mono">S</kbd> save</p>
          <p><kbd class="rounded border border-navy-lightest px-1 font-mono">/</kbd> search</p>
        </div>
      </aside>

      <!-- Content -->
      <main class="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-10">
        <div class="mx-auto max-w-5xl">
          <AdminOverview v-if="section === 'overview'" @open="go" @add="openAdd" @save-all="saveAll" />
          <AdminCollection v-else-if="currentDef" :key="currentDef.key" ref="collectionRef" :def="currentDef" :add-request="addRequest" />
        </div>
      </main>
    </div>
  </div>
</template>
