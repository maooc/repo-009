import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { DeploymentRecord } from '../entities/deployment-record.entity';
import { ReleaseRequest } from '../entities/release-request.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { StateMachineService } from '../common/services/state-machine.service';
import { MockPipelineProviderService } from '../common/services/mock-pipeline-provider.service';
import { AuditService } from '../audit/audit.service';
import { PipelineCallbackDto } from './dto/pipeline-callback.dto';

@Injectable()
export class DeploymentsService {
  constructor(
    @InjectRepository(DeploymentRecord)
    private deploymentRecordsRepository: Repository<DeploymentRecord>,
    @InjectRepository(ReleaseRequest)
    private releaseRequestsRepository: Repository<ReleaseRequest>,
    private stateMachineService: StateMachineService,
    private mockPipelineProviderService: MockPipelineProviderService,
    private auditService: AuditService,
    private dataSource: DataSource,
  ) {}

  async triggerDeployment(
    releaseRequestId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<{ pipelineRunId: string; releaseRequest: ReleaseRequest }> {
    if (userRole !== UserRole.RELEASER && userRole !== UserRole.APPROVER) {
      throw new ForbiddenException('Only releasers or approvers can trigger deployment');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const releaseRequest = await queryRunner.manager.findOne(ReleaseRequest, {
        where: { id: releaseRequestId },
        relations: ['application', 'environment'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!releaseRequest) {
        throw new NotFoundException(`Release request with ID ${releaseRequestId} not found`);
      }

      this.stateMachineService.validateTransition(releaseRequest.status, ReleaseStatus.DEPLOYING);

      if (releaseRequest.environment.isProduction) {
        const existingDeployingRelease = await queryRunner.manager.findOne(ReleaseRequest, {
          where: {
            applicationId: releaseRequest.applicationId,
            environmentId: releaseRequest.environmentId,
            status: ReleaseStatus.DEPLOYING,
          },
        });
        
        if (existingDeployingRelease && existingDeployingRelease.id !== releaseRequestId) {
          throw new BadRequestException(
            `There is already a deploying release request for this application in production environment`,
          );
        }
      }

      const pipelineRunId = this.mockPipelineProviderService.triggerDeployment(
        releaseRequest.applicationId,
        releaseRequest.environmentId,
        releaseRequest.version,
      );

      const deploymentRecord = queryRunner.manager.create(DeploymentRecord, {
        pipelineRunId,
        status: ReleaseStatus.DEPLOYING,
        deployerId: userId,
        releaseRequestId: releaseRequest.id,
        startedAt: new Date(),
      });

      await queryRunner.manager.save(deploymentRecord);

      releaseRequest.status = ReleaseStatus.DEPLOYING;
      releaseRequest.pipelineRunId = pipelineRunId;
      releaseRequest.deployingAt = new Date();
      await queryRunner.manager.save(releaseRequest);

      await queryRunner.commitTransaction();

      await this.auditService.logTriggerDeployment(userId, releaseRequestId, pipelineRunId);

      const updatedReleaseRequest = await this.releaseRequestsRepository.findOne({
        where: { id: releaseRequestId },
        relations: ['submitter', 'application', 'environment', 'deploymentRecords'],
      });

      return {
        pipelineRunId,
        releaseRequest: updatedReleaseRequest,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async processCallback(
    pipelineCallbackDto: PipelineCallbackDto,
  ): Promise<{ processed: boolean; releaseRequest?: ReleaseRequest }> {
    const { pipelineRunId, success, logMessage, errorMessage } = pipelineCallbackDto;

    const releaseRequest = await this.releaseRequestsRepository.findOne({
      where: { pipelineRunId },
      relations: ['application', 'environment'],
    });

    if (!releaseRequest) {
      throw new NotFoundException(`Release request with pipeline_run_id ${pipelineRunId} not found`);
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const lockedReleaseRequest = await queryRunner.manager.findOne(ReleaseRequest, {
        where: { id: releaseRequest.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!this.stateMachineService.isDeployingState(lockedReleaseRequest.status)) {
        console.log(`[DeploymentsService] Release request ${lockedReleaseRequest.id} is not in deploying state. Current state: ${lockedReleaseRequest.status}. Callback is idempotent.`);
        await queryRunner.rollbackTransaction();
        return { processed: false, releaseRequest: lockedReleaseRequest };
      }

      const targetStatus = success ? ReleaseStatus.DEPLOYED : ReleaseStatus.FAILED;
      this.stateMachineService.validateTransition(lockedReleaseRequest.status, targetStatus);

      const deploymentRecord = await queryRunner.manager.findOne(DeploymentRecord, {
        where: { pipelineRunId },
        lock: { mode: 'pessimistic_write' },
      });

      if (deploymentRecord) {
        deploymentRecord.status = targetStatus;
        deploymentRecord.logMessage = logMessage;
        deploymentRecord.errorMessage = errorMessage;
        deploymentRecord.completedAt = new Date();
        await queryRunner.manager.save(deploymentRecord);
      }

      lockedReleaseRequest.status = targetStatus;
      if (success) {
        lockedReleaseRequest.deployedAt = new Date();
      } else {
        lockedReleaseRequest.failedAt = new Date();
      }
      await queryRunner.manager.save(lockedReleaseRequest);

      await queryRunner.commitTransaction();

      if (success) {
        await this.auditService.logDeploymentSuccess(lockedReleaseRequest.id, pipelineRunId, logMessage);
      } else {
        await this.auditService.logDeploymentFailed(lockedReleaseRequest.id, pipelineRunId, errorMessage);
      }

      const updatedReleaseRequest = await this.releaseRequestsRepository.findOne({
        where: { id: lockedReleaseRequest.id },
        relations: ['submitter', 'application', 'environment', 'deploymentRecords'],
      });

      return { processed: true, releaseRequest: updatedReleaseRequest };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async submitRollback(
    releaseRequestId: string,
    userId: string,
    userRole: UserRole,
    rollbackNote: string,
  ): Promise<ReleaseRequest> {
    if (userRole !== UserRole.RELEASER && userRole !== UserRole.APPROVER) {
      throw new ForbiddenException('Only releasers or approvers can submit rollback');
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

      if (!this.stateMachineService.isFailedState(releaseRequest.status)) {
        throw new BadRequestException(
          `Rollback can only be submitted for failed release requests. Current status: ${releaseRequest.status}`,
        );
      }

      this.stateMachineService.validateTransition(releaseRequest.status, ReleaseStatus.ROLLED_BACK);

      releaseRequest.status = ReleaseStatus.ROLLED_BACK;
      releaseRequest.rollbackNote = rollbackNote;
      releaseRequest.rolledBackAt = new Date();
      await queryRunner.manager.save(releaseRequest);

      releaseRequest.status = ReleaseStatus.CLOSED;
      releaseRequest.closedAt = new Date();
      await queryRunner.manager.save(releaseRequest);

      await queryRunner.commitTransaction();

      await this.auditService.logSubmitRollback(userId, releaseRequestId, rollbackNote);
      await this.auditService.logCloseRelease(userId, releaseRequestId);

      return this.releaseRequestsRepository.findOne({
        where: { id: releaseRequestId },
        relations: ['submitter', 'application', 'environment', 'deploymentRecords'],
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}