<script setup lang="ts">
import { LOCAL_LANDING_HUB, LOCAL_LANDINGS, localLandingPath } from '~/data/local-landings'
import { siteContact } from '~/data/site-contact'

const siteUrl = String(useRuntimeConfig().public.siteUrl || 'https://dramirrahmati.com').replace(/\/$/, '')

usePageSeo({
  title: LOCAL_LANDING_HUB.title,
  description: LOCAL_LANDING_HUB.description,
  keywords: LOCAL_LANDING_HUB.keywords,
  path: '/karaj',
  image: '/articles/covers/a08-digital.jpg',
})

useSchemaOrg([
  defineBreadcrumb({
    itemListElement: [
      { name: 'خانه', item: '/' },
      { name: 'دندان پزشکی کرج', item: '/karaj' },
    ],
  }),
  defineWebPage({
    name: LOCAL_LANDING_HUB.title,
    description: LOCAL_LANDING_HUB.description,
  }),
  {
    '@type': 'ItemList',
    name: 'خدمات دندان پزشکی در کرج',
    itemListElement: LOCAL_LANDINGS.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.h1,
      url: `${siteUrl}${localLandingPath(item.slug)}`,
    })),
  },
])
</script>

<template>
  <div class="bg-surface">
    <SiteReveal variant="fade">
      <section class="relative overflow-hidden border-b border-mist-deep">
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-bl from-green-soft/45 via-surface to-mist/70"
          aria-hidden="true"
        />
        <div class="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <p class="text-[11px] font-semibold tracking-[0.22em] text-gold">
            کرج · جهانشهر · {{ siteContact.district }}
          </p>
          <h1 class="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-[1.15]">
            {{ LOCAL_LANDING_HUB.h1 }}
          </h1>
          <p class="mt-5 max-w-2xl text-[15px] leading-8 text-ink-muted">
            {{ LOCAL_LANDING_HUB.lead }}
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <NuxtLink
              to="/consultation"
              class="inline-flex rounded-xl bg-green-deep px-5 py-2.5 text-sm font-bold tracking-wide text-on-primary shadow-[0_8px_22px_rgba(15,118,110,0.3)] ring-1 ring-white/20 transition hover:brightness-110"
            >
              رزرو نوبت
            </NuxtLink>
            <NuxtLink
              to="/contact"
              class="inline-flex rounded-xl px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-mist-deep transition hover:bg-mist"
            >
              آدرس و تماس
            </NuxtLink>
          </div>
          <p class="mt-6 text-sm text-ink-muted">
            {{ siteContact.address }} · {{ siteContact.phone }}
          </p>
        </div>
      </section>
    </SiteReveal>

    <SiteReveal variant="up" delay="20ms">
      <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li
            v-for="item in LOCAL_LANDINGS"
            :key="item.slug"
          >
            <NuxtLink
              :to="localLandingPath(item.slug)"
              class="group flex h-full flex-col overflow-hidden rounded-2xl bg-panel ring-1 ring-mist-deep transition hover:-translate-y-0.5 hover:ring-gold/40"
            >
              <div class="relative aspect-[16/10] overflow-hidden bg-mist">
                <img
                  :src="item.image"
                  :alt="item.h1"
                  class="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  width="640"
                  height="400"
                  loading="lazy"
                >
              </div>
              <div class="flex flex-1 flex-col p-5">
                <p class="text-[11px] tracking-[0.16em] text-gold">
                  {{ item.eyebrow }}
                </p>
                <h2 class="mt-2 text-lg font-bold leading-8 text-ink transition group-hover:text-green-deep">
                  {{ item.h1 }}
                </h2>
                <p class="mt-2 line-clamp-3 flex-1 text-sm leading-7 text-ink-muted">
                  {{ item.lead }}
                </p>
                <span class="mt-5 text-sm font-semibold text-green-deep">مشاهده صفحه</span>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </SiteReveal>
  </div>
</template>
