import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';

config();

const configService = new ConfigService();

const isTsNode = process.argv[1]?.includes('ts-node') || process.argv[1]?.includes('tsx');
const entitiesPath = isTsNode 
  ? ['src/entities/*.entity.ts'] 
  : ['dist/entities/*.entity.js'];
const migrationsPath = isTsNode 
  ? ['src/migrations/*.ts'] 
  : ['dist/migrations/*.js'];

export default new DataSource({
  type: 'postgres',
  host: configService.get('DB_HOST'),
  port: configService.get('DB_PORT'),
  username: configService.get('DB_USERNAME'),
  password: configService.get('DB_PASSWORD'),
  database: configService.get('DB_NAME'),
  entities: entitiesPath,
  migrations: migrationsPath,
  synchronize: false,
  logging: true,
});