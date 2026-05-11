import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from './base.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { ReleaseRequest } from './release-request.entity';
import { ApprovalRecord } from './approval-record.entity';
import { DeploymentRecord } from './deployment-record.entity';
import { AuditLog } from './audit-log.entity';

@Entity('users')
export class User extends BaseEntity {
  @Column({ type: 'varchar', length: 100, name: 'username', unique: true })
  username: string;

  @Column({ type: 'varchar', length: 255, name: 'password' })
  password: string;

  @Column({ type: 'varchar', length: 100, name: 'email', unique: true })
  email: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    name: 'role',
  })
  role: UserRole;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => ReleaseRequest, (releaseRequest) => releaseRequest.submitter)
  submittedReleaseRequests: ReleaseRequest[];

  @OneToMany(() => ApprovalRecord, (approvalRecord) => approvalRecord.approver)
  approvalRecords: ApprovalRecord[];

  @OneToMany(() => DeploymentRecord, (deploymentRecord) => deploymentRecord.deployer)
  deploymentRecords: DeploymentRecord[];

  @OneToMany(() => AuditLog, (auditLog) => auditLog.user)
  auditLogs: AuditLog[];
}