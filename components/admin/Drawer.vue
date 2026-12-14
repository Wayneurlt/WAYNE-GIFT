<script setup lang="ts">
import { isHttpUrl, toList, validateItem, type CollectionDef, type Item } from '~/data/adminSchema'
import type { Project } from '~/data/projects'

const props = defineProps<{
  def: CollectionDef
  initial: Item
  isNew: boolean
  initialErrors?: Record<string, string>
  /** Returns a message if this item clashes with another one. */
  taken?: (item: Item) => string | null
}>()
const emit = defineEmits<{ close: []; submit: [item: Item] }>()

const confirm = useAdminConfirm()
const draft = reactive<Item>(JSON.parse(JSON.stringify(props.initial)))
const errors = ref<Record<string, string>>({ ...(props.initialErrors ?? {}) })
const startSnapshot = JSON.stringify(draft)
const touched = computed(() => JSON.stringify(draft) !== startSnapshot)
const panel = ref<HTMLElement | null>(null)
let returnFocus: HTMLElement | null = null

const visibleFields = computed(() =>
  props.def.fields.filter((f) => !f.showIf || String(draft[f.showIf.key] ?? '') === f.showIf.equals)
)

// Clear a field's error as soon as it is edited.
watch(draft, () => {
  if (!Object.keys(errors.value).length) return
  const res = validateItem(props.def, draft).errors
  const next: Record<string, string> = {}
  for (const k of Object.keys(errors.value)) if (res[k] || k === props.def.uniqueBy) next[k] = res[k] ?? errors.value[k]
  errors.value = next
})

function focusFirstError() {
  nextTick(() => {
    const first = visibleFields.value.find((f) => errors.value[f.key])
    if (first) panel.value?.querySelector<HTMLElement>(`#f-${first.key}`)?.focus()
  })
}

function submit() {
  const res = validateItem(props.def, draft)
  errors.value = { ...res.errors }
  if (!Object.keys(res.errors).length) {
    const clash = props.taken?.(res.value)
    if (clash && props.def.uniqueBy) errors.value = { [props.def.uniqueBy]: clash }
  }
  if (Object.keys(errors.value).length) return focusFirstError()
  emit('submit', res.value)
}

async function requestClose() {
  if (touched.value) {
    const ok = await confirm.ask({
      title: 'Discard your edits?',
      body: `The changes to this ${props.def.singular} haven't been added to the list.`,
      confirmLabel: 'Discard',
      danger: true
    })
    if (!ok) return
  }
  emit('close')
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && !confirm.state.value) {
    e.preventDefault()
    requestClose()
  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    submit()
  } else if (e.key === 'Tab' && panel.value) {
    // Keep keyboard focus inside the drawer.
    const nodes = [...panel.value.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href]')].filter(
      (n) => !n.hasAttribute('disabled') && n.tabIndex !== -1 && n.offsetParent !== null
    )
    if (!nodes.length) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
}

onMounted(() => {
  returnFocus = document.activeElement as HTMLElement | null
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeydown)
  nextTick(() => {
    const target = Object.keys(errors.value).length
      ? panel.value?.querySelector<HTMLElement>(`#f-${Object.keys(errors.value)[0]}`)
      : panel.value?.querySelector<HTMLElement>('input:not([type=checkbox]), textarea, select')
    target?.focus()
  })
})
onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
  returnFocus?.focus?.()
})

// ---- live preview (projects only) ----
const isProject = props.def.key === 'projects'
const liveUrl = ref<string>(draft.liveUrl ?? '')
const image = ref<string>(draft.image ?? '')
let previewTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => [draft.liveUrl, draft.image],
  () => {
    // Wait for typing to pause so we don't request a screenshot per keystroke.
    clearTimeout(previewTimer)
    previewTimer = setTimeout(() => {
      liveUrl.value = draft.liveUrl ?? ''
      image.value = draft.image ?? ''
    }, 700)
  }
)
onBeforeUnmount(() => clearTimeout(previewTimer))

const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const preview = computed<Project>(() => {
  const img = clean(image.value)
  return {
    title: clean(draft.title) || 'Project title',
    description: clean(draft.description) || 'Your description appears here.',
    category: (draft.category || 'Website') as Project['category'],
    tags: toList(draft.tags, 'tags'),
    role: clean(draft.role) || undefined,
    highlights: toList(draft.highlights, 'lines'),
    liveUrl: isHttpUrl(clean(liveUrl.value)) ? clean(liveUrl.value) : undefined,
    codeUrl: isHttpUrl(clean(draft.codeUrl)) ? clean(draft.codeUrl) : undefined,
    image: img.startsWith('/') || isHttpUrl(img) ? img : undefined,
    featured: !!draft.featured
  }
})
</script>

<template>
  <div class="fixed inset-0 z-50">
    <div class="a-fade-in absolute inset-0 bg-black/60 backdrop-blur-sm" @click="requestClose"></div>

    <section
      ref="panel"
      role="dialog"
      aria-modal="true"
      :aria-label="`${isNew ? 'Add' : 'Edit'} ${def.singular}`"
      class="a-slide-in absolute inset-y-0 right-0 flex w-full flex-col border-l border-navy-lightest bg-navy shadow-2xl shadow-black/60"
      :class="isProject ? 'max-w-5xl' : 'max-w-xl'"
    >
      <header class="flex items-center justify-between gap-4 border-b border-navy-lightest px-6 py-4">
        <div>
          <h2 class="text-base font-semibold text-slate-100">{{ isNew ? 'Add' : 'Edit' }} {{ def.singular }}</h2>
          <p class="mt-0.5 text-xs text-slate-500">Fields marked <span class="text-amber">*</span> are required.</p>
        </div>
        <button type="button" class="a-icon-btn" aria-label="Close" @click="requestClose">
          <AdminIcon name="x" class="h-5 w-5" />
        </button>
      </header>

      <form
        class="flex min-h-0 flex-1 flex-col"
        novalidate
        @submit.prevent="submit"
      >
        <div class="min-h-0 flex-1 overflow-y-auto px-6 py-6" :class="isProject ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8' : ''">
          <div class="grid gap-5 sm:grid-cols-2">
            <div
              v-for="f in visibleFields"
              :id="`wrap-${f.key}`"
              :key="f.key"
              :class="f.half ? '' : 'sm:col-span-2'"
            >
              <AdminField v-model="draft[f.key]" :field="f" :error="errors[f.key]" :id="`f-${f.key}`" />
            </div>
          </div>

          <aside v-if="isProject" class="mt-8 hidden lg:mt-0 lg:block">
            <div class="sticky top-0">
              <p class="a-label">Live preview</p>
              <ProjectCard :project="preview" :index="0" class="pointer-events-none" />
              <p class="mt-3 text-xs leading-relaxed text-slate-500">
                This is how the card will look on the site. Screenshots can take a few seconds to appear.
              </p>
            </div>
          </aside>
        </div>

        <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-navy-lightest bg-navy-light/40 px-6 py-4">
          <p class="hidden text-xs text-slate-500 sm:block">
            Added to your list, not published yet. Press <kbd class="rounded border border-navy-lightest px-1.5 py-0.5 font-mono text-[10px]">Ctrl</kbd> +
            <kbd class="rounded border border-navy-lightest px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd> to confirm.
          </p>
          <div class="ml-auto flex gap-2">
            <button type="button" class="a-btn" @click="requestClose">Cancel</button>
            <button type="submit" class="a-btn a-btn-primary">
              <AdminIcon name="check" class="h-4 w-4" />
              {{ isNew ? `Add ${def.singular}` : 'Update' }}
            </button>
          </div>
        </footer>
      </form>
    </section>
  </div>
</template>
