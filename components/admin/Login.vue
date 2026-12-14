<script setup lang="ts">
import { profile } from '~/data/profile'

const admin = useAdmin()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const capsLock = ref(false)
const error = ref('')
const busy = ref(false)
const emailInput = ref<HTMLInputElement | null>(null)

const features = [
  { icon: 'layers', title: 'Projects & chatbots', text: 'Add, reorder and feature the work shown on your site.' },
  { icon: 'quote', title: 'Testimonials, experience, skills', text: 'Keep every section of the portfolio current.' },
  { icon: 'shield', title: 'Reviewed before it ships', text: 'Edits stay unsaved until you press Save.' }
]

onMounted(() => emailInput.value?.focus())

function trackCaps(e: KeyboardEvent) {
  capsLock.value = e.getModifierState?.('CapsLock') ?? false
}

async function submit() {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    await admin.login(email.value, password.value)
    password.value = ''
  } catch (e) {
    error.value = admin.errorText(e, 'Could not sign in. Check your connection and try again.')
    password.value = ''
    nextTick(() => document.getElementById('admin-password')?.focus())
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="relative grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
    <StarsBackground />

    <!-- Brand panel -->
    <aside class="relative hidden flex-col justify-between border-r border-navy-lightest/60 bg-navy-light/30 p-14 lg:flex">
      <NuxtLink to="/" class="a-btn a-btn-sm w-fit">
        <AdminIcon name="home" class="h-4 w-4" /> Back to portfolio
      </NuxtLink>

      <div>
        <p class="font-mono text-xs uppercase tracking-[0.25em] text-amber">Portfolio admin</p>
        <h1 class="mt-4 font-serif text-6xl font-semibold leading-[1.05] tracking-tight text-slate-100">
          {{ profile.name }}
        </h1>
        <p class="mt-5 max-w-sm text-base leading-relaxed text-slate-400">
          Your control room. Add the latest work, polish the details, and publish when it looks right.
        </p>

        <ul class="mt-12 space-y-6">
          <li v-for="f in features" :key="f.title" class="flex gap-4">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-navy-lightest bg-navy text-amber">
              <AdminIcon :name="f.icon" class="h-5 w-5" />
            </span>
            <span>
              <span class="block text-sm font-semibold text-slate-200">{{ f.title }}</span>
              <span class="mt-0.5 block text-sm text-slate-500">{{ f.text }}</span>
            </span>
          </li>
        </ul>
      </div>

      <p class="text-xs text-slate-600">Private area. Sign-in attempts are rate limited and sessions expire after 8 hours.</p>
    </aside>

    <!-- Form -->
    <main class="relative flex items-center justify-center px-6 py-12">
      <div class="a-pop-in w-full max-w-md">
        <NuxtLink to="/" class="a-btn a-btn-sm mb-8 lg:hidden">
          <AdminIcon name="home" class="h-4 w-4" /> Back to portfolio
        </NuxtLink>

        <div class="mb-8">
          <span class="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-amber/30 bg-amber/10 text-amber">
            <AdminIcon name="lock" class="h-6 w-6" />
          </span>
          <h2 class="font-serif text-3xl font-semibold tracking-tight text-slate-100">Welcome back</h2>
          <p class="mt-2 text-sm text-slate-400">Sign in to manage your portfolio.</p>
        </div>

        <div
          v-if="admin.sessionExpired.value"
          role="status"
          class="mb-5 flex gap-3 rounded-lg border border-amber/30 bg-amber/10 p-3.5 text-sm text-slate-200"
        >
          <AdminIcon name="info" class="mt-0.5 h-4 w-4 shrink-0 text-amber" />
          <span>Your session ended. Sign in again and your unsaved edits will still be here.</span>
        </div>

        <div v-if="!admin.configured.value" class="a-panel space-y-3 p-5 text-sm leading-relaxed text-slate-300">
          <p class="flex items-center gap-2 font-semibold text-amber">
            <AdminIcon name="alert" class="h-4 w-4" /> Sign-in isn't set up on this server yet
          </p>
          <p>Add these settings to the server's environment, then restart it:</p>
          <ul class="space-y-1 font-mono text-xs text-slate-400">
            <li>NUXT_ADMIN_EMAIL</li>
            <li>NUXT_ADMIN_PASSWORD <span class="text-slate-600">(or NUXT_ADMIN_PASSWORD_HASH)</span></li>
            <li>NUXT_ADMIN_SECRET</li>
          </ul>
          <p class="text-slate-500">See <span class="font-mono">.env.example</span> in the project for details.</p>
        </div>

        <form v-else class="space-y-5" novalidate @submit.prevent="submit">
          <div>
            <label for="admin-email" class="a-label">Email</label>
            <input
              id="admin-email"
              ref="emailInput"
              v-model="email"
              type="email"
              name="email"
              autocomplete="username"
              inputmode="email"
              required
              :disabled="busy"
              class="a-input !py-2.5"
              :class="error ? 'a-input-error' : ''"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label for="admin-password" class="a-label">Password</label>
            <div class="relative">
              <input
                id="admin-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                name="password"
                autocomplete="current-password"
                required
                :disabled="busy"
                class="a-input !py-2.5 !pr-11"
                :class="error ? 'a-input-error' : ''"
                placeholder="Your password"
                :aria-describedby="error ? 'admin-error' : undefined"
                @keydown="trackCaps"
                @keyup="trackCaps"
              />
              <button
                type="button"
                class="a-icon-btn absolute right-1 top-1/2 -translate-y-1/2"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              >
                <AdminIcon :name="showPassword ? 'eye-off' : 'eye'" class="h-4 w-4" />
              </button>
            </div>
            <p v-if="capsLock" class="mt-2 flex items-center gap-1.5 text-xs text-amber" role="status">
              <AdminIcon name="alert" class="h-3.5 w-3.5" /> Caps Lock is on
            </p>
          </div>

          <p
            v-if="error"
            id="admin-error"
            role="alert"
            class="flex gap-2.5 rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300"
          >
            <AdminIcon name="alert" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ error }}</span>
          </p>

          <button type="submit" class="a-btn a-btn-primary w-full !py-3 text-[15px]" :disabled="busy || !email || !password">
            <AdminIcon v-if="busy" name="spinner" class="h-4 w-4" />
            {{ busy ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>
      </div>
    </main>
  </div>
</template>
