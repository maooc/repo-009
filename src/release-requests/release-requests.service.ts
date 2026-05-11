import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ReleaseRequest } from '../entities/release-request.entity';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { CreateReleaseRequestDto } from './dto/create-release-request.dto';
import { StateMachineService } from '../common/services/state-machine.service';
import { Environment } from '../entities/environment.entity';
import { Application } from '../entities/application.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class ReleaseRequestsService {
  constructor(
    @InjectRepository(ReleaseRequest)
    private releaseRequestsRepository: Repository<ReleaseRequest>,
    @InjectRepository(Environment)
    private environmentsRepository: Repository<Environment>,
    @InjectRepository(Application)
    private applicationsRepository: Repository<Application>,
    private stateMachineService: StateMachineService,
    private dataSource: DataSource,
  ) {}

  async create(
    createReleaseRequestDto: CreateReleaseRequestDto,
    userId: string,
  ): Promise<ReleaseRequest> {
    const { applicationId, environmentId } = createReleaseRequestDto;

    const application = await this.applicationsRepository.findOne({
      where: { id: applicationId, isActive: true },
    });
    
    if (!application) {
      throw new NotFoundException(`Application with ID ${applicationId} not found`);
    }

    const environment = await this.environmentsRepository.findOne({
      where: { id: environmentId, isActive: true },
    });
    
    if (!environment) {
      throw new NotFoundException(`Environment with ID ${environmentId} not found`);
    }

    if (!environment.isProduction) {
      throw new BadRequestException(
        `Release requests can only be submitted to production environment. The environment '${environment.name}' is not a production environment.`,
      );
    }

    const existingDeployingRelease = await this.releaseRequestsRepository.findOne({
      where: {
        applicationId,
        environmentId,
        status: ReleaseStatus.DEPLOYING,
      },
    });
    
    if (existingDeployingRelease) {
      throw new BadRequestException(
        `There is already a deploying release request for this application in production environment`,
      );
    }

    const releaseRequest = this.releaseRequestsRepository.create({
      ...createReleaseRequestDto,
      submitterId: userId,
      status: ReleaseStatus.SUBMITTED,
      submittedAt: new Date(),
    });

    return this.releaseRequestsRepository.save(releaseRequest);
  }

  async findAll(
    applicationId?: string,
    environmentId?: string,
    status?: ReleaseStatus,
  ): Promise<ReleaseRequest[]> {
    const queryBuilder = this.releaseRequestsRepository.createQueryBuilder('release_request');
    
    queryBuilder.leftJoinAndSelect('release_request.submitter', 'submitter');
    queryBuilder.leftJoinAndSelect('release_request.application', 'application');
    queryBuilder.leftJoinAndSelect('release_request.environment', 'environment');
    
    if (applicationId) {
      queryBuilder.andWhere('release_request.application_id = :applicationId', { applicationId });
    }
    
    if (environmentId) {
      queryBuilder.andWhere('release_request.environment_id = :environmentId', { environmentId });
    }
    
    if (status) {
      queryBuilder.andWhere('release_request.status = :status', { status });
    }
    
    queryBuilder.orderBy('release_request.created_at', 'DESC');
    
    return queryBuilder.getMany();
  }

  async findOne(id: string): Promise<ReleaseRequest> {
    const queryBuilder = this.releaseRequestsRepository.createQueryBuilder('release_request');
    
    queryBuilder.leftJoinAndSelect('release_request.submitter', 'submitter');
    queryBuilder.leftJoinAndSelect('release_request.application', 'application');
    queryBuilder.leftJoinAndSelect('release_request.environment', 'environment');
    queryBuilder.leftJoinAndSelect('release_request.approvalRecords', 'approvalRecords');
    queryBuilder.leftJoinAndSelect('approvalRecords.approver', 'approver');
    queryBuilder.leftJoinAndSelect('release_request.deploymentRecords', 'deploymentRecords');
    queryBuilder.leftJoinAndSelect('deploymentRecords.deployer', 'deployer');
    
    queryBuilder.where('release_request.id = :id', { id });
    
    const releaseRequest = await queryBuilder.getOne();
    
    if (!releaseRequest) {
      throw new NotFoundException(`Release request with ID ${id} not found`);
    }
    
    return releaseRequest;
  }

  async findByPipelineRunId(pipelineRunId: string): Promise<ReleaseRequest> {
    const releaseRequest = await this.releaseRequestsRepository.findOne({
      where: { pipelineRunId },
      relations: ['application', 'environment'],
    });
    
    if (!releaseRequest) {
      throw new NotFoundException(`Release request with pipeline_run_id ${pipelineRunId} not found`);
    }
    
    return releaseRequest;
  }

  async updateStatus(
    id: string,
    newStatus: ReleaseStatus,
    additionalFields?: Partial<ReleaseRequest>,
  ): Promise<ReleaseRequest> {
    const releaseRequest = await this.findOne(id);
    
    this.stateMachineService.validateTransition(releaseRequest.status, newStatus);

    const updateData: Partial<ReleaseRequest> = {
      status: newStatus,
      ...additionalFields,
    };

    const statusTimestampField = this.getStatusTimestampField(newStatus);
    if (statusTimestampField) {
      (updateData as Record<string, any>)[statusTimestampField] = new Date();
    }

    await this.releaseRequestsRepository.update(id, updateData);
    
    return this.findOne(id);
  }

  private getStatusTimestampField(status: ReleaseStatus): keyof ReleaseRequest | null {
    const timestampMap: Record<ReleaseStatus, keyof ReleaseRequest> = {
      [ReleaseStatus.SUBMITTED]: 'submittedAt',
      [ReleaseStatus.APPROVED]: 'approvedAt',
      [ReleaseStatus.REJECTED]: 'rejectedAt',
      [ReleaseStatus.DEPLOYING]: 'deployingAt',
      [ReleaseStatus.DEPLOYED]: 'deployedAt',
      [ReleaseStatus.FAILED]: 'failedAt',
      [ReleaseStatus.ROLLED_BACK]: 'rolledBackAt',
      [ReleaseStatus.CLOSED]: 'closedAt',
    };
    
    return timestampMap[status] || null;
  }
}