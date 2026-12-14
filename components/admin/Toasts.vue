<script setup lang="ts">
const admin = useAdmin()
const tone = {
  success: { icon: 'check', cls: 'border-emerald-400/30 text-emerald-300' },
  error: { icon: 'alert', cls: 'border-red-400/40 text-red-300' },
  info: { icon: 'info', cls: 'border-sky-400/30 text-sky-300' }
} as const
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-2 p-4 sm:items-end" aria-live="polite">
    <div
      v-for="t in admin.toasts.value"
      :key="t.id"
      class="a-pop-in pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-lg border bg-navy-light p-3.5 shadow-2xl shadow-black/40"
      :class="tone[t.kind].cls"
      :role="t.kind === 'error' ? 'alert' : 'status'"
    >
      <AdminIcon :name="tone[t.kind].icon" class="mt-0.5 h-4 w-4 shrink-0" />
      <p class="min-w-0 flex-1 text-sm leading-snug text-slate-200">{{ t.text }}</p>
      <button
        v-if="t.action"
        type="button"
        class="shrink-0 rounded px-2 py-0.5 text-sm font-semibold text-amber hover:bg-amber/10"
        @click="t.action.run(); admin.dismissToast(t.id)"
      >
        {{ t.action.label }}
      </button>
      <button type="button" class="shrink-0 text-slate-500 hover:text-slate-200" aria-label="Dismiss" @click="admin.dismissToast(t.id)">
        <AdminIcon name="x" class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
