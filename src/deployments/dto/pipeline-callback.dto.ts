import { IsNotEmpty, IsString, IsBoolean, IsOptional } from 'class-validator';

export class PipelineCallbackDto {
  @IsNotEmpty()
  @IsString()
  pipelineRunId: string;

  @IsNotEmpty()
  @IsBoolean()
  success: boolean;

  @IsOptional()
  @IsString()
  logMessage?: string;

  @IsOptional()
  @IsString()
  errorMessage?: string;
}