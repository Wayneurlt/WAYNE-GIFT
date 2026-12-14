<script setup lang="ts">
import type { Field } from '~/data/adminSchema'

const props = defineProps<{ field: Field; modelValue: any; error?: string; id: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const tagDraft = ref('')
const tags = computed<string[]>(() => (Array.isArray(props.modelValue) ? props.modelValue : []))
const text = computed(() => (typeof props.modelValue === 'string' ? props.modelValue : ''))
const count = computed(() => text.value.length)
const nearLimit = computed(() => !!props.field.max && count.value > props.field.max * 0.9)

function addTags(raw: string) {
  const parts = raw.split(',').map((t) => t.trim()).filter(Boolean)
  if (!parts.length) return
  const next = [...tags.value]
  for (const p of parts) if (!next.some((t) => t.toLowerCase() === p.toLowerCase())) next.push(p)
  emit('update:modelValue', next)
  tagDraft.value = ''
}
function tagKey(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault()
    addTags(tagDraft.value)
  } else if (e.key === 'Backspace' && !tagDraft.value && tags.value.length) {
    emit('update:modelValue', tags.value.slice(0, -1))
  }
}
function removeTag(i: number) {
  emit('update:modelValue', tags.value.filter((_, idx) => idx !== i))
}

const cls = computed(() => ['a-input', props.error ? 'a-input-error' : ''])
const describedBy = computed(() => [props.error ? `${props.id}-err` : '', props.field.help ? `${props.id}-help` : ''].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div>
    <!-- Toggle -->
    <label v-if="field.kind === 'bool'" :for="id" class="flex cursor-pointer items-center gap-3 rounded-md border border-navy-lightest bg-navy px-3.5 py-3">
      <button
        :id="id"
        type="button"
        role="switch"
        :aria-checked="!!modelValue"
        class="relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber/40"
        :class="modelValue ? 'bg-amber' : 'bg-navy-lightest'"
        @click="emit('update:modelValue', !modelValue)"
      >
        <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" :class="modelValue ? 'left-[22px]' : 'left-0.5'"></span>
      </button>
      <span class="text-sm font-medium text-slate-200">{{ field.label }}</span>
    </label>

    <template v-else>
      <div class="mb-1.5 flex items-baseline justify-between gap-3">
        <label :for="id" class="a-label !mb-0">
          {{ field.label }}<span v-if="field.required" class="text-amber" aria-hidden="true"> *</span>
        </label>
        <span v-if="field.max && (field.kind === 'text' || field.kind === 'longtext')" class="text-[11px] tabular-nums" :class="nearLimit ? 'text-amber' : 'text-slate-600'">
          {{ count }}/{{ field.max }}
        </span>
      </div>

      <input
        v-if="field.kind === 'text' || field.kind === 'url' || field.kind === 'image' || field.kind === 'phone' || field.kind === 'date'"
        :id="id"
        :value="text"
        :type="field.kind === 'url' ? 'url' : field.kind === 'date' ? 'date' : field.kind === 'phone' ? 'tel' : 'text'"
        :inputmode="field.kind === 'phone' ? 'numeric' : undefined"
        :placeholder="field.placeholder"
        :class="cls"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        :maxlength="field.kind === 'text' ? field.max : undefined"
        autocomplete="off"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />

      <textarea
        v-else-if="field.kind === 'longtext' || field.kind === 'lines'"
        :id="id"
        :value="text"
        :rows="field.kind === 'longtext' ? 4 : 3"
        :placeholder="field.placeholder"
        :class="[cls, 'resize-y leading-relaxed']"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      ></textarea>

      <select
        v-else-if="field.kind === 'select'"
        :id="id"
        :value="text"
        :class="cls"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
      >
        <option v-if="!field.required" value="">None</option>
        <option v-for="o in field.options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>

      <div
        v-else-if="field.kind === 'tags'"
        class="a-input flex min-h-[2.6rem] flex-wrap items-center gap-1.5 !py-1.5 focus-within:border-amber/60 focus-within:ring-2 focus-within:ring-amber/20"
        :class="error ? 'a-input-error' : ''"
      >
        <span v-for="(t, i) in tags" :key="t" class="tag inline-flex items-center gap-1.5 !py-0.5">
          {{ t }}
          <button type="button" class="opacity-60 hover:opacity-100" :aria-label="`Remove ${t}`" @click="removeTag(i)">
            <AdminIcon name="x" class="h-3 w-3" />
          </button>
        </span>
        <input
          :id="id"
          v-model="tagDraft"
          class="min-w-[8rem] flex-1 bg-transparent py-1 text-sm text-slate-100 outline-none placeholder-slate-500"
          :placeholder="tags.length ? '' : 'Type and press Enter'"
          :aria-describedby="describedBy"
          autocomplete="off"
          @keydown="tagKey"
          @blur="addTags(tagDraft)"
        />
      </div>

      <div v-if="field.kind === 'image' && /^(https?:\/\/|\/)/.test(text)" class="mt-2 overflow-hidden rounded-md border border-navy-lightest">
        <img :src="text" alt="" class="h-28 w-full object-cover object-top" loading="lazy" />
      </div>

      <p v-if="field.help && !error" :id="`${id}-help`" class="mt-1.5 text-xs leading-relaxed text-slate-500">{{ field.help }}</p>
    </template>

    <p v-if="error" :id="`${id}-err`" role="alert" class="mt-1.5 flex items-center gap-1.5 text-xs text-red-400">
      <AdminIcon name="alert" class="h-3.5 w-3.5 shrink-0" /> {{ error }}
    </p>
  </div>
</template>
