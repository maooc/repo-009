import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { User } from './user.entity';
import { ReleaseRequest } from './release-request.entity';

export enum AuditAction {
  CREATE_RELEASE_REQUEST = 'create_release_request',
  APPROVE_RELEASE = 'approve_release',
  REJECT_RELEASE = 'reject_release',
  TRIGGER_DEPLOYMENT = 'trigger_deployment',
  DEPLOYMENT_SUCCESS = 'deployment_success',
  DEPLOYMENT_FAILED = 'deployment_failed',
  SUBMIT_ROLLBACK = 'submit_rollback',
  CLOSE_RELEASE = 'close_release',
}

@Entity('audit_logs')
export class AuditLog extends BaseEntity {
  @Column({
    type: 'enum',
    enum: AuditAction,
    name: 'action',
  })
  action: AuditAction;

  @Column({ type: 'text', name: 'description' })
  description: string;

  @Column({ type: 'json', name: 'details', nullable: true })
  details: Record<string, any>;

  @Column({
    type: 'enum',
    enum: ReleaseStatus,
    name: 'from_status',
    nullable: true,
  })
  fromStatus: ReleaseStatus;

  @Column({
    type: 'enum',
    enum: ReleaseStatus,
    name: 'to_status',
    nullable: true,
  })
  toStatus: ReleaseStatus;

  @Column({ type: 'uuid', name: 'user_id', nullable: true })
  userId: string;

  @Column({ type: 'uuid', name: 'release_request_id', nullable: true })
  releaseRequestId: string;

  @ManyToOne(() => User, (user) => user.auditLogs, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => ReleaseRequest, (releaseRequest) => releaseRequest.auditLogs, { nullable: true })
  @JoinColumn({ name: 'release_request_id' })
  releaseRequest: ReleaseRequest;
}
