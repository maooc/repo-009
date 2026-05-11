import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from './base.entity';
import { User } from './user.entity';
import { ReleaseRequest } from './release-request.entity';

@Entity('approval_records')
export class ApprovalRecord extends BaseEntity {
  @Column({ type: 'boolean', name: 'is_approved' })
  isApproved: boolean;

  @Column({ type: 'text', name: 'comment', nullable: true })
  comment: string;

  @Column({ type: 'uuid', name: 'approver_id' })
  approverId: string;

  @Column({ type: 'uuid', name: 'release_request_id' })
  releaseRequestId: string;

  @Column({ type: 'timestamp', name: 'approved_at' })
  approvedAt: Date;

  @ManyToOne(() => User, (user) => user.approvalRecords)
  @JoinColumn({ name: 'approver_id' })
  approver: User;

  @ManyToOne(() => ReleaseRequest, (releaseRequest) => releaseRequest.approvalRecords)
  @JoinColumn({ name: 'release_request_id' })
  releaseRequest: ReleaseRequest;
}
