import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { User } from './user.entity';
import { Application } from './application.entity';
import { Environment } from './environment.entity';
import { ApprovalRecord } from './approval-record.entity';
import { DeploymentRecord } from './deployment-record.entity';
import { AuditLog } from './audit-log.entity';

@Entity('release_requests')
export class ReleaseRequest extends BaseEntity {
  @Column({ type: 'varchar', length: 100, name: 'title' })
  title: string;

  @Column({ type: 'text', name: 'description', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: ReleaseStatus,
    name: 'status',
    default: ReleaseStatus.SUBMITTED,
  })
  status: ReleaseStatus;

  @Column({ type: 'varchar', length: 100, name: 'version' })
  version: string;

  @Column({ type: 'varchar', length: 255, name: 'build_artifact_url', nullable: true })
  buildArtifactUrl: string;

  @Column({ type: 'varchar', length: 100, name: 'pipeline_run_id', unique: true, nullable: true })
  pipelineRunId: string;

  @Column({ type: 'text', name: 'rollback_note', nullable: true })
  rollbackNote: string;

  @Column({ type: 'uuid', name: 'submitter_id' })
  submitterId: string;

  @Column({ type: 'uuid', name: 'application_id' })
  applicationId: string;

  @Column({ type: 'uuid', name: 'environment_id' })
  environmentId: string;

  @Column({ type: 'timestamp', name: 'submitted_at', nullable: true })
  submittedAt: Date;

  @Column({ type: 'timestamp', name: 'approved_at', nullable: true })
  approvedAt: Date;

  @Column({ type: 'timestamp', name: 'rejected_at', nullable: true })
  rejectedAt: Date;

  @Column({ type: 'timestamp', name: 'deploying_at', nullable: true })
  deployingAt: Date;

  @Column({ type: 'timestamp', name: 'deployed_at', nullable: true })
  deployedAt: Date;

  @Column({ type: 'timestamp', name: 'failed_at', nullable: true })
  failedAt: Date;

  @Column({ type: 'timestamp', name: 'rolled_back_at', nullable: true })
  rolledBackAt: Date;

  @Column({ type: 'timestamp', name: 'closed_at', nullable: true })
  closedAt: Date;

  @ManyToOne(() => User, (user) => user.submittedReleaseRequests)
  @JoinColumn({ name: 'submitter_id' })
  submitter: User;

  @ManyToOne(() => Application, (application) => application.releaseRequests)
  @JoinColumn({ name: 'application_id' })
  application: Application;

  @ManyToOne(() => Environment)
  @JoinColumn({ name: 'environment_id' })
  environment: Environment;

  @OneToMany(() => ApprovalRecord, (approvalRecord) => approvalRecord.releaseRequest)
  approvalRecords: ApprovalRecord[];

  @OneToMany(() => DeploymentRecord, (deploymentRecord) => deploymentRecord.releaseRequest)
  deploymentRecords: DeploymentRecord[];

  @OneToMany(() => AuditLog, (auditLog) => auditLog.releaseRequest)
  auditLogs: AuditLog[];
}
