import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { User } from './user.entity';
import { ReleaseRequest } from './release-request.entity';

@Entity('deployment_records')
export class DeploymentRecord extends BaseEntity {
  @Column({ type: 'varchar', length: 100, name: 'pipeline_run_id', unique: true })
  pipelineRunId: string;

  @Column({
    type: 'enum',
    enum: ReleaseStatus,
    name: 'status',
  })
  status: ReleaseStatus;

  @Column({ type: 'text', name: 'log_message', nullable: true })
  logMessage: string;

  @Column({ type: 'text', name: 'error_message', nullable: true })
  errorMessage: string;

  @Column({ type: 'uuid', name: 'deployer_id', nullable: true })
  deployerId: string;

  @Column({ type: 'uuid', name: 'release_request_id' })
  releaseRequestId: string;

  @Column({ type: 'timestamp', name: 'started_at', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', name: 'completed_at', nullable: true })
  completedAt: Date;

  @ManyToOne(() => User, (user) => user.deploymentRecords, { nullable: true })
  @JoinColumn({ name: 'deployer_id' })
  deployer: User;

  @ManyToOne(() => ReleaseRequest, (releaseRequest) => releaseRequest.deploymentRecords)
  @JoinColumn({ name: 'release_request_id' })
  releaseRequest: ReleaseRequest;
}
