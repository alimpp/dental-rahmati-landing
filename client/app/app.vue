<script setup lang="ts">
const config = useRuntimeConfig()
const verification = String(config.public.googleSiteVerification || '').trim()

useHead(() =>
  verification
    ? {
        meta: [
          {
            name: 'google-site-verification',
            content: verification,
          },
        ],
      }
    : {},
)
</script>

<template>
  <NuxtLayout>
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </NuxtLayout>
</template>

