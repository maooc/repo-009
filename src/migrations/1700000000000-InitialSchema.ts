import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1700000000000 implements MigrationInterface {
    name = 'InitialSchema1700000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
        
        await queryRunner.query(`CREATE TYPE "public"."user_role_enum" AS ENUM('developer', 'approver', 'releaser')`);
        await queryRunner.query(`CREATE TYPE "public"."release_status_enum" AS ENUM('submitted', 'approved', 'rejected', 'deploying', 'deployed', 'failed', 'rolled_back', 'closed')`);
        await queryRunner.query(`CREATE TYPE "public"."audit_action_enum" AS ENUM('create_release_request', 'approve_release', 'reject_release', 'trigger_deployment', 'deployment_success', 'deployment_failed', 'submit_rollback', 'close_release')`);
        
        await queryRunner.query(`CREATE TABLE "users" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "username" character varying(100) NOT NULL, 
            "password" character varying(255) NOT NULL, 
            "email" character varying(100) NOT NULL, 
            "role" "public"."user_role_enum" NOT NULL, 
            "is_active" boolean NOT NULL DEFAULT true, 
            CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), 
            CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), 
            CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`CREATE TABLE "applications" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "name" character varying(100) NOT NULL, 
            "description" character varying(255), 
            "git_repository" character varying(255), 
            "is_active" boolean NOT NULL DEFAULT true, 
            CONSTRAINT "UQ_676d5c095414a6629f64743866e" UNIQUE ("name"), 
            CONSTRAINT "PK_938c0a27255637bde919ad01876" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`CREATE TABLE "environments" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "name" character varying(50) NOT NULL, 
            "description" character varying(255), 
            "is_production" boolean NOT NULL DEFAULT false, 
            "is_active" boolean NOT NULL DEFAULT true, 
            CONSTRAINT "UQ_984018763825d3b3e183d10943c" UNIQUE ("name"), 
            CONSTRAINT "PK_2030b2be7814a5603958b9ab867" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`CREATE TABLE "release_requests" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "title" character varying(100) NOT NULL, 
            "description" text, 
            "status" "public"."release_status_enum" NOT NULL DEFAULT 'submitted', 
            "version" character varying(100) NOT NULL, 
            "build_artifact_url" character varying(255), 
            "pipeline_run_id" character varying(100), 
            "rollback_note" text, 
            "submitter_id" uuid NOT NULL, 
            "application_id" uuid NOT NULL, 
            "environment_id" uuid NOT NULL, 
            "submitted_at" TIMESTAMP, 
            "approved_at" TIMESTAMP, 
            "rejected_at" TIMESTAMP, 
            "deploying_at" TIMESTAMP, 
            "deployed_at" TIMESTAMP, 
            "failed_at" TIMESTAMP, 
            "rolled_back_at" TIMESTAMP, 
            "closed_at" TIMESTAMP, 
            CONSTRAINT "UQ_6a89c64e08562217c38a08b28cf" UNIQUE ("pipeline_run_id"), 
            CONSTRAINT "PK_b404273f4540e484f351c323674" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`CREATE TABLE "approval_records" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "is_approved" boolean NOT NULL, 
            "comment" text, 
            "approver_id" uuid NOT NULL, 
            "release_request_id" uuid NOT NULL, 
            "approved_at" TIMESTAMP NOT NULL, 
            CONSTRAINT "PK_343885f0b2198c56b41507c8530" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`CREATE TABLE "deployment_records" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "pipeline_run_id" character varying(100) NOT NULL, 
            "status" "public"."release_status_enum" NOT NULL, 
            "log_message" text, 
            "error_message" text, 
            "deployer_id" uuid, 
            "release_request_id" uuid NOT NULL, 
            "started_at" TIMESTAMP, 
            "completed_at" TIMESTAMP, 
            CONSTRAINT "UQ_6d1a6f0493a0942433e72a6d7e5" UNIQUE ("pipeline_run_id"), 
            CONSTRAINT "PK_d43885f0b2198c56b41507c8530" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`CREATE TABLE "audit_logs" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "action" "public"."audit_action_enum" NOT NULL, 
            "description" text NOT NULL, 
            "details" json, 
            "from_status" "public"."release_status_enum", 
            "to_status" "public"."release_status_enum", 
            "user_id" uuid, 
            "release_request_id" uuid, 
            CONSTRAINT "PK_851d519f3150b992568d5b5f9c8" PRIMARY KEY ("id")
        )`);
        
        await queryRunner.query(`ALTER TABLE "release_requests" ADD CONSTRAINT "FK_9a1f3c6b8b7c6d5e7f8a9b0c1d2" FOREIGN KEY ("submitter_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "release_requests" ADD CONSTRAINT "FK_1b2c3d4e5f6a7b8c9d0e1f2a3b4" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "release_requests" ADD CONSTRAINT "FK_2c3d4e5f6a7b8c9d0e1f2a3b4c5" FOREIGN KEY ("environment_id") REFERENCES "environments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        
        await queryRunner.query(`ALTER TABLE "approval_records" ADD CONSTRAINT "FK_3d4e5f6a7b8c9d0e1f2a3b4c5d6" FOREIGN KEY ("approver_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "approval_records" ADD CONSTRAINT "FK_4e5f6a7b8c9d0e1f2a3b4c5d6e7" FOREIGN KEY ("release_request_id") REFERENCES "release_requests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        
        await queryRunner.query(`ALTER TABLE "deployment_records" ADD CONSTRAINT "FK_5f6a7b8c9d0e1f2a3b4c5d6e7f8" FOREIGN KEY ("deployer_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "deployment_records" ADD CONSTRAINT "FK_6a7b8c9d0e1f2a3b4c5d6e7f8g9" FOREIGN KEY ("release_request_id") REFERENCES "release_requests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        
        await queryRunner.query(`ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_7b8c9d0e1f2a3b4c5d6e7f8g9h0" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_8c9d0e1f2a3b4c5d6e7f8g9h0i1" FOREIGN KEY ("release_request_id") REFERENCES "release_requests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_8c9d0e1f2a3b4c5d6e7f8g9h0i1"`);
        await queryRunner.query(`ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_7b8c9d0e1f2a3b4c5d6e7f8g9h0"`);
        await queryRunner.query(`ALTER TABLE "deployment_records" DROP CONSTRAINT "FK_6a7b8c9d0e1f2a3b4c5d6e7f8g9"`);
        await queryRunner.query(`ALTER TABLE "deployment_records" DROP CONSTRAINT "FK_5f6a7b8c9d0e1f2a3b4c5d6e7f8"`);
        await queryRunner.query(`ALTER TABLE "approval_records" DROP CONSTRAINT "FK_4e5f6a7b8c9d0e1f2a3b4c5d6e7"`);
        await queryRunner.query(`ALTER TABLE "approval_records" DROP CONSTRAINT "FK_3d4e5f6a7b8c9d0e1f2a3b4c5d6"`);
        await queryRunner.query(`ALTER TABLE "release_requests" DROP CONSTRAINT "FK_2c3d4e5f6a7b8c9d0e1f2a3b4c5"`);
        await queryRunner.query(`ALTER TABLE "release_requests" DROP CONSTRAINT "FK_1b2c3d4e5f6a7b8c9d0e1f2a3b4"`);
        await queryRunner.query(`ALTER TABLE "release_requests" DROP CONSTRAINT "FK_9a1f3c6b8b7c6d5e7f8a9b0c1d2"`);
        
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP TABLE "deployment_records"`);
        await queryRunner.query(`DROP TABLE "approval_records"`);
        await queryRunner.query(`DROP TABLE "release_requests"`);
        await queryRunner.query(`DROP TABLE "environments"`);
        await queryRunner.query(`DROP TABLE "applications"`);
        await queryRunner.query(`DROP TABLE "users"`);
        
        await queryRunner.query(`DROP TYPE "public"."audit_action_enum"`);
        await queryRunner.query(`DROP TYPE "public"."release_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."user_role_enum"`);
        
        await queryRunner.query(`DROP EXTENSION IF EXISTS "uuid-ossp"`);
    }
}
