<script setup lang="ts">
import { LOCAL_LANDINGS, localLandingPath } from '~/data/local-landings'
</script>

<template>
  <section class="border-y border-mist-deep bg-mist/25">
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
      <p class="text-[11px] font-semibold tracking-[0.2em] text-gold">
        خدمات در کرج
      </p>
      <h2 class="mt-3 max-w-2xl text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        ایمپلنت، لمینت و کامپوزیت برای ساکنان کرج و جهانشهر
      </h2>
      <p class="mt-3 max-w-xl text-sm leading-7 text-ink-muted">
        صفحات تخصصی با تمرکز روی جستجوی محلی — قبل از نوبت، مسیر درمان را بخوانید.
      </p>
      <ul class="mt-8 flex flex-wrap gap-2">
        <li
          v-for="item in LOCAL_LANDINGS"
          :key="item.slug"
        >
          <NuxtLink
            :to="localLandingPath(item.slug)"
            class="inline-flex rounded-full bg-panel px-3.5 py-2 text-sm font-medium text-ink ring-1 ring-mist-deep transition hover:bg-green-soft hover:text-green-deep"
          >
            {{ item.h1 }}
          </NuxtLink>
        </li>
        <li>
          <NuxtLink
            to="/karaj"
            class="inline-flex rounded-full bg-green-deep px-3.5 py-2 text-sm font-semibold text-on-primary transition hover:brightness-110"
          >
            همه صفحات کرج
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>
