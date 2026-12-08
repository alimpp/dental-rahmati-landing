import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article } from '../article/entities/article.entity';
import { Banner } from '../banner/entities/banner.entity';
import { Guide } from '../guide/entities/guide.entity';
import { Inquiry } from '../inquiry/entities/inquiry.entity';
import { Service } from '../service/entities/service.entity';
import { TrackViewDto } from './dto/track-view.dto';
import { PageView } from './entities/page-view.entity';
import { PageViewDevice } from './entities/page-view-device.entity';
import { deviceKindLabel, parseUserAgent } from './utils/user-agent';

const PAGE_LABELS: Record<string, string> = {
  '/': 'خانه',
  '/about': 'درباره ما',
  '/articles': 'مقالات',
  '/guides': 'راهنماها',
  '/portfolio': 'نمونه کارها',
  '/contact': 'تماس',
  '/consultation': 'مشاوره',
  '/clinic': 'کلینیک ما',
  '/practice-areas': 'خدمات',
};

@Injectable()
export class AnalyticsService implements OnModuleInit {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @InjectRepository(PageView)
    private readonly viewRepository: Repository<PageView>,
    @InjectRepository(PageViewDevice)
    private readonly deviceRepository: Repository<PageViewDevice>,
    @InjectRepository(Article)
    private readonly articleRepository: Repository<Article>,
    @InjectRepository(Banner)
    private readonly bannerRepository: Repository<Banner>,
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
    @InjectRepository(Guide)
    private readonly guideRepository: Repository<Guide>,
    @InjectRepository(Inquiry)
    private readonly inquiryRepository: Repository<Inquiry>,
  ) {}

  async onModuleInit() {
    // Production has DB_SYNCHRONIZE=false — ensure device dedupe table exists.
    try {
      await this.deviceRepository.query(`
        CREATE TABLE IF NOT EXISTS page_view_devices (
          id uuid PRIMARY KEY,
          path varchar(240) NOT NULL,
          day varchar(10) NOT NULL,
          visitor_key varchar(64) NOT NULL,
          device_type varchar(24),
          os_name varchar(64),
          browser_name varchar(64),
          browser_version varchar(32),
          user_agent varchar(512),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await this.deviceRepository.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS uq_page_view_devices_path_day_visitor
          ON page_view_devices (path, day, visitor_key);
      `);
      await this.deviceRepository.query(`
        CREATE INDEX IF NOT EXISTS idx_page_view_devices_day
          ON page_view_devices (day);
      `);
      for (const sql of [
        `ALTER TABLE page_view_devices ADD COLUMN IF NOT EXISTS device_type varchar(24)`,
        `ALTER TABLE page_view_devices ADD COLUMN IF NOT EXISTS os_name varchar(64)`,
        `ALTER TABLE page_view_devices ADD COLUMN IF NOT EXISTS browser_name varchar(64)`,
        `ALTER TABLE page_view_devices ADD COLUMN IF NOT EXISTS browser_version varchar(32)`,
        `ALTER TABLE page_view_devices ADD COLUMN IF NOT EXISTS user_agent varchar(512)`,
      ]) {
        await this.deviceRepository.query(sql);
      }
    }
    catch (err) {
      this.logger.warn(
        `page_view_devices bootstrap skipped: ${err instanceof Error ? err.message : err}`,
      );
    }
  }

  normalizePath(raw: string): string | null {
    let path = raw.trim();
    if (!path.startsWith('/')) path = `/${path}`;
    const q = path.indexOf('?');
    if (q >= 0) path = path.slice(0, q);
    if (path.startsWith('/admin') || path.startsWith('/api') || path.startsWith('/_')) {
      return null;
    }
    if (path.includes('.')) return null;
    path = path.replace(/\/{2,}/g, '/');
    if (path.length > 1) path = path.replace(/\/$/, '');
    return path.slice(0, 240) || '/';
  }

  async track(dto: TrackViewDto, userAgentHeader?: string) {
    const path = this.normalizePath(dto.path);
    if (!path) return { tracked: false };
    const day = this.today();
    const visitorKey = this.normalizeVisitor(dto.visitorId);
    if (!visitorKey) return { tracked: false };

    // Each device counts once per path per calendar day.
    const seen = await this.deviceRepository.findOne({
      where: { path, day, visitorKey },
    });
    if (seen) return { tracked: false, duplicate: true };

    const ua = parseUserAgent(userAgentHeader);
    try {
      await this.deviceRepository.save(
        this.deviceRepository.create({
          path,
          day,
          visitorKey,
          deviceType: ua.device,
          osName: ua.os,
          browserName: ua.browser,
          browserVersion: ua.browserVersion,
          userAgent: ua.raw,
        }),
      );
    } catch {
      // Race: unique violation → already counted
      return { tracked: false, duplicate: true };
    }

    const existing = await this.viewRepository.findOne({ where: { path, day } });
    if (existing) {
      existing.count += 1;
      await this.viewRepository.save(existing);
    } else {
      await this.viewRepository.save(
        this.viewRepository.create({ path, day, count: 1 }),
      );
    }
    return { tracked: true };
  }

  private normalizeVisitor(raw?: string) {
    const value = (raw || '').trim().slice(0, 64);
    if (!value || value.length < 8) return null;
    if (!/^[a-zA-Z0-9_-]+$/.test(value)) return null;
    return value;
  }

  async dashboard() {
    const days = this.lastDays(14);
    const rows = await this.viewRepository.find();
    const today = this.today();
    const weekStart = days[days.length - 7] ?? today;

    let visits = 0;
    let visitsToday = 0;
    let visitsWeek = 0;
    let articleVisits = 0;
    const byDay = new Map<string, { visits: number; articleVisits: number }>();
    const byPath = new Map<string, number>();
    const byArticle = new Map<string, number>();

    for (const row of rows) {
      visits += row.count;
      if (row.day === today) visitsToday += row.count;
      if (row.day >= weekStart) visitsWeek += row.count;
      const isArticle = row.path.startsWith('/articles');
      if (isArticle) articleVisits += row.count;

      const dayBucket = byDay.get(row.day) ?? { visits: 0, articleVisits: 0 };
      dayBucket.visits += row.count;
      if (isArticle) dayBucket.articleVisits += row.count;
      byDay.set(row.day, dayBucket);

      byPath.set(row.path, (byPath.get(row.path) ?? 0) + row.count);
      if (row.path.startsWith('/articles/') && row.path !== '/articles') {
        byArticle.set(row.path, (byArticle.get(row.path) ?? 0) + row.count);
      }
    }

    const [articleRows, serviceRows, guideRows] = await Promise.all([
      this.articleRepository.find({ select: { slug: true, title: true } }),
      this.serviceRepository.find({ select: { slug: true, title: true } }),
      this.guideRepository.find({ select: { slug: true, title: true } }),
    ]);

    const labels = {
      articles: new Map(articleRows.map((item) => [item.slug, item.title])),
      services: new Map(serviceRows.map((item) => [item.slug, item.title])),
      guides: new Map(guideRows.map((item) => [item.slug, item.title])),
    };

    const series = days.map((day) => ({
      day,
      visits: byDay.get(day)?.visits ?? 0,
      articleVisits: byDay.get(day)?.articleVisits ?? 0,
    }));

    const pages = [...byPath.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([path, count]) => ({
        path,
        label: this.labelFor(path, labels),
        visits: count,
      }));

    const articles = [...byArticle.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([path, count]) => ({
        path,
        label: this.labelFor(path, labels),
        visits: count,
      }));

    const devicesToday = await this.deviceRepository.count({ where: { day: today } });
    const devicesWeek = await this.deviceRepository
      .createQueryBuilder('d')
      .where('d.day >= :weekStart', { weekStart })
      .getCount();

    const [articlesCount, banners, services, guides, inquiries] =
      await Promise.all([
        this.articleRepository.count(),
        this.bannerRepository.count(),
        this.serviceRepository.count(),
        this.guideRepository.count(),
        this.inquiryRepository.count(),
      ]);

    return {
      totals: {
        visits,
        visitsToday,
        visitsWeek,
        articleVisits,
        devicesToday,
        devicesWeek,
        uniquePaths: byPath.size,
        articles: articlesCount,
        banners,
        services,
        guides,
        inquiries,
      },
      series,
      pages,
      articles,
    };
  }

  /**
   * Exact visit timestamps for a report bucket (day / week / month).
   * Uses page_view_devices.created_at — first hit of that device+path that day.
   */
  async dayDetail(
    bucket: string,
    range: 'daily' | 'weekly' | 'monthly' = 'daily',
  ) {
    const { from, to, label } = this.bucketBounds(bucket, range);
    const rows = await this.deviceRepository
      .createQueryBuilder('d')
      .where('d.day >= :from AND d.day <= :to', { from, to })
      .orderBy('d.created_at', 'ASC')
      .getMany();

    const [articleRows, serviceRows, guideRows] = await Promise.all([
      this.articleRepository.find({ select: { slug: true, title: true } }),
      this.serviceRepository.find({ select: { slug: true, title: true } }),
      this.guideRepository.find({ select: { slug: true, title: true } }),
    ]);
    const labels = {
      articles: new Map(articleRows.map((item) => [item.slug, item.title])),
      services: new Map(serviceRows.map((item) => [item.slug, item.title])),
      guides: new Map(guideRows.map((item) => [item.slug, item.title])),
    };

    const timeFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const timeShortFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const visits = rows.map((row) => {
      const at = row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
      const device = row.deviceType || 'unknown';
      const browser = row.browserName || 'نامشخص';
      const browserVersion = row.browserVersion || '';
      const os = row.osName || 'نامشخص';
      return {
        id: row.id,
        path: row.path,
        label: this.labelFor(row.path, labels),
        day: row.day,
        at: at.toISOString(),
        time: timeFmt.format(at),
        timeShort: timeShortFmt.format(at),
        device,
        deviceLabel: deviceKindLabel(device),
        os,
        browser,
        browserVersion,
        browserLabel: browserVersion ? `${browser} ${browserVersion}` : browser,
      };
    });

    return {
      bucket,
      range,
      from,
      to,
      label,
      total: visits.length,
      breakdown: this.clientBreakdown(rows),
      visits,
    };
  }

  private clientBreakdown(rows: PageViewDevice[]) {
    const countMap = (pick: (row: PageViewDevice) => string) => {
      const map = new Map<string, number>();
      for (const row of rows) {
        const key = pick(row);
        map.set(key, (map.get(key) ?? 0) + 1);
      }
      return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([key, count]) => ({ key, count }));
    };

    return {
      devices: countMap((row) => deviceKindLabel(row.deviceType || 'unknown')),
      os: countMap((row) => row.osName || 'نامشخص'),
      browsers: countMap((row) => {
        const name = row.browserName || 'نامشخص';
        return row.browserVersion ? `${name} ${row.browserVersion.split('.')[0]}` : name;
      }),
    };
  }

  private bucketBounds(
    bucket: string,
    range: 'daily' | 'weekly' | 'monthly',
  ): { from: string; to: string; label: string } {
    if (range === 'monthly' || /^\d{4}-\d{2}$/.test(bucket)) {
      const [year, month] = bucket.slice(0, 7).split('-').map(Number);
      const from = `${year}-${String(month).padStart(2, '0')}-01`;
      const last = new Date(year!, month!, 0).getDate();
      const to = `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
      return { from, to, label: bucket.slice(0, 7) };
    }
    if (range === 'weekly') {
      const from = bucket.slice(0, 10);
      const end = new Date(`${from}T12:00:00`);
      end.setDate(end.getDate() + 6);
      const to = end.toISOString().slice(0, 10);
      return { from, to, label: from };
    }
    const day = bucket.slice(0, 10);
    return { from: day, to: day, label: day };
  }

  async reports(range: 'daily' | 'weekly' | 'monthly' = 'daily') {
    const rows = await this.viewRepository.find();
    const buckets = this.periodKeys(range);
    const bucketSet = new Set(buckets);
    const byBucket = new Map<string, { visits: number; articleVisits: number }>();
    const byPath = new Map<string, number>();
    let visits = 0;
    let articleVisits = 0;
    let prevVisits = 0;

    const prevBuckets = this.previousPeriodKeys(range, buckets);
    const prevSet = new Set(prevBuckets);

    for (const row of rows) {
      const key = this.bucketKey(row.day, range);
      if (prevSet.has(key)) prevVisits += row.count;
      if (!bucketSet.has(key)) continue;
      visits += row.count;
      const isArticle = row.path.startsWith('/articles');
      if (isArticle) articleVisits += row.count;
      const dayBucket = byBucket.get(key) ?? { visits: 0, articleVisits: 0 };
      dayBucket.visits += row.count;
      if (isArticle) dayBucket.articleVisits += row.count;
      byBucket.set(key, dayBucket);
      byPath.set(row.path, (byPath.get(row.path) ?? 0) + row.count);
    }

    const [articleRows, serviceRows, guideRows] = await Promise.all([
      this.articleRepository.find({ select: { slug: true, title: true } }),
      this.serviceRepository.find({ select: { slug: true, title: true } }),
      this.guideRepository.find({ select: { slug: true, title: true } }),
    ]);
    const labels = {
      articles: new Map(articleRows.map((item) => [item.slug, item.title])),
      services: new Map(serviceRows.map((item) => [item.slug, item.title])),
      guides: new Map(guideRows.map((item) => [item.slug, item.title])),
    };

    const changePercent =
      prevVisits === 0 ? (visits > 0 ? 100 : 0) : ((visits - prevVisits) / prevVisits) * 100;

    const firstBucket = this.bucketBounds(buckets[0] || this.today(), range);
    const lastBucket = this.bucketBounds(
      buckets[buckets.length - 1] || this.today(),
      range,
    );
    const deviceRows = await this.deviceRepository
      .createQueryBuilder('d')
      .where('d.day >= :from AND d.day <= :to', {
        from: firstBucket.from,
        to: lastBucket.to,
      })
      .getMany();
    const periodDevices = deviceRows.filter((row) =>
      bucketSet.has(this.bucketKey(row.day, range)),
    );

    return {
      range,
      totals: {
        visits,
        articleVisits,
        uniquePaths: byPath.size,
        prevVisits,
        changePercent: Math.round(changePercent * 10) / 10,
      },
      series: buckets.map((day) => ({
        day,
        visits: byBucket.get(day)?.visits ?? 0,
        articleVisits: byBucket.get(day)?.articleVisits ?? 0,
      })),
      pages: [...byPath.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 25)
        .map(([path, count]) => ({
          path,
          label: this.labelFor(path, labels),
          visits: count,
        })),
      breakdown: this.clientBreakdown(periodDevices),
      note: 'هر دستگاه در هر صفحه، حداکثر یک‌بار در روز شمارش می‌شود.',
    };
  }

  private labelFor(
    path: string,
    labels: {
      articles: Map<string, string>;
      services: Map<string, string>;
      guides: Map<string, string>;
    },
  ) {
    if (PAGE_LABELS[path]) return PAGE_LABELS[path];
    if (path.startsWith('/articles/')) {
      const slug = decodeURIComponent(path.slice('/articles/'.length));
      return labels.articles.get(slug) || `مقاله ${slug}`;
    }
    if (path.startsWith('/guides/')) {
      const slug = decodeURIComponent(path.slice('/guides/'.length));
      return labels.guides.get(slug) || `راهنما ${slug}`;
    }
    if (path.startsWith('/guides')) {
      return 'راهنماها';
    }
    if (path.startsWith('/catalog')) {
      return 'مقالات';
    }
    if (path.startsWith('/portfolio/')) {
      const slug = decodeURIComponent(path.slice('/portfolio/'.length));
      return `نمونه کار ${slug}`;
    }
    if (path.startsWith('/practice-areas/')) {
      const slug = decodeURIComponent(path.slice('/practice-areas/'.length));
      return labels.services.get(slug) || `خدمت ${slug}`;
    }
    return path;
  }

  private today() {
    return new Date().toISOString().slice(0, 10);
  }

  private lastDays(count: number) {
    const days: string[] = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
    return days;
  }

  private weekStart(iso: string) {
    const d = new Date(`${iso}T12:00:00`);
    const offset = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - offset);
    return d.toISOString().slice(0, 10);
  }

  private bucketKey(iso: string, range: 'daily' | 'weekly' | 'monthly') {
    if (range === 'weekly') return this.weekStart(iso);
    if (range === 'monthly') return iso.slice(0, 7);
    return iso;
  }

  private periodKeys(range: 'daily' | 'weekly' | 'monthly') {
    if (range === 'daily') return this.lastDays(30);
    if (range === 'monthly') {
      const keys: string[] = [];
      const now = new Date();
      for (let i = 11; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
      return keys;
    }
    const keys: string[] = [];
    const today = this.today();
    let cursor = this.weekStart(today);
    for (let i = 0; i < 12; i += 1) {
      keys.unshift(cursor);
      const d = new Date(`${cursor}T12:00:00`);
      d.setDate(d.getDate() - 7);
      cursor = d.toISOString().slice(0, 10);
    }
    return keys;
  }

  private previousPeriodKeys(
    range: 'daily' | 'weekly' | 'monthly',
    current: string[],
  ) {
    if (!current.length) return [];
    if (range === 'daily') {
      const first = new Date(`${current[0]}T12:00:00`);
      first.setDate(first.getDate() - 1);
      const days: string[] = [];
      for (let i = current.length - 1; i >= 0; i -= 1) {
        const d = new Date(first);
        d.setDate(first.getDate() - i);
        days.push(d.toISOString().slice(0, 10));
      }
      return days;
    }
    if (range === 'weekly') {
      const keys: string[] = [];
      let cursor = current[0];
      for (let i = 0; i < current.length; i += 1) {
        const d = new Date(`${cursor}T12:00:00`);
        d.setDate(d.getDate() - 7);
        cursor = d.toISOString().slice(0, 10);
        keys.unshift(cursor);
      }
      return keys;
    }
    const keys: string[] = [];
    const [year, month] = current[0].split('-').map(Number);
    const start = new Date(year, month - 1 - current.length, 1);
    for (let i = 0; i < current.length; i += 1) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    return keys;
  }
}
