<script setup lang="ts">
import { getLocalLanding, LOCAL_LANDINGS, localLandingPath } from '~/data/local-landings'
import { siteContact } from '~/data/site-contact'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const landing = computed(() => getLocalLanding(slug.value))

if (!landing.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'صفحه یافت نشد',
  })
}

const page = computed(() => landing.value!)
const siteUrl = useRuntimeConfig().public.siteUrl as string
const others = computed(() =>
  LOCAL_LANDINGS.filter((item) => item.slug !== page.value.slug).slice(0, 4),
)

usePageSeo({
  title: () => page.value.title,
  description: () => page.value.description,
  keywords: () => page.value.keywords,
  path: () => localLandingPath(page.value.slug),
  image: () => page.value.image,
})

useSchemaOrg([
  defineBreadcrumb({
    itemListElement: [
      { name: 'خانه', item: '/' },
      { name: 'دندان پزشکی کرج', item: '/karaj' },
      { name: () => page.value.h1, item: () => localLandingPath(page.value.slug) },
    ],
  }),
  defineWebPage({
    '@type': 'MedicalWebPage',
    name: () => page.value.title,
    description: () => page.value.description,
  }),
  {
    '@type': 'Service',
    name: () => page.value.h1,
    description: () => page.value.description,
    provider: { '@id': `${siteUrl}/#clinic` },
    areaServed: [
      { '@type': 'City', name: 'کرج' },
      { '@type': 'AdministrativeArea', name: 'البرز' },
      { '@type': 'Place', name: 'جهانشهر' },
    ],
    serviceType: 'Dentistry',
    url: () => `${siteUrl}${localLandingPath(page.value.slug)}`,
  },
  {
    '@type': 'FAQPage',
    mainEntity: () =>
      page.value.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
  },
])
</script>

<template>
  <article class="bg-surface">
    <SiteReveal variant="fade">
      <header class="relative overflow-hidden border-b border-mist-deep">
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-bl from-green-soft/50 via-surface to-mist/80"
          aria-hidden="true"
        />
        <div class="relative mx-auto grid max-w-7xl items-end gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div class="lg:col-span-7">
            <NuxtLink
              to="/karaj"
              class="text-sm font-medium text-ink-muted transition hover:text-ink"
            >
              دندان پزشکی کرج
            </NuxtLink>
            <p class="mt-4 text-[11px] font-semibold tracking-[0.22em] text-gold">
              {{ page.eyebrow }}
            </p>
            <h1 class="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-[1.15]">
              {{ page.h1 }}
            </h1>
            <p class="mt-5 max-w-xl text-[15px] leading-8 text-ink-muted">
              {{ page.lead }}
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
              <NuxtLink
                to="/consultation"
                class="inline-flex rounded-xl bg-green-deep px-5 py-2.5 text-sm font-bold tracking-wide text-on-primary shadow-[0_8px_22px_rgba(15,118,110,0.3)] ring-1 ring-white/20 transition hover:brightness-110"
              >
                رزرو نوبت
              </NuxtLink>
              <a
                :href="siteContact.phoneHref"
                class="inline-flex rounded-xl px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-mist-deep transition hover:bg-mist"
              >
                تماس {{ siteContact.phone }}
              </a>
            </div>
          </div>
          <div class="lg:col-span-5">
            <div class="overflow-hidden rounded-[1.5rem] bg-band ring-1 ring-mist-deep">
              <img
                :src="page.image"
                :alt="page.h1"
                class="aspect-[5/4] size-full object-cover opacity-90"
                width="720"
                height="580"
              >
            </div>
          </div>
        </div>
      </header>
    </SiteReveal>

    <SiteReveal variant="up" delay="20ms">
      <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <h2 class="text-2xl font-bold text-ink">
          چرا این مسیر در کرج؟
        </h2>
        <ul class="mt-6 grid gap-3 sm:grid-cols-2">
          <li
            v-for="(item, index) in page.highlights"
            :key="index"
            class="rounded-2xl bg-panel px-5 py-4 text-sm leading-7 text-ink ring-1 ring-mist-deep"
          >
            {{ item }}
          </li>
        </ul>
      </section>
    </SiteReveal>

    <SiteReveal variant="soft" delay="20ms">
      <section class="border-y border-mist-deep bg-mist/30">
        <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <h2 class="text-2xl font-bold text-ink">
            مسیر درمان
          </h2>
          <ol class="mt-8 grid gap-5 lg:grid-cols-3">
            <li
              v-for="(step, index) in page.steps"
              :key="step.title"
              class="rounded-2xl bg-panel p-6 ring-1 ring-mist-deep"
            >
              <p class="text-[11px] font-semibold tracking-[0.18em] text-gold">
                مرحله {{ index + 1 }}
              </p>
              <h3 class="mt-3 text-lg font-bold text-ink">
                {{ step.title }}
              </h3>
              <p class="mt-3 text-sm leading-7 text-ink-muted">
                {{ step.body }}
              </p>
            </li>
          </ol>
        </div>
      </section>
    </SiteReveal>

    <SiteReveal variant="up" delay="20ms">
      <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <h2 class="text-2xl font-bold text-ink">
          سوالات پرتکرار
        </h2>
        <ul class="mt-6 space-y-3">
          <li
            v-for="faq in page.faqs"
            :key="faq.q"
            class="rounded-2xl bg-panel px-5 py-4 ring-1 ring-mist-deep sm:px-6"
          >
            <h3 class="text-[15px] font-semibold leading-7 text-ink">
              {{ faq.q }}
            </h3>
            <p class="mt-2 text-sm leading-7 text-ink-muted">
              {{ faq.a }}
            </p>
          </li>
        </ul>
      </section>
    </SiteReveal>

    <SiteReveal variant="rise" delay="20ms">
      <section class="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div class="overflow-hidden rounded-2xl bg-band px-6 py-8 text-on-band sm:px-8 sm:py-10 lg:flex lg:items-center lg:justify-between lg:gap-8">
          <div class="max-w-xl">
            <p class="text-[11px] font-semibold tracking-[0.18em] text-gold">
              قدم بعدی
            </p>
            <h2 class="mt-2 text-xl font-bold sm:text-2xl">
              برای طرح درمان شخصی، نوبت مشاوره بگیرید
            </h2>
            <p class="mt-3 text-sm leading-7 text-on-band/75">
              {{ siteContact.address }} · {{ siteContact.hours }}
            </p>
          </div>
          <div class="mt-6 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <NuxtLink
              to="/consultation"
              class="inline-flex rounded-xl bg-green-deep px-5 py-2.5 text-sm font-bold tracking-wide text-on-primary transition hover:brightness-110"
            >
              رزرو نوبت
            </NuxtLink>
            <NuxtLink
              v-for="link in page.related"
              :key="link.to"
              :to="link.to"
              class="inline-flex rounded-xl px-5 py-2.5 text-sm font-medium text-on-band ring-1 ring-on-band/25 transition hover:bg-on-band/10"
            >
              {{ link.label }}
            </NuxtLink>
          </div>
        </div>
      </section>
    </SiteReveal>

    <SiteReveal variant="fade" delay="10ms">
      <section class="border-t border-mist-deep bg-mist/20">
        <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 class="text-lg font-bold text-ink">
            صفحات مرتبط در کرج
          </h2>
          <ul class="mt-4 flex flex-wrap gap-2">
            <li
              v-for="item in others"
              :key="item.slug"
            >
              <NuxtLink
                :to="localLandingPath(item.slug)"
                class="inline-flex rounded-full bg-panel px-3.5 py-1.5 text-xs font-medium text-ink ring-1 ring-mist-deep transition hover:bg-green-soft hover:text-green-deep"
              >
                {{ item.h1 }}
              </NuxtLink>
            </li>
          </ul>
        </div>
      </section>
    </SiteReveal>
  </article>
</template>
