import { IsNotEmpty, IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateReleaseRequestDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty()
  @IsString()
  version: string;

  @IsOptional()
  @IsString()
  buildArtifactUrl?: string;

  @IsNotEmpty()
  @IsUUID()
  applicationId: string;

  @IsNotEmpty()
  @IsUUID()
  environmentId: string;
}