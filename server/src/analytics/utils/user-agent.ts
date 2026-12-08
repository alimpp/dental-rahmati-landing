export type DeviceKind = 'mobile' | 'tablet' | 'desktop' | 'bot' | 'unknown'

export interface ParsedUserAgent {
  device: DeviceKind
  deviceLabel: string
  os: string
  browser: string
  browserVersion: string
  raw: string
}

const DEVICE_FA: Record<DeviceKind, string> = {
  mobile: 'موبایل',
  tablet: 'تبلت',
  desktop: 'دسکتاپ',
  bot: 'ربات',
  unknown: 'نامشخص',
}

export function deviceKindLabel(kind: string | null | undefined): string {
  if (!kind) return DEVICE_FA.unknown
  return DEVICE_FA[kind as DeviceKind] || kind
}

export function parseUserAgent(raw?: string | null): ParsedUserAgent {
  const ua = (raw || '').trim().slice(0, 512)
  if (!ua) {
    return {
      device: 'unknown',
      deviceLabel: DEVICE_FA.unknown,
      os: 'نامشخص',
      browser: 'نامشخص',
      browserVersion: '',
      raw: '',
    }
  }

  const lower = ua.toLowerCase()
  const device = detectDevice(lower, ua)
  const os = detectOs(lower, ua)
  const { browser, browserVersion } = detectBrowser(ua, lower)

  return {
    device,
    deviceLabel: DEVICE_FA[device],
    os,
    browser,
    browserVersion,
    raw: ua,
  }
}

function detectDevice(lower: string, ua: string): DeviceKind {
  if (
    /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|wget|curl|python-requests|scrapy/i.test(
      ua,
    )
  ) {
    return 'bot'
  }
  if (/ipad|tablet|kindle|silk|playbook|nexus 7|nexus 9|sm-t/i.test(ua)) {
    return 'tablet'
  }
  if (/android/i.test(ua) && !/mobile/i.test(ua)) {
    return 'tablet'
  }
  if (
    /iphone|ipod|android.*mobile|windows phone|blackberry|bb10|opera mini|opera mobi|mobile/i.test(
      lower,
    )
  ) {
    return 'mobile'
  }
  return 'desktop'
}

function detectOs(lower: string, ua: string): string {
  if (/android/i.test(ua)) {
    const m = ua.match(/Android\s+([\d._]+)/i)
    return m?.[1] ? `Android ${m[1].replace(/_/g, '.')}` : 'Android'
  }
  if (/iphone|ipad|ipod/i.test(ua)) {
    const m = ua.match(/OS\s+([\d_]+)/i)
    return m?.[1] ? `iOS ${m[1].replace(/_/g, '.')}` : 'iOS'
  }
  if (/windows nt 10/i.test(ua)) return 'Windows 10/11'
  if (/windows nt 6\.3/i.test(ua)) return 'Windows 8.1'
  if (/windows nt 6\.2/i.test(ua)) return 'Windows 8'
  if (/windows nt 6\.1/i.test(ua)) return 'Windows 7'
  if (/windows/i.test(ua)) return 'Windows'
  if (/mac os x/i.test(ua)) {
    const m = ua.match(/Mac OS X\s+([\d_]+)/i)
    return m?.[1] ? `macOS ${m[1].replace(/_/g, '.')}` : 'macOS'
  }
  if (/cros/i.test(lower)) return 'Chrome OS'
  if (/linux/i.test(lower)) return 'Linux'
  return 'نامشخص'
}

function detectBrowser(ua: string, lower: string): { browser: string; browserVersion: string } {
  const pick = (name: string, re: RegExp) => {
    const m = ua.match(re)
    return { browser: name, browserVersion: m?.[1] || '' }
  }

  if (/edg(?:e|a|ios)?\//i.test(ua)) return pick('Edge', /(?:Edg|Edge|Edga|EdgiOS)\/([\d.]+)/i)
  if (/opr\/|opera/i.test(lower)) return pick('Opera', /(?:OPR|Opera)\/([\d.]+)/i)
  if (/samsungbrowser\//i.test(lower)) return pick('Samsung Internet', /SamsungBrowser\/([\d.]+)/i)
  if (/firefox\/|fxios\//i.test(lower)) return pick('Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/i)
  if (/crios\//i.test(lower)) return pick('Chrome', /CriOS\/([\d.]+)/i)
  if (/chrome\//i.test(lower) && !/chromium/i.test(lower)) {
    return pick('Chrome', /Chrome\/([\d.]+)/i)
  }
  if (/safari\//i.test(lower) && /version\//i.test(lower)) {
    return pick('Safari', /Version\/([\d.]+)/i)
  }
  if (/safari\//i.test(lower)) return { browser: 'Safari', browserVersion: '' }
  if (/msie |trident\//i.test(lower)) return pick('Internet Explorer', /(?:MSIE |rv:)([\d.]+)/i)
  return { browser: 'نامشخص', browserVersion: '' }
}
