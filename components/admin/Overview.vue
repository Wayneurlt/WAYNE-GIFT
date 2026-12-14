<script setup lang="ts">
import { COLLECTIONS, type CollectionKey } from '~/data/adminSchema'
import { profile } from '~/data/profile'

const emit = defineEmits<{ open: [key: CollectionKey]; add: [key: CollectionKey]; saveAll: [] }>()
const admin = useAdmin()

const HOME_SLOTS = 4
const items = (key: CollectionKey) => admin.items.value[key] ?? []

const greeting = computed(() => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
})

const stats = computed(() => {
  const projects = items('projects')
  const bots = items('chatbots')
  return [
    { key: 'projects' as const, value: projects.length, note: `${projects.filter((p) => p.featured).length} featured on home` },
    { key: 'chatbots' as const, value: bots.length, note: `${bots.filter((b) => b.channel === 'WHATSAPP').length} on WhatsApp` },
    { key: 'testimonials' as const, value: items('testimonials').length, note: items('testimonials').length ? 'Shown on home' : 'Section hidden' },
    { key: 'experience' as const, value: items('experience').length, note: 'Roles listed' },
    { key: 'skills' as const, value: items('skills').reduce((n, g) => n + (g.items?.length ?? 0), 0), note: `${items('skills').length} groups` }
  ]
})

type Attention = { tone: 'error' | 'warn' | 'info'; text: string; action?: { label: string; run: () => void } }
const attention = computed<Attention[]>(() => {
  const out: Attention[] = []
  if (!admin.writable.value) {
    out.push({
      tone: 'error',
      text: "This server can't save files. Set NUXT_GITHUB_TOKEN so saves are committed to GitHub, otherwise Save will fail."
    })
  }
  for (const def of COLLECTIONS) {
    if (admin.isDirty(def.key)) {
      out.push({ tone: 'warn', text: `${def.label} has unsaved changes.`, action: { label: 'Review', run: () => emit('open', def.key) } })
    }
  }
  const projects = items('projects')
  const featured = projects.filter((p) => p.featured).length
  if (featured !== HOME_SLOTS) {
    out.push({
      tone: 'info',
      text:
        featured < HOME_SLOTS
          ? `The home page has ${HOME_SLOTS} featured slots and ${featured} ${featured === 1 ? 'is' : 'are'} filled.`
          : `${featured} projects are featured but the home page only shows the first ${HOME_SLOTS}.`,
      action: { label: 'Manage', run: () => emit('open', 'projects') }
    })
  }
  const noLink = projects.filter((p) => !p.liveUrl).length
  if (noLink) {
    out.push({
      tone: 'info',
      text: `${noLink} project${noLink === 1 ? ' has' : 's have'} no live link, so ${noLink === 1 ? 'it has' : 'they have'} no automatic screenshot.`,
      action: { label: 'Review', run: () => emit('open', 'projects') }
    })
  }
  const noPhone = items('chatbots').filter((b) => b.channel === 'WHATSAPP' && !b.phone).length
  if (noPhone) {
    out.push({
      tone: 'info',
      text: `${noPhone} WhatsApp chatbot${noPhone === 1 ? ' has' : 's have'} no phone number, so visitors can't open ${noPhone === 1 ? 'it' : 'them'}.`,
      action: { label: 'Review', run: () => emit('open', 'chatbots') }
    })
  }
  if (!items('testimonials').length) {
    out.push({
      tone: 'info',
      text: 'The testimonials section stays hidden until you add one.',
      action: { label: 'Add one', run: () => emit('add', 'testimonials') }
    })
  }
  return out
})

const tone = {
  error: { icon: 'alert', cls: 'border-red-400/30 bg-red-500/5 text-red-300' },
  warn: { icon: 'alert', cls: 'border-amber/30 bg-amber/5 text-amber' },
  info: { icon: 'info', cls: 'border-navy-lightest bg-navy-light/50 text-sky-300' }
} as const
</script>

<template>
  <div>
    <h1 class="font-serif text-3xl font-semibold tracking-tight text-slate-100">
      {{ greeting }}, {{ profile.name.split(' ')[0] }}
    </h1>
    <p class="mt-1.5 text-sm text-slate-400">Here's what's on your portfolio right now.</p>

    <!-- Stats -->
    <div class="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <button
        v-for="s in stats"
        :key="s.key"
        type="button"
        class="a-panel group flex flex-col items-start p-4 text-left transition hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber/40"
        @click="emit('open', s.key)"
      >
        <span class="flex w-full items-center justify-between text-slate-500 group-hover:text-slate-300">
          <span class="text-xs font-semibold uppercase tracking-wider">{{ COLLECTIONS.find((c) => c.key === s.key)!.label }}</span>
          <AdminIcon :name="collectionIcon[s.key]" class="h-4 w-4" />
        </span>
        <span class="mt-3 font-serif text-4xl font-semibold tabular-nums text-slate-100">{{ s.value }}</span>
        <span class="mt-1 text-xs text-slate-500">{{ s.note }}</span>
      </button>
    </div>

    <div class="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <!-- Attention -->
      <section class="a-panel p-5">
        <h2 class="text-sm font-semibold text-slate-100">Needs attention</h2>
        <ul v-if="attention.length" class="mt-4 space-y-2.5">
          <li
            v-for="(a, i) in attention"
            :key="i"
            class="flex items-start gap-3 rounded-lg border p-3 text-sm"
            :class="tone[a.tone].cls"
          >
            <AdminIcon :name="tone[a.tone].icon" class="mt-0.5 h-4 w-4 shrink-0" />
            <span class="min-w-0 flex-1 leading-snug text-slate-200">{{ a.text }}</span>
            <button v-if="a.action" type="button" class="a-btn a-btn-sm shrink-0" @click="a.action.run()">{{ a.action.label }}</button>
          </li>
        </ul>
        <p v-else class="mt-4 flex items-center gap-2 text-sm text-emerald-300">
          <AdminIcon name="check" class="h-4 w-4" /> Everything looks good.
        </p>
      </section>

      <div class="space-y-6">
        <!-- Quick add -->
        <section class="a-panel p-5">
          <h2 class="text-sm font-semibold text-slate-100">Quick add</h2>
          <div class="mt-4 flex flex-wrap gap-2">
            <button v-for="def in COLLECTIONS" :key="def.key" type="button" class="a-btn a-btn-sm" @click="emit('add', def.key)">
              <AdminIcon name="plus" class="h-3.5 w-3.5" /> {{ def.singular.charAt(0).toUpperCase() + def.singular.slice(1) }}
            </button>
          </div>
        </section>

        <!-- Publishing -->
        <section class="a-panel p-5">
          <h2 class="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <AdminIcon name="globe" class="h-4 w-4 text-amber" /> How saving works
          </h2>
          <p class="mt-3 text-sm leading-relaxed text-slate-400">
            <template v-if="admin.storage.value === 'github'">
              Edits stay in your browser until you press <strong class="text-slate-200">Save</strong>. Saving commits the change to GitHub, and your host redeploys the site, usually within a minute or two.
            </template>
            <template v-else>
              Edits stay in your browser until you press <strong class="text-slate-200">Save</strong>. Saving writes the data files in this project. Rebuild or redeploy the site to see changes on the public pages.
            </template>
          </p>
          <button v-if="admin.anyDirty.value" type="button" class="a-btn a-btn-primary mt-4" @click="emit('saveAll')">
            <AdminIcon name="save" class="h-4 w-4" /> Save all changes
          </button>
        </section>
      </div>
    </div>
  </div>
</template>
