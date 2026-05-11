import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog, AuditAction } from '../entities/audit-log.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async createLog(
    action: AuditAction,
    description: string,
    userId?: string,
    releaseRequestId?: string,
    fromStatus?: ReleaseStatus,
    toStatus?: ReleaseStatus,
    details?: Record<string, any>,
  ): Promise<AuditLog> {
    const auditLog = this.auditLogRepository.create({
      action,
      description,
      userId,
      releaseRequestId,
      fromStatus,
      toStatus,
      details,
    });
    
    return this.auditLogRepository.save(auditLog);
  }

  async findAll(
    releaseRequestId?: string,
    userId?: string,
    action?: AuditAction,
  ): Promise<AuditLog[]> {
    const queryBuilder = this.auditLogRepository.createQueryBuilder('audit_log');
    
    if (releaseRequestId) {
      queryBuilder.andWhere('audit_log.release_request_id = :releaseRequestId', { releaseRequestId });
    }
    
    if (userId) {
      queryBuilder.andWhere('audit_log.user_id = :userId', { userId });
    }
    
    if (action) {
      queryBuilder.andWhere('audit_log.action = :action', { action });
    }
    
    queryBuilder.orderBy('audit_log.created_at', 'DESC');
    
    return queryBuilder.getMany();
  }

  async logCreateReleaseRequest(
    userId: string,
    releaseRequestId: string,
    details: Record<string, any>,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.CREATE_RELEASE_REQUEST,
      `User created release request`,
      userId,
      releaseRequestId,
      null,
      ReleaseStatus.SUBMITTED,
      details,
    );
  }

  async logApproveRelease(
    userId: string,
    releaseRequestId: string,
    comment?: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.APPROVE_RELEASE,
      `User approved release request`,
      userId,
      releaseRequestId,
      ReleaseStatus.SUBMITTED,
      ReleaseStatus.APPROVED,
      { comment },
    );
  }

  async logRejectRelease(
    userId: string,
    releaseRequestId: string,
    comment?: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.REJECT_RELEASE,
      `User rejected release request`,
      userId,
      releaseRequestId,
      ReleaseStatus.SUBMITTED,
      ReleaseStatus.REJECTED,
      { comment },
    );
  }

  async logTriggerDeployment(
    userId: string,
    releaseRequestId: string,
    pipelineRunId: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.TRIGGER_DEPLOYMENT,
      `User triggered deployment`,
      userId,
      releaseRequestId,
      ReleaseStatus.APPROVED,
      ReleaseStatus.DEPLOYING,
      { pipelineRunId },
    );
  }

  async logDeploymentSuccess(
    releaseRequestId: string,
    pipelineRunId: string,
    logMessage?: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.DEPLOYMENT_SUCCESS,
      `Deployment succeeded`,
      null,
      releaseRequestId,
      ReleaseStatus.DEPLOYING,
      ReleaseStatus.DEPLOYED,
      { pipelineRunId, logMessage },
    );
  }

  async logDeploymentFailed(
    releaseRequestId: string,
    pipelineRunId: string,
    errorMessage?: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.DEPLOYMENT_FAILED,
      `Deployment failed`,
      null,
      releaseRequestId,
      ReleaseStatus.DEPLOYING,
      ReleaseStatus.FAILED,
      { pipelineRunId, errorMessage },
    );
  }

  async logSubmitRollback(
    userId: string,
    releaseRequestId: string,
    rollbackNote: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.SUBMIT_ROLLBACK,
      `User submitted rollback`,
      userId,
      releaseRequestId,
      ReleaseStatus.FAILED,
      ReleaseStatus.ROLLED_BACK,
      { rollbackNote },
    );
  }

  async logCloseRelease(
    userId: string,
    releaseRequestId: string,
  ): Promise<AuditLog> {
    return this.createLog(
      AuditAction.CLOSE_RELEASE,
      `User closed release request`,
      userId,
      releaseRequestId,
      ReleaseStatus.ROLLED_BACK,
      ReleaseStatus.CLOSED,
    );
  }
}