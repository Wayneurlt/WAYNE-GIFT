<script setup lang="ts">
import { todayISO, type CollectionDef, type Item } from '~/data/adminSchema'

const props = defineProps<{ def: CollectionDef; addRequest?: number }>()

const admin = useAdmin()
const confirm = useAdminConfirm()

const query = ref('')
const filter = ref('')
const boolOnly = ref(false)
const visible = ref(40)
const searchInput = ref<HTMLInputElement | null>(null)

type Editing = { index: number; initial: Item; isNew: boolean; insertAt?: number; errors?: Record<string, string> }
const editing = ref<Editing | null>(null)

const list = computed(() => admin.items.value[props.def.key] ?? [])
const filterField = computed(() => props.def.fields.find((f) => f.key === props.def.filterField))

const rows = computed(() => {
  const q = query.value.trim().toLowerCase()
  return list.value
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (filter.value && item[props.def.filterField!] !== filter.value) return false
      if (boolOnly.value && !item[props.def.boolFilter!.key]) return false
      if (!q) return true
      return props.def.searchKeys.some((k) => {
        const v = item[k]
        return (Array.isArray(v) ? v.join(' ') : String(v ?? '')).toLowerCase().includes(q)
      })
    })
})
const filtering = computed(() => !!query.value.trim() || !!filter.value || boolOnly.value)
watch([query, filter, boolOnly], () => (visible.value = 40))

function clearFilters() {
  query.value = ''
  filter.value = ''
  boolOnly.value = false
}

function blank(): Item {
  const item: Item = {}
  for (const f of props.def.fields) {
    if (f.kind === 'bool') item[f.key] = false
    else if (f.kind === 'tags') item[f.key] = []
    else if (f.kind === 'select') item[f.key] = f.required ? f.options![0].value : ''
    else if (f.kind === 'date') item[f.key] = todayISO()
    else item[f.key] = ''
  }
  return item
}

/** Form values for an existing item (lists become newline text where the form expects it). */
function draftFrom(item: Item): Item {
  const d: Item = JSON.parse(JSON.stringify(item))
  for (const f of props.def.fields) {
    if (f.kind === 'lines') d[f.key] = Array.isArray(d[f.key]) ? d[f.key].join('\n') : ''
    else if (f.kind === 'tags') d[f.key] = Array.isArray(d[f.key]) ? d[f.key] : []
    else if (f.kind === 'bool') d[f.key] = !!d[f.key]
    else if (d[f.key] == null) d[f.key] = ''
  }
  return d
}

function startAdd() {
  editing.value = { index: -1, initial: blank(), isNew: true }
}
function startEdit(index: number, errors?: Record<string, string>) {
  editing.value = { index, initial: draftFrom(list.value[index]), isNew: false, errors }
}
function startDuplicate(index: number) {
  const copy = draftFrom(list.value[index])
  delete copy.id
  const u = props.def.uniqueBy
  if (u) copy[u] = `${copy[u]} (copy)`
  if (props.def.boolFilter) copy[props.def.boolFilter.key] = false
  editing.value = { index: -1, initial: copy, isNew: true, insertAt: index + 1 }
}

function takenBy(item: Item): string | null {
  const u = props.def.uniqueBy
  if (!u) return null
  const mine = String(item[u]).toLowerCase()
  const skip = editing.value?.isNew ? -1 : editing.value?.index
  const clash = list.value.findIndex((x, i) => i !== skip && String(x[u]).toLowerCase() === mine)
  return clash === -1 ? null : `"${item[u]}" is already used by another ${props.def.singular}.`
}

function commit(item: Item) {
  const e = editing.value
  if (!e) return
  const name = item[props.def.uniqueBy ?? props.def.fields[0].key]
  if (e.isNew) {
    admin.insertItem(props.def.key, item, e.insertAt)
    // Make sure a new item is visible, wherever it was placed.
    clearFilters()
    admin.toast('success', `Added “${name}”. Press Save to publish it.`)
  } else {
    admin.replaceItem(props.def.key, e.index, item)
    admin.toast('success', `Updated “${name}”. Press Save to publish it.`)
  }
  editing.value = null
}

async function remove(index: number) {
  const item = list.value[index]
  const name = item[props.def.uniqueBy ?? props.def.fields[0].key]
  const ok = await confirm.ask({
    title: `Delete “${name}”?`,
    body: 'It is removed from your list now and from the site when you save. You can undo right after.',
    confirmLabel: 'Delete',
    danger: true
  })
  if (!ok) return
  const removed = admin.removeItem(props.def.key, index)
  admin.toast('info', `Deleted “${name}”.`, {
    label: 'Undo',
    run: () => admin.insertItem(props.def.key, removed, index)
  })
}

function toggleBool(index: number) {
  const key = props.def.boolFilter!.key
  const item = { ...list.value[index] }
  if (item[key]) delete item[key]
  else item[key] = true
  admin.replaceItem(props.def.key, index, item)
}

// Jump to the offending item when the server rejects a save.
watch(
  () => admin.saveError.value,
  (err) => {
    if (!err || err.key !== props.def.key || err.index < 0 || err.index >= list.value.length) return
    startEdit(err.index, err.field ? { [err.field]: err.message } : undefined)
  }
)

watch(
  () => props.addRequest,
  (n) => {
    if (n) startAdd()
  }
)

defineExpose({ focusSearch: () => searchInput.value?.focus() })

const toneClass: Record<string, string> = {
  amber: 'border-amber/40 bg-amber/10 text-amber',
  green: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  blue: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
  violet: 'border-violet-400/30 bg-violet-400/10 text-violet-300',
  slate: 'border-navy-lightest bg-navy text-slate-400',
  red: 'border-red-400/30 bg-red-400/10 text-red-300'
}
</script>

<template>
  <div>
    <!-- Heading -->
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="font-serif text-3xl font-semibold tracking-tight text-slate-100">{{ def.label }}</h1>
        <p class="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-400">{{ def.description }}</p>
      </div>
      <button type="button" class="a-btn a-btn-primary" @click="startAdd">
        <AdminIcon name="plus" class="h-4 w-4" /> Add {{ def.singular }}
      </button>
    </div>

    <!-- Toolbar -->
    <div v-if="list.length" class="mt-6 flex flex-wrap items-center gap-3">
      <div class="relative min-w-[14rem] flex-1 sm:max-w-sm">
        <AdminIcon name="search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          ref="searchInput"
          v-model="query"
          type="search"
          :placeholder="`Search ${def.label.toLowerCase()}…  ( / )`"
          :aria-label="`Search ${def.label}`"
          class="a-input !pl-9"
        />
      </div>

      <select v-if="filterField" v-model="filter" :aria-label="`Filter by ${filterField.label}`" class="a-input !w-auto">
        <option value="">All {{ filterField.label.toLowerCase() }}s</option>
        <option v-for="o in filterField.options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>

      <button
        v-if="def.boolFilter"
        type="button"
        class="a-btn"
        :class="boolOnly ? '!border-amber/60 !bg-amber/10 !text-amber' : ''"
        :aria-pressed="boolOnly"
        @click="boolOnly = !boolOnly"
      >
        <AdminIcon name="star" class="h-4 w-4" /> {{ def.boolFilter.label }} only
      </button>

      <button v-if="def.sortDate" type="button" class="a-btn" @click="admin.sortNewest(def.key)">
        <AdminIcon name="sort" class="h-4 w-4" /> Sort newest first
      </button>

      <p class="ml-auto text-xs text-slate-500">
        <template v-if="filtering">{{ rows.length }} of {{ list.length }}</template>
        <template v-else>{{ list.length }} {{ list.length === 1 ? def.singular : def.label.toLowerCase() }}</template>
      </p>
    </div>

    <!-- Empty: nothing yet -->
    <div v-if="!list.length" class="a-panel mt-8 flex flex-col items-center px-6 py-14 text-center">
      <span class="flex h-12 w-12 items-center justify-center rounded-xl border border-navy-lightest bg-navy text-amber">
        <AdminIcon :name="collectionIcon[def.key]" class="h-6 w-6" />
      </span>
      <h2 class="mt-4 text-base font-semibold text-slate-100">No {{ def.label.toLowerCase() }} yet</h2>
      <p class="mt-1 max-w-sm text-sm text-slate-400">{{ def.description }}</p>
      <button type="button" class="a-btn a-btn-primary mt-5" @click="startAdd">
        <AdminIcon name="plus" class="h-4 w-4" /> Add your first {{ def.singular }}
      </button>
    </div>

    <!-- Empty: filters hide everything -->
    <div v-else-if="!rows.length" class="a-panel mt-6 flex flex-col items-center px-6 py-12 text-center">
      <p class="text-sm text-slate-300">Nothing matches your search or filters.</p>
      <button type="button" class="a-btn a-btn-sm mt-4" @click="clearFilters">Clear filters</button>
    </div>

    <!-- List -->
    <ul v-else class="mt-5 space-y-2">
      <li
        v-for="{ item, index } in rows.slice(0, visible)"
        :key="`${index}-${item.id ?? item.title ?? item.name}`"
        class="group a-panel flex items-center gap-3 p-2.5 pr-2 transition hover:border-slate-600 sm:gap-4"
      >
        <ProjectImage
          v-if="adminRow(def.key, item).thumb"
          :src="adminRow(def.key, item).thumb!"
          alt=""
          class="hidden h-14 w-24 shrink-0 rounded-md border border-navy-lightest bg-navy object-cover object-top sm:block"
        />
        <span
          v-else-if="def.key !== 'projects'"
          class="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-navy-lightest bg-navy text-slate-500 sm:flex"
        >
          <AdminIcon :name="collectionIcon[def.key]" class="h-5 w-5" />
        </span>

        <button type="button" class="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber/40" @click="startEdit(index)">
          <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="truncate text-sm font-semibold text-slate-100">{{ adminRow(def.key, item).title }}</span>
            <span
              v-for="b in adminRow(def.key, item).badges"
              :key="b.text"
              class="a-chip !py-0 text-[11px]"
              :class="toneClass[b.tone]"
            >
              {{ b.text }}
            </span>
          </span>
          <span class="mt-0.5 block truncate text-xs text-slate-500">{{ adminRow(def.key, item).subtitle }}</span>
        </button>

        <div class="flex shrink-0 items-center gap-0.5">
          <button
            v-if="def.boolFilter"
            type="button"
            class="a-icon-btn"
            :class="item[def.boolFilter.key] ? '!text-amber' : ''"
            :aria-label="item[def.boolFilter.key] ? `Remove from ${def.boolFilter.label.toLowerCase()}` : `Mark as ${def.boolFilter.label.toLowerCase()}`"
            :title="item[def.boolFilter.key] ? 'Featured. Click to unfeature' : 'Click to feature on the home page'"
            @click="toggleBool(index)"
          >
            <AdminIcon name="star" class="h-4 w-4" :style="item[def.boolFilter.key] ? 'fill: currentColor' : ''" />
          </button>
          <a
            v-if="adminRow(def.key, item).href"
            :href="adminRow(def.key, item).href"
            target="_blank"
            rel="noopener noreferrer"
            class="a-icon-btn hidden sm:inline-flex"
            aria-label="Open link"
            title="Open link"
          >
            <AdminIcon name="external" class="h-4 w-4" />
          </a>
          <button
            type="button"
            class="a-icon-btn hidden md:inline-flex"
            :disabled="filtering || index === 0"
            :title="filtering ? 'Clear search and filters to reorder' : 'Move up'"
            aria-label="Move up"
            @click="admin.moveItem(def.key, index, -1)"
          >
            <AdminIcon name="up" class="h-4 w-4" />
          </button>
          <button
            type="button"
            class="a-icon-btn hidden md:inline-flex"
            :disabled="filtering || index === list.length - 1"
            :title="filtering ? 'Clear search and filters to reorder' : 'Move down'"
            aria-label="Move down"
            @click="admin.moveItem(def.key, index, 1)"
          >
            <AdminIcon name="down" class="h-4 w-4" />
          </button>
          <button type="button" class="a-icon-btn" aria-label="Edit" title="Edit" @click="startEdit(index)">
            <AdminIcon name="pencil" class="h-4 w-4" />
          </button>
          <button type="button" class="a-icon-btn hidden sm:inline-flex" aria-label="Duplicate" title="Duplicate" @click="startDuplicate(index)">
            <AdminIcon name="copy" class="h-4 w-4" />
          </button>
          <button type="button" class="a-icon-btn hover:!text-red-300" aria-label="Delete" title="Delete" @click="remove(index)">
            <AdminIcon name="trash" class="h-4 w-4" />
          </button>
        </div>
      </li>
    </ul>

    <div v-if="rows.length > visible" class="mt-5 flex justify-center">
      <button type="button" class="a-btn" @click="visible += 40">Show {{ Math.min(40, rows.length - visible) }} more</button>
    </div>

    <AdminDrawer
      v-if="editing"
      :key="`${editing.index}-${editing.isNew}-${editing.insertAt}`"
      :def="def"
      :initial="editing.initial"
      :is-new="editing.isNew"
      :initial-errors="editing.errors"
      :taken="takenBy"
      @close="editing = null"
      @submit="commit"
    />
  </div>
</template>
