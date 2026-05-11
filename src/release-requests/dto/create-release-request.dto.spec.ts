import { validate } from 'class-validator';
import { CreateReleaseRequestDto } from './create-release-request.dto';

describe('CreateReleaseRequestDto', () => {
  let validDto: CreateReleaseRequestDto;

  beforeEach(() => {
    validDto = new CreateReleaseRequestDto();
    validDto.title = 'Test Release Request';
    validDto.description = 'Test description for release';
    validDto.version = 'v1.0.0';
    validDto.buildArtifactUrl = 'https://ci/build/123';
    validDto.applicationId = '123e4567-e89b-12d3-a456-426614174000';
    validDto.environmentId = '123e4567-e89b-12d3-a456-426614174001';
  });

  describe('成功路径', () => {
    it('应该通过所有字段都有效的 DTO 验证', async () => {
      const errors = await validate(validDto);
      expect(errors.length).toBe(0);
    });

    it('应该通过省略可选字段的 DTO 验证', async () => {
      const dto = new CreateReleaseRequestDto();
      dto.title = 'Test Release Request';
      dto.version = 'v1.0.0';
      dto.applicationId = '123e4567-e89b-12d3-a456-426614174000';
      dto.environmentId = '123e4567-e89b-12d3-a456-426614174001';

      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    });
  });

  describe('失败路径', () => {
    it('当 title 缺失时，验证应该失败', async () => {
      const dto = { ...validDto } as CreateReleaseRequestDto;
      delete (dto as Partial<CreateReleaseRequestDto>).title;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe('title');
      expect(errors[0].constraints).toHaveProperty('isNotEmpty');
    });

    it('当 title 为空字符串时，验证应该失败', async () => {
      const dto = { ...validDto, title: '' } as CreateReleaseRequestDto;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe('title');
      expect(errors[0].constraints).toHaveProperty('isNotEmpty');
    });

    it('当 version 缺失时，验证应该失败', async () => {
      const dto = { ...validDto } as CreateReleaseRequestDto;
      delete (dto as Partial<CreateReleaseRequestDto>).version;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe('version');
      expect(errors[0].constraints).toHaveProperty('isNotEmpty');
    });

    it('当 applicationId 缺失时，验证应该失败', async () => {
      const dto = { ...validDto } as CreateReleaseRequestDto;
      delete (dto as Partial<CreateReleaseRequestDto>).applicationId;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      const applicationIdError = errors.find(e => e.property === 'applicationId');
      expect(applicationIdError).toBeDefined();
      expect(applicationIdError?.constraints).toHaveProperty('isNotEmpty');
    });

    it('当 applicationId 不是有效的 UUID 时，验证应该失败', async () => {
      const dto = { ...validDto, applicationId: 'invalid-uuid' } as CreateReleaseRequestDto;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      const applicationIdError = errors.find(e => e.property === 'applicationId');
      expect(applicationIdError).toBeDefined();
      expect(applicationIdError?.constraints).toHaveProperty('isUuid');
    });

    it('当 environmentId 缺失时，验证应该失败', async () => {
      const dto = { ...validDto } as CreateReleaseRequestDto;
      delete (dto as Partial<CreateReleaseRequestDto>).environmentId;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      const environmentIdError = errors.find(e => e.property === 'environmentId');
      expect(environmentIdError).toBeDefined();
      expect(environmentIdError?.constraints).toHaveProperty('isNotEmpty');
    });

    it('当 environmentId 不是有效的 UUID 时，验证应该失败', async () => {
      const dto = { ...validDto, environmentId: 'invalid-uuid' } as CreateReleaseRequestDto;

      const errors = await validate(Object.assign(new CreateReleaseRequestDto(), dto));
      expect(errors.length).toBeGreaterThan(0);
      const environmentIdError = errors.find(e => e.property === 'environmentId');
      expect(environmentIdError).toBeDefined();
      expect(environmentIdError?.constraints).toHaveProperty('isUuid');
    });

    it('当多个必需字段缺失时，应该返回多个错误', async () => {
      const dto = new CreateReleaseRequestDto();
      dto.description = 'Only description provided';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThanOrEqual(4);

      const missingFields = errors.map(e => e.property);
      expect(missingFields).toContain('title');
      expect(missingFields).toContain('version');
      expect(missingFields).toContain('applicationId');
      expect(missingFields).toContain('environmentId');
    });
  });
});
