<script setup lang="ts">
import { adminModule } from '~/modules'

definePageMeta({
  layout: 'auth',
  robots: false,
})

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const showPassword = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  const response = await adminModule.controller.login({
    username: username.value.trim(),
    password: password.value,
  })
  loading.value = false
  if (!response.success) {
    error.value = response.message || 'ورود ناموفق بود'
    return
  }
  await navigateTo('/admin')
}
</script>

<template>
  <div class="login-page">
    <div class="login-page__glow login-page__glow--a" aria-hidden="true" />
    <div class="login-page__glow login-page__glow--b" aria-hidden="true" />
    <div class="login-page__grid" aria-hidden="true" />

    <div class="login-shell">
      <aside class="login-brand">
        <div class="login-brand__top">
          <img
            src="/images/logo.svg?v=2"
            alt="لوگوی کلینیک دکتر امیر رحمتی"
            class="login-brand__logo"
            width="56"
            height="56"
          >
          <div>
            <p class="login-brand__name">دکتر امیر رحمتی</p>
            <p class="login-brand__tag">کلینیک دندان‌پزشکی دیجیتال</p>
          </div>
        </div>

        <div class="login-brand__copy">
          <p class="login-brand__eyebrow">Admin Console</p>
          <h2 class="login-brand__title">
            پنل مدیریت
            <span>محتوا و نوبت</span>
          </h2>
          <p class="login-brand__text">
            بنر، خدمات، مقالات، نمونه کارها و نوبت‌ها را از یک فضای امن مدیریت کنید.
          </p>
        </div>

        <ul class="login-brand__points">
          <li>دسترسی سطح‌بندی‌شده برای هر ادمین</li>
          <li>ثبت تاریخچه تغییرات</li>
          <li>مدیریت نوبت برای همه روزها</li>
        </ul>
      </aside>

      <section class="login-card">
        <div class="login-card__head">
          <p class="login-card__eyebrow">ورود امن</p>
          <h1 class="login-card__title">ورود به پنل ادمین</h1>
          <p class="login-card__sub">
            نام کاربری و رمز عبور خود را وارد کنید.
          </p>
        </div>

        <form class="login-form" @submit.prevent="submit">
          <label class="login-field">
            <span class="login-field__label">نام کاربری</span>
            <input
              v-model="username"
              class="login-field__input"
              autocomplete="username"
              inputmode="text"
              autocapitalize="off"
              spellcheck="false"
              placeholder="username"
            >
          </label>

          <label class="login-field">
            <span class="login-field__label">رمز عبور</span>
            <div class="login-field__pass">
              <input
                v-model="password"
                class="login-field__input login-field__input--pass"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="••••••••"
              >
              <button
                class="login-field__eye"
                type="button"
                :aria-label="showPassword ? 'پنهان کردن رمز' : 'نمایش رمز'"
                @click="showPassword = !showPassword"
              >
                <span
                  class="login-field__eye-icon"
                  :style="{
                    maskImage: `url(${showPassword ? '/icons/eye-off.svg' : '/icons/eye.svg'})`,
                    WebkitMaskImage: `url(${showPassword ? '/icons/eye-off.svg' : '/icons/eye.svg'})`,
                  }"
                  aria-hidden="true"
                />
              </button>
            </div>
          </label>

          <p v-if="error" class="login-error">{{ error }}</p>

          <button
            class="login-submit"
            :disabled="loading || !username.trim() || !password"
            type="submit"
          >
            <span>{{ loading ? 'در حال ورود…' : 'ورود به پنل' }}</span>
          </button>
        </form>

        <NuxtLink to="/" class="login-back">
          بازگشت به وب‌سایت
        </NuxtLink>
      </section>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  min-height: 100dvh;
  overflow: hidden;
  background:
    radial-gradient(120% 80% at 100% 0%, rgba(34, 211, 238, 0.18), transparent 55%),
    radial-gradient(90% 70% at 0% 100%, rgba(15, 118, 110, 0.22), transparent 50%),
    linear-gradient(160deg, #07141a 0%, #0b1f24 42%, #102a2f 100%);
  color: #f8fafc;
}

.login-page__glow {
  pointer-events: none;
  position: absolute;
  border-radius: 999px;
  filter: blur(48px);
  opacity: 0.55;
}

.login-page__glow--a {
  inset-inline-start: -8rem;
  top: 10%;
  width: 18rem;
  height: 18rem;
  background: rgba(34, 211, 238, 0.35);
}

.login-page__glow--b {
  inset-inline-end: -6rem;
  bottom: 8%;
  width: 16rem;
  height: 16rem;
  background: rgba(15, 118, 110, 0.45);
}

.login-page__grid {
  pointer-events: none;
  position: absolute;
  inset: 0;
  opacity: 0.18;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(circle at center, black 35%, transparent 85%);
}

.login-shell {
  position: relative;
  z-index: 1;
  display: grid;
  min-height: 100dvh;
  width: min(1040px, calc(100% - 1.5rem));
  margin-inline: auto;
  align-items: center;
  gap: 1.25rem;
  padding-block: 1.25rem;
}

.login-brand {
  display: none;
}

.login-card {
  width: 100%;
  border-radius: 1.75rem;
  background: rgba(255, 255, 255, 0.96);
  color: #0f172a;
  box-shadow:
    0 30px 80px -40px rgba(0, 0, 0, 0.55),
    0 0 0 1px rgba(255, 255, 255, 0.08);
  padding: 1.35rem 1.2rem 1.4rem;
  backdrop-filter: blur(18px);
}

.login-card__eyebrow,
.login-brand__eyebrow {
  margin: 0;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #0f766e;
}

.login-card__title {
  margin: 0.45rem 0 0;
  font-size: 1.55rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.login-card__sub {
  margin: 0.45rem 0 0;
  font-size: 0.875rem;
  line-height: 1.7;
  color: #64748b;
}

.login-form {
  display: grid;
  gap: 0.95rem;
  margin-top: 1.4rem;
}

.login-field__label {
  display: block;
  margin-bottom: 0.4rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}

.login-field__input {
  width: 100%;
  border: 0;
  border-radius: 1rem;
  background: #f1f5f9;
  color: #0f172a;
  font-size: 16px;
  line-height: 1.4;
  padding: 0.95rem 1rem;
  box-shadow: inset 0 0 0 1px #e2e8f0;
  outline: none;
  transition: background-color 0.18s ease, box-shadow 0.18s ease;
}

.login-field__pass {
  position: relative;
}

.login-field__input--pass {
  padding-inline-start: 3rem;
}

.login-field__eye {
  position: absolute;
  inset-inline-start: 0.35rem;
  top: 50%;
  display: inline-flex;
  width: 2.35rem;
  height: 2.35rem;
  transform: translateY(-50%);
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 0.8rem;
  background: transparent;
  color: #64748b;
}

.login-field__eye-icon {
  display: inline-block;
  width: 1.15rem;
  height: 1.15rem;
  background: currentColor;
  mask-repeat: no-repeat;
  -webkit-mask-repeat: no-repeat;
  mask-position: center;
  -webkit-mask-position: center;
  mask-size: contain;
  -webkit-mask-size: contain;
}

.login-error {
  margin: 0;
  font-size: 0.875rem;
  color: #dc2626;
}

.login-submit {
  margin-top: 0.15rem;
  width: 100%;
  border: 0;
  border-radius: 1rem;
  background: linear-gradient(135deg, #0f766e 0%, #0d9488 55%, #14b8a6 100%);
  color: #f8fafc;
  font-size: 0.95rem;
  font-weight: 700;
  padding: 0.95rem 1rem;
  box-shadow: 0 16px 30px -18px rgba(15, 118, 110, 0.9);
  transition: transform 0.18s ease, filter 0.18s ease, opacity 0.18s ease;
}

.login-submit:disabled {
  opacity: 0.55;
}

.login-back {
  display: inline-block;
  margin-top: 1.1rem;
  font-size: 0.8rem;
  color: #64748b;
  text-decoration: none;
}

.login-back:hover {
  color: #0f766e;
}

@media (min-width: 768px) {
  .login-shell {
    grid-template-columns: 1.05fr 0.95fr;
    gap: 1.5rem;
    padding-block: 2rem;
    width: min(1080px, calc(100% - 2.5rem));
  }

  .login-brand {
    display: flex;
    min-height: 34rem;
    flex-direction: column;
    justify-content: space-between;
    border-radius: 1.9rem;
    padding: 1.75rem;
    background:
      linear-gradient(160deg, rgba(7, 20, 26, 0.35), rgba(15, 118, 110, 0.18)),
      rgba(255, 255, 255, 0.04);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  }

  .login-brand__top {
    display: flex;
    align-items: center;
    gap: 0.85rem;
  }

  .login-brand__logo {
    width: 3.5rem;
    height: 3.5rem;
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.08);
    box-shadow: 0 0 0 1px rgba(34, 211, 238, 0.28);
  }

  .login-brand__name {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 800;
  }

  .login-brand__tag {
    margin: 0.2rem 0 0;
    font-size: 0.8rem;
    color: #67e8f9;
  }

  .login-brand__eyebrow {
    color: #67e8f9;
  }

  .login-brand__title {
    margin: 0.7rem 0 0;
    font-size: clamp(1.9rem, 2.4vw, 2.55rem);
    font-weight: 800;
    line-height: 1.25;
    letter-spacing: -0.03em;
  }

  .login-brand__title span {
    display: block;
    color: #99f6e4;
  }

  .login-brand__text {
    margin: 0.9rem 0 0;
    max-width: 28rem;
    font-size: 0.95rem;
    line-height: 1.9;
    color: rgba(248, 250, 252, 0.78);
  }

  .login-brand__points {
    margin: 1.5rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.65rem;
  }

  .login-brand__points li {
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.06);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    padding: 0.85rem 1rem;
    font-size: 0.875rem;
    line-height: 1.7;
    color: rgba(248, 250, 252, 0.9);
  }

  .login-card {
    padding: 2rem 1.75rem 1.75rem;
    border-radius: 1.9rem;
  }

  .login-card__title {
    font-size: 1.85rem;
  }

  .login-field__input:focus {
    background: #fff;
    box-shadow: inset 0 0 0 1px rgba(15, 118, 110, 0.45), 0 0 0 4px rgba(15, 118, 110, 0.12);
  }

  .login-submit:hover:not(:disabled) {
    transform: translateY(-1px);
    filter: brightness(1.05);
  }
}

/* Mobile: no focus ring / glow on inputs (also helps avoid iOS zoom flash) */
@media (max-width: 767px) {
  .login-field__input,
  .login-field__input:focus,
  .login-field__input:focus-visible {
    outline: none !important;
    box-shadow: inset 0 0 0 1px #e2e8f0 !important;
    background: #f1f5f9 !important;
  }

  .login-submit:active {
    transform: none;
  }

  .login-card__head::before {
    content: '';
    display: block;
    width: 2.75rem;
    height: 0.28rem;
    border-radius: 999px;
    margin: 0 auto 1rem;
    background: linear-gradient(90deg, #0f766e, #22d3ee);
  }

  .login-card__head {
    text-align: center;
  }
}
</style>
