import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ReleaseRequest } from './release-request.entity';

@Entity('applications')
export class Application extends BaseEntity {
  @Column({ type: 'varchar', length: 100, name: 'name', unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, name: 'description', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 255, name: 'git_repository', nullable: true })
  gitRepository: string;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => ReleaseRequest, (releaseRequest) => releaseRequest.application)
  releaseRequests: ReleaseRequest[];
}