<script setup lang="ts">
const { state, answer } = useAdminConfirm()
const confirmBtn = ref<HTMLButtonElement | null>(null)
const cancelBtn = ref<HTMLButtonElement | null>(null)

watch(state, async (s) => {
  if (s) {
    await nextTick()
    // Focus the safe option for destructive prompts.
    ;(s.danger ? cancelBtn.value : confirmBtn.value)?.focus()
  }
})

function onKey(e: KeyboardEvent) {
  if (!state.value) return
  if (e.key === 'Escape') {
    e.stopPropagation()
    answer(false)
  }
}
onMounted(() => window.addEventListener('keydown', onKey, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey, true))
</script>

<template>
  <div v-if="state" class="fixed inset-0 z-[80] flex items-center justify-center p-4">
    <div class="a-fade-in absolute inset-0 bg-black/60 backdrop-blur-sm" @click="answer(false)"></div>
    <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" class="a-pop-in a-panel relative w-full max-w-sm p-6 shadow-2xl shadow-black/50">
      <h2 id="confirm-title" class="text-base font-semibold text-slate-100">{{ state.title }}</h2>
      <p v-if="state.body" class="mt-2 text-sm leading-relaxed text-slate-400">{{ state.body }}</p>
      <div class="mt-6 flex justify-end gap-2">
        <button ref="cancelBtn" type="button" class="a-btn" @click="answer(false)">Cancel</button>
        <button
          ref="confirmBtn"
          type="button"
          class="a-btn"
          :class="state.danger ? 'a-btn-danger' : 'a-btn-primary'"
          @click="answer(true)"
        >
          {{ state.confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
