import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from './base.entity';

@Entity('environments')
export class Environment extends BaseEntity {
  @Column({ type: 'varchar', length: 50, name: 'name', unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, name: 'description', nullable: true })
  description: string;

  @Column({ type: 'boolean', name: 'is_production', default: false })
  isProduction: boolean;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;
}