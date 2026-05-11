import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

export interface PipelineRunResult {
  pipelineRunId: string;
  success: boolean;
  logMessage?: string;
  errorMessage?: string;
}

@Injectable()
export class MockPipelineProviderService {
  private readonly processedPipelineRunIds: Set<string> = new Set();

  generatePipelineRunId(): string {
    return `pipeline-${uuidv4().substring(0, 8)}`;
  }

  isPipelineRunIdProcessed(pipelineRunId: string): boolean {
    return this.processedPipelineRunIds.has(pipelineRunId);
  }

  markPipelineRunIdAsProcessed(pipelineRunId: string): void {
    this.processedPipelineRunIds.add(pipelineRunId);
  }

  triggerDeployment(
    applicationId: string,
    environmentId: string,
    version: string,
  ): string {
    const pipelineRunId = this.generatePipelineRunId();
    console.log(`[MockPipelineProvider] Triggering deployment for:
      - Application: ${applicationId}
      - Environment: ${environmentId}
      - Version: ${version}
      - Pipeline Run ID: ${pipelineRunId}`);
    
    return pipelineRunId;
  }

  processCallback(
    pipelineRunId: string,
    success: boolean,
    logMessage?: string,
    errorMessage?: string,
  ): PipelineRunResult {
    if (this.isPipelineRunIdProcessed(pipelineRunId)) {
      console.log(`[MockPipelineProvider] Pipeline ${pipelineRunId} already processed. Callback is idempotent.`);
      return null;
    }

    this.markPipelineRunIdAsProcessed(pipelineRunId);
    
    console.log(`[MockPipelineProvider] Processing callback for pipeline ${pipelineRunId}:
      - Success: ${success}
      - Log Message: ${logMessage || 'N/A'}
      - Error Message: ${errorMessage || 'N/A'}`);

    return {
      pipelineRunId,
      success,
      logMessage,
      errorMessage,
    };
  }
}