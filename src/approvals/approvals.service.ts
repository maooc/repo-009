import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ApprovalRecord } from '../entities/approval-record.entity';
import { ReleaseRequest } from '../entities/release-request.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { StateMachineService } from '../common/services/state-machine.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ApprovalsService {
  constructor(
    @InjectRepository(ApprovalRecord)
    private approvalRecordsRepository: Repository<ApprovalRecord>,
    @InjectRepository(ReleaseRequest)
    private releaseRequestsRepository: Repository<ReleaseRequest>,
    private stateMachineService: StateMachineService,
    private auditService: AuditService,
    private dataSource: DataSource,
  ) {}

  async approve(
    releaseRequestId: string,
    userId: string,
    userRole: UserRole,
    comment?: string,
  ): Promise<ReleaseRequest> {
    if (userRole !== UserRole.APPROVER) {
      throw new ForbiddenException('Only approvers can approve release requests');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const releaseRequest = await queryRunner.manager.findOne(ReleaseRequest, {
        where: { id: releaseRequestId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!releaseRequest) {
        throw new NotFoundException(`Release request with ID ${releaseRequestId} not found`);
      }

      this.stateMachineService.validateTransition(releaseRequest.status, ReleaseStatus.APPROVED);

      const approvalRecord = queryRunner.manager.create(ApprovalRecord, {
        isApproved: true,
        comment,
        approverId: userId,
        releaseRequestId: releaseRequest.id,
        approvedAt: new Date(),
      });

      await queryRunner.manager.save(approvalRecord);

      releaseRequest.status = ReleaseStatus.APPROVED;
      releaseRequest.approvedAt = new Date();
      await queryRunner.manager.save(releaseRequest);

      await queryRunner.commitTransaction();

      await this.auditService.logApproveRelease(userId, releaseRequestId, comment);

      return this.releaseRequestsRepository.findOne({
        where: { id: releaseRequestId },
        relations: ['submitter', 'application', 'environment', 'approvalRecords'],
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async reject(
    releaseRequestId: string,
    userId: string,
    userRole: UserRole,
    comment: string,
  ): Promise<ReleaseRequest> {
    if (userRole !== UserRole.APPROVER) {
      throw new ForbiddenException('Only approvers can reject release requests');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const releaseRequest = await queryRunner.manager.findOne(ReleaseRequest, {
        where: { id: releaseRequestId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!releaseRequest) {
        throw new NotFoundException(`Release request with ID ${releaseRequestId} not found`);
      }

      this.stateMachineService.validateTransition(releaseRequest.status, ReleaseStatus.REJECTED);

      const approvalRecord = queryRunner.manager.create(ApprovalRecord, {
        isApproved: false,
        comment,
        approverId: userId,
        releaseRequestId: releaseRequest.id,
        approvedAt: new Date(),
      });

      await queryRunner.manager.save(approvalRecord);

      releaseRequest.status = ReleaseStatus.REJECTED;
      releaseRequest.rejectedAt = new Date();
      await queryRunner.manager.save(releaseRequest);

      await queryRunner.commitTransaction();

      await this.auditService.logRejectRelease(userId, releaseRequestId, comment);

      return this.releaseRequestsRepository.findOne({
        where: { id: releaseRequestId },
        relations: ['submitter', 'application', 'environment', 'approvalRecords'],
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}