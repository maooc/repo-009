import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ReleaseStatus } from '../common/enums/release-status.enum';
import { StateMachineService } from '../common/services/state-machine.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateReleaseRequestDto } from './dto/create-release-request.dto';

const MockReleaseRequest = class {};
const MockEnvironment = class {};
const MockApplication = class {};
const MockUser = class {};

jest.mock('../entities/release-request.entity', () => ({
  ReleaseRequest: MockReleaseRequest,
}));

jest.mock('../entities/environment.entity', () => ({
  Environment: MockEnvironment,
}));

jest.mock('../entities/application.entity', () => ({
  Application: MockApplication,
}));

jest.mock('../entities/user.entity', () => ({
  User: MockUser,
}));

import { ReleaseRequestsService } from './release-requests.service';

describe('ReleaseRequestsService', () => {
  let service: ReleaseRequestsService;
  let releaseRequestsRepository: jest.Mocked<Repository<any>>;
  let environmentsRepository: jest.Mocked<Repository<any>>;
  let applicationsRepository: jest.Mocked<Repository<any>>;

  const mockApplication = {
    id: 'app-uuid-123',
    name: 'Test Application',
    description: 'Test description',
    gitRepository: 'https://github.com/test/repo',
    isActive: true,
    releaseRequests: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockProductionEnvironment = {
    id: 'env-uuid-456',
    name: 'production',
    description: 'Production environment',
    isProduction: true,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockNonProductionEnvironment = {
    id: 'env-uuid-789',
    name: 'staging',
    description: 'Staging environment',
    isProduction: false,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCreateReleaseRequestDto: CreateReleaseRequestDto = {
    title: 'Test Release Request',
    description: 'Test description for release',
    version: 'v1.0.0',
    buildArtifactUrl: 'https://ci/build/123',
    applicationId: mockApplication.id,
    environmentId: mockProductionEnvironment.id,
  };

  const mockReleaseRequest = {
    id: 'rr-uuid-999',
    title: 'Test Release Request',
    description: 'Test description for release',
    status: ReleaseStatus.SUBMITTED,
    version: 'v1.0.0',
    buildArtifactUrl: 'https://ci/build/123',
    pipelineRunId: null,
    rollbackNote: null,
    submitterId: 'user-uuid-001',
    applicationId: mockApplication.id,
    environmentId: mockProductionEnvironment.id,
    submittedAt: new Date(),
    approvedAt: null,
    rejectedAt: null,
    deployingAt: null,
    deployedAt: null,
    failedAt: null,
    rolledBackAt: null,
    closedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const createMockRepository = () => ({
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
    update: jest.fn(),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReleaseRequestsService,
        {
          provide: getRepositoryToken(MockReleaseRequest),
          useValue: createMockRepository(),
        },
        {
          provide: getRepositoryToken(MockEnvironment),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(MockApplication),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: StateMachineService,
          useValue: {
            validateTransition: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<ReleaseRequestsService>(ReleaseRequestsService);
    releaseRequestsRepository = module.get(getRepositoryToken(MockReleaseRequest));
    environmentsRepository = module.get(getRepositoryToken(MockEnvironment));
    applicationsRepository = module.get(getRepositoryToken(MockApplication));
  });

  describe('create', () => {
    describe('失败路径', () => {
      it('当应用不存在时，应该抛出 NotFoundException', async () => {
        applicationsRepository.findOne.mockResolvedValue(null);

        await expect(
          service.create(mockCreateReleaseRequestDto, 'user-uuid-001'),
        ).rejects.toThrow(NotFoundException);

        expect(applicationsRepository.findOne).toHaveBeenCalledWith({
          where: { id: mockApplication.id, isActive: true },
        });
        expect(environmentsRepository.findOne).not.toHaveBeenCalled();
      });

      it('当环境不存在时，应该抛出 NotFoundException', async () => {
        applicationsRepository.findOne.mockResolvedValue(mockApplication);
        environmentsRepository.findOne.mockResolvedValue(null);

        await expect(
          service.create(mockCreateReleaseRequestDto, 'user-uuid-001'),
        ).rejects.toThrow(NotFoundException);

        expect(environmentsRepository.findOne).toHaveBeenCalledWith({
          where: { id: mockProductionEnvironment.id, isActive: true },
        });
      });

      it('当环境不是生产环境时，应该抛出 BadRequestException', async () => {
        const nonProdDto: CreateReleaseRequestDto = {
          ...mockCreateReleaseRequestDto,
          environmentId: mockNonProductionEnvironment.id,
        };

        applicationsRepository.findOne.mockResolvedValue(mockApplication);
        environmentsRepository.findOne.mockResolvedValue(mockNonProductionEnvironment);

        await expect(
          service.create(nonProdDto, 'user-uuid-001'),
        ).rejects.toThrow(BadRequestException);

        expect(environmentsRepository.findOne).toHaveBeenCalledWith({
          where: { id: mockNonProductionEnvironment.id, isActive: true },
        });
      });

      it('当已存在 deploying 状态的发布单时，应该抛出 BadRequestException', async () => {
        const existingDeployingRelease = {
          ...mockReleaseRequest,
          status: ReleaseStatus.DEPLOYING,
          deployingAt: new Date(),
        };

        applicationsRepository.findOne.mockResolvedValue(mockApplication);
        environmentsRepository.findOne.mockResolvedValue(mockProductionEnvironment);
        releaseRequestsRepository.findOne.mockResolvedValue(existingDeployingRelease);

        await expect(
          service.create(mockCreateReleaseRequestDto, 'user-uuid-001'),
        ).rejects.toThrow(BadRequestException);

        expect(releaseRequestsRepository.findOne).toHaveBeenCalledWith({
          where: {
            applicationId: mockApplication.id,
            environmentId: mockProductionEnvironment.id,
            status: ReleaseStatus.DEPLOYING,
          },
        });
      });
    });

    describe('主路径（成功路径）', () => {
      it('应该成功创建发布单并返回 submitted 状态', async () => {
        const expectedReleaseRequest = {
          ...mockReleaseRequest,
          status: ReleaseStatus.SUBMITTED,
        };

        applicationsRepository.findOne.mockResolvedValue(mockApplication);
        environmentsRepository.findOne.mockResolvedValue(mockProductionEnvironment);
        releaseRequestsRepository.findOne.mockResolvedValue(null);
        releaseRequestsRepository.create.mockReturnValue(expectedReleaseRequest);
        releaseRequestsRepository.save.mockResolvedValue(expectedReleaseRequest);

        const result = await service.create(mockCreateReleaseRequestDto, 'user-uuid-001');

        expect(applicationsRepository.findOne).toHaveBeenCalledWith({
          where: { id: mockApplication.id, isActive: true },
        });
        expect(environmentsRepository.findOne).toHaveBeenCalledWith({
          where: { id: mockProductionEnvironment.id, isActive: true },
        });
        expect(releaseRequestsRepository.findOne).toHaveBeenCalledWith({
          where: {
            applicationId: mockApplication.id,
            environmentId: mockProductionEnvironment.id,
            status: ReleaseStatus.DEPLOYING,
          },
        });
        expect(releaseRequestsRepository.create).toHaveBeenCalledWith({
          ...mockCreateReleaseRequestDto,
          submitterId: 'user-uuid-001',
          status: ReleaseStatus.SUBMITTED,
          submittedAt: expect.any(Date),
        });
        expect(releaseRequestsRepository.save).toHaveBeenCalledWith(expectedReleaseRequest);
        expect(result.status).toBe(ReleaseStatus.SUBMITTED);
        expect(result.submitterId).toBe('user-uuid-001');
      });

      it('当应用、环境验证通过且无 deploying 中的发布单时，应该允许创建', async () => {
        applicationsRepository.findOne.mockResolvedValue(mockApplication);
        environmentsRepository.findOne.mockResolvedValue(mockProductionEnvironment);
        releaseRequestsRepository.findOne.mockResolvedValue(null);
        releaseRequestsRepository.create.mockReturnValue(mockReleaseRequest);
        releaseRequestsRepository.save.mockResolvedValue(mockReleaseRequest);

        const result = await service.create(mockCreateReleaseRequestDto, 'user-uuid-001');

        expect(result).toBeDefined();
        expect(result.status).toBe(ReleaseStatus.SUBMITTED);
      });
    });
  });
});
