<script setup lang="ts">
import { adminModule } from '~/modules'
import { unwrapList } from '~/modules/admin/utils'
import {
  clinicHourlySlots,
  formatJalaliDate,
  toIsoDate,
} from '~/utils/jalali'

definePageMeta({ layout: 'admin', robots: false })

interface SlotRow {
  id: string
  date: string
  startTime: string
  endTime: string
  isActive: boolean
  isBooked: boolean
  label: string
  booking: {
    id: string
    firstName: string
    lastName: string
    phone: string
  } | null
}

const can = (action: 'view' | 'create' | 'edit' | 'delete') =>
  adminModule.controller.can('appointment_slots', action)
const { confirm: confirmDelete } = useAdminConfirm()

const items = ref<SlotRow[]>([])
const error = ref('')
const saving = ref(false)
const filterDate = ref('')
const multiDay = ref(false)

const presets = clinicHourlySlots()

const form = reactive({
  date: toIsoDate(),
  endDate: toIsoDate(),
  startTime: '12:30',
  endTime: '13:30',
})

const draftRanges = ref<{ startTime: string, endTime: string }[]>([])

function eachIsoDay(from: string, to: string): string[] {
  const start = new Date(`${from.slice(0, 10)}T12:00:00`)
  const end = new Date(`${to.slice(0, 10)}T12:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return []
  if (end < start) return []
  const days: string[] = []
  const cursor = new Date(start)
  // Cap to 31 days to avoid accidental huge creates
  while (cursor <= end && days.length < 31) {
    days.push(toIsoDate(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

const targetDates = computed(() => {
  if (!multiDay.value) return form.date ? [form.date] : []
  return eachIsoDay(form.date, form.endDate || form.date)
})

const grouped = computed(() => {
  const map = new Map<string, SlotRow[]>()
  for (const item of items.value) {
    const key = item.date
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(item)
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
})

onMounted(async () => {
  if (!can('view')) {
    await navigateTo('/admin')
    return
  }
  await load()
})

async function load() {
  error.value = ''
  const query = filterDate.value ? { date: filterDate.value } : undefined
  const response = await adminModule.service.getAll<SlotRow[]>('/appointments/slots', query)
  if (!response.success) {
    error.value = response.message
    return
  }
  items.value = unwrapList<SlotRow>(response.data)
}

function addDraft() {
  if (!form.startTime || !form.endTime) return
  if (form.endTime <= form.startTime) {
    error.value = 'ساعت پایان باید بعد از شروع باشد'
    return
  }
  const exists = draftRanges.value.some(
    (r) => r.startTime === form.startTime && r.endTime === form.endTime,
  )
  if (exists) return
  draftRanges.value.push({ startTime: form.startTime, endTime: form.endTime })
  draftRanges.value.sort((a, b) => a.startTime.localeCompare(b.startTime))
  error.value = ''
}

function togglePreset(preset: { startTime: string, endTime: string }) {
  const idx = draftRanges.value.findIndex(
    (r) => r.startTime === preset.startTime && r.endTime === preset.endTime,
  )
  if (idx >= 0) {
    draftRanges.value.splice(idx, 1)
    return
  }
  form.startTime = preset.startTime
  form.endTime = preset.endTime
  addDraft()
}

function isPresetSelected(preset: { startTime: string, endTime: string }) {
  return draftRanges.value.some(
    (r) => r.startTime === preset.startTime && r.endTime === preset.endTime,
  )
}

function addAllPresets() {
  for (const preset of presets) {
    if (!isPresetSelected(preset)) {
      draftRanges.value.push({ startTime: preset.startTime, endTime: preset.endTime })
    }
  }
  draftRanges.value.sort((a, b) => a.startTime.localeCompare(b.startTime))
  error.value = ''
}

function removeDraft(index: number) {
  draftRanges.value.splice(index, 1)
}

async function saveBulk() {
  const dates = targetDates.value
  if (!dates.length) {
    error.value = 'تاریخ را انتخاب کنید'
    return
  }
  if (!draftRanges.value.length) {
    error.value = 'حداقل یک بازه زمانی اضافه کنید'
    return
  }
  saving.value = true
  error.value = ''
  try {
    let total = 0
    for (const date of dates) {
      const response = await adminModule.service.createItem('/appointments/slots/bulk', {
        date,
        slots: draftRanges.value,
      })
      if (!response.success) {
        error.value = response.message || `خطا در ثبت نوبت برای ${formatJalaliDate(date)}`
        saving.value = false
        await load()
        return
      }
      const created = Array.isArray(response.data) ? response.data.length : draftRanges.value.length
      total += created
    }
    draftRanges.value = []
    await load()
    if (dates.length > 1) {
      error.value = ''
    }
    saving.value = false
    if (total > 0) {
      // soft success via clearing error; keep UI quiet
    }
  }
  catch (err) {
    saving.value = false
    error.value = err instanceof Error ? err.message : 'خطا در ذخیره'
  }
}

async function toggleActive(item: SlotRow) {
  if (!can('edit') || item.isBooked) return
  const response = await adminModule.service.updateItem(`/appointments/slots/${item.id}`, {
    isActive: !item.isActive,
  })
  if (!response.success) {
    error.value = response.message
    return
  }
  await load()
}

async function remove(item: SlotRow) {
  if (item.isBooked) {
    error.value = 'نوبت رزروشده را از بخش «رزروهای نوبت» لغو کنید'
    return
  }
  if (!(await confirmDelete(`نوبت ${formatJalaliDate(item.date)} — ${item.label} حذف شود؟`))) return
  const response = await adminModule.service.deleteItem(`/appointments/slots/${item.id}`)
  if (!response.success) {
    error.value = response.message
    return
  }
  await load()
}

const saveLabel = computed(() => {
  if (saving.value) return 'در حال ذخیره…'
  const days = targetDates.value.length
  const slots = draftRanges.value.length
  if (!slots) return 'ثبت نوبت'
  if (days <= 1) return `ثبت ${slots} نوبت برای این روز`
  return `ثبت ${slots} نوبت برای ${days} روز`
})
</script>

<template>
  <div class="space-y-4 sm:space-y-5">
    <AdminHeader
      title="نوبت‌های خالی"
      action-label=""
      :show-action="false"
    />

    <p v-if="error" class="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
      {{ error }}
    </p>

    <section
      v-if="can('create')"
      class="rounded-2xl border border-mist bg-white p-4 shadow-sm sm:p-6"
    >
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <p class="text-[11px] font-semibold tracking-[0.18em] text-green-deep">
            تعریف نوبت
          </p>
          <h2 class="mt-1 text-base font-bold text-ink sm:text-lg">
            بازه‌های خالی برای هر روز
          </h2>
          <p class="mt-1 text-[13px] text-ink-muted">
            همه روزهای هفته · ۱۲:۳۰ تا ۲۲:۰۰ · امکان ثبت چندروزه
          </p>
        </div>
        <label class="inline-flex cursor-pointer items-center gap-2 rounded-full bg-green-soft/70 px-3 py-1.5 text-[12px] font-medium text-green-deep ring-1 ring-green-deep/15">
          <input
            v-model="multiDay"
            type="checkbox"
            class="size-4 rounded border-mist text-green-deep focus:ring-0"
          >
          چند روز با هم
        </label>
      </div>

      <div class="mt-5 grid gap-4 lg:grid-cols-12">
        <div class="space-y-3 lg:col-span-4">
          <AdminJalaliDatePicker
            v-model="form.date"
            :label="multiDay ? 'از تاریخ' : 'تاریخ شمسی'"
          />
          <AdminJalaliDatePicker
            v-if="multiDay"
            v-model="form.endDate"
            label="تا تاریخ"
          />
          <p v-if="multiDay" class="text-[11px] text-ink-muted">
            {{ targetDates.length }} روز انتخاب شده (حداکثر ۳۱ روز)
          </p>
        </div>
        <div class="lg:col-span-8">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm text-ink-muted">
              تایم‌های پیشنهادی
            </p>
            <button
              type="button"
              class="rounded-full bg-green-soft px-3 py-1 text-[12px] font-medium text-green-deep transition hover:bg-green-deep hover:text-on-primary"
              @click="addAllPresets"
            >
              انتخاب همه بازه‌ها
            </button>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            <button
              v-for="preset in presets"
              :key="`${preset.startTime}-${preset.endTime}`"
              type="button"
              class="rounded-2xl px-3 py-3 text-center text-sm font-semibold transition ring-1"
              :class="isPresetSelected(preset)
                ? 'bg-green-deep text-on-primary ring-green-deep shadow-sm'
                : 'bg-[#f8fafc] text-ink ring-mist hover:bg-green-soft/70'"
              @click="togglePreset(preset)"
            >
              <span class="block tabular-nums tracking-wide">{{ preset.label }}</span>
              <span class="mt-1 block text-[10px] font-medium opacity-70">
                {{ isPresetSelected(preset) ? 'انتخاب‌شده' : 'یک‌ساعته' }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div v-if="draftRanges.length" class="mt-4 flex flex-wrap gap-2">
        <span
          v-for="(range, index) in draftRanges"
          :key="`${range.startTime}-${range.endTime}`"
          class="inline-flex items-center gap-2 rounded-full bg-green-soft px-3 py-1.5 text-sm font-medium text-ink"
        >
          {{ range.startTime }} تا {{ range.endTime }}
          <button
            type="button"
            class="text-ink-muted hover:text-red-600"
            aria-label="حذف"
            @click="removeDraft(index)"
          >
            ×
          </button>
        </span>
      </div>

      <button
        type="button"
        class="mt-5 inline-flex w-full items-center justify-center rounded-2xl bg-green-deep px-5 py-3 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
        :disabled="saving || !draftRanges.length || !targetDates.length"
        @click="saveBulk"
      >
        {{ saveLabel }}
      </button>
    </section>

    <section class="rounded-2xl border border-mist bg-white p-4 sm:p-5">
      <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div class="w-full sm:max-w-xs">
          <AdminJalaliDatePicker
            v-model="filterDate"
            label="فیلتر تاریخ"
            @update:model-value="load"
          />
        </div>
        <button
          v-if="filterDate"
          type="button"
          class="text-sm text-ink-muted underline"
          @click="filterDate = ''; load()"
        >
          پاک کردن فیلتر
        </button>
      </div>

      <div v-if="!grouped.length" class="rounded-xl bg-mist/40 px-4 py-10 text-center text-sm text-ink-muted">
        هنوز نوبت خالی‌ای ثبت نشده است.
      </div>

      <div v-else class="space-y-4">
        <article
          v-for="[date, slots] in grouped"
          :key="date"
          class="rounded-2xl bg-[#f8fafc] p-3 ring-1 ring-mist sm:p-4"
        >
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-bold text-ink sm:text-base">
              {{ formatJalaliDate(date) }}
            </h3>
            <span class="text-[12px] text-ink-muted">
              {{ slots.length }} نوبت
            </span>
          </div>
          <ul class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <li
              v-for="slot in slots"
              :key="slot.id"
              class="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-mist"
            >
              <div class="min-w-0">
                <p class="font-semibold text-ink">
                  {{ slot.label }}
                </p>
                <p class="mt-0.5 text-[11px]" :class="slot.isBooked ? 'text-amber-700' : slot.isActive ? 'text-green-deep' : 'text-ink-muted'">
                  {{ slot.isBooked ? `رزرو: ${slot.booking?.firstName} ${slot.booking?.lastName}` : slot.isActive ? 'آزاد' : 'غیرفعال' }}
                </p>
              </div>
              <div class="flex shrink-0 gap-1">
                <button
                  v-if="can('edit') && !slot.isBooked"
                  type="button"
                  class="rounded-lg px-2 py-1 text-[11px] font-medium ring-1 ring-mist hover:bg-mist"
                  @click="toggleActive(slot)"
                >
                  {{ slot.isActive ? 'غیرفعال' : 'فعال' }}
                </button>
                <button
                  v-if="can('delete') && !slot.isBooked"
                  type="button"
                  class="rounded-lg px-2 py-1 text-[11px] font-medium text-red-600 ring-1 ring-red-100 hover:bg-red-50"
                  @click="remove(slot)"
                >
                  حذف
                </button>
              </div>
            </li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>
