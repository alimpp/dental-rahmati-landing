import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/** One row = one device counted for a path on a calendar day. */
@Entity('page_view_devices')
@Unique(['path', 'day', 'visitorKey'])
@Index(['day'])
@Index(['path', 'day'])
export class PageViewDevice {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 240 })
  path!: string;

  @Column({ length: 10 })
  day!: string;

  @Column({ name: 'visitor_key', length: 64 })
  visitorKey!: string;

  /** mobile | tablet | desktop | bot | unknown */
  @Column('varchar', { name: 'device_type', length: 24, nullable: true })
  deviceType!: string;

  @Column('varchar', { name: 'os_name', length: 64, nullable: true })
  osName!: string;

  @Column('varchar', { name: 'browser_name', length: 64, nullable: true })
  browserName!: string;

  @Column('varchar', { name: 'browser_version', length: 32, nullable: true })
  browserVersion!: string;

  @Column('varchar', { name: 'user_agent', length: 512, nullable: true })
  userAgent!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
