<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({
  title: 'Admin | Wayne Gift',
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'theme-color', content: '#0a192f' }
  ]
})

const admin = useAdmin()
onMounted(() => admin.init())
</script>

<template>
  <div>
    <div v-if="admin.phase.value === 'loading'" class="flex min-h-screen items-center justify-center" role="status">
      <AdminIcon name="spinner" class="h-6 w-6 text-amber" />
      <span class="sr-only">Loading</span>
    </div>
    <AdminLogin v-else-if="admin.phase.value === 'login'" />
    <AdminShell v-else />

    <AdminToasts />
    <AdminConfirm />
  </div>
</template>
