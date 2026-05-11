import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { Application } from '../entities/application.entity';
import { Environment } from '../entities/environment.entity';
import { UserRole } from '../common/enums/user-role.enum';

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'devops_release',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: false,
  logging: true,
});

async function seed() {
  console.log('Starting seed...');
  
  await dataSource.initialize();
  
  const userRepository = dataSource.getRepository(User);
  const applicationRepository = dataSource.getRepository(Application);
  const environmentRepository = dataSource.getRepository(Environment);
  
  const saltRounds = 10;
  const defaultPassword = await bcrypt.hash('password123', saltRounds);
  
  const existingDeveloper = await userRepository.findOne({ where: { username: 'developer' } });
  const existingApprover = await userRepository.findOne({ where: { username: 'approver' } });
  
  if (!existingDeveloper) {
    const developer = userRepository.create({
      username: 'developer',
      password: defaultPassword,
      email: 'developer@example.com',
      role: UserRole.DEVELOPER,
      isActive: true,
    });
    await userRepository.save(developer);
    console.log('Created developer user: username=developer, password=password123');
  } else {
    console.log('Developer user already exists');
  }
  
  if (!existingApprover) {
    const approver = userRepository.create({
      username: 'approver',
      password: defaultPassword,
      email: 'approver@example.com',
      role: UserRole.APPROVER,
      isActive: true,
    });
    await userRepository.save(approver);
    console.log('Created approver user: username=approver, password=password123');
  } else {
    console.log('Approver user already exists');
  }
  
  const existingApp1 = await applicationRepository.findOne({ where: { name: 'user-service' } });
  const existingApp2 = await applicationRepository.findOne({ where: { name: 'order-service' } });
  
  if (!existingApp1) {
    const app1 = applicationRepository.create({
      name: 'user-service',
      description: '用户服务，负责用户管理和认证',
      gitRepository: 'https://github.com/example/user-service.git',
      isActive: true,
    });
    await applicationRepository.save(app1);
    console.log('Created application: user-service');
  } else {
    console.log('Application user-service already exists');
  }
  
  if (!existingApp2) {
    const app2 = applicationRepository.create({
      name: 'order-service',
      description: '订单服务，负责订单管理和处理',
      gitRepository: 'https://github.com/example/order-service.git',
      isActive: true,
    });
    await applicationRepository.save(app2);
    console.log('Created application: order-service');
  } else {
    console.log('Application order-service already exists');
  }
  
  const existingDevEnv = await environmentRepository.findOne({ where: { name: 'dev' } });
  const existingProdEnv = await environmentRepository.findOne({ where: { name: 'prod' } });
  
  if (!existingDevEnv) {
    const devEnv = environmentRepository.create({
      name: 'dev',
      description: '开发环境',
      isProduction: false,
      isActive: true,
    });
    await environmentRepository.save(devEnv);
    console.log('Created environment: dev');
  } else {
    console.log('Environment dev already exists');
  }
  
  if (!existingProdEnv) {
    const prodEnv = environmentRepository.create({
      name: 'prod',
      description: '生产环境',
      isProduction: true,
      isActive: true,
    });
    await environmentRepository.save(prodEnv);
    console.log('Created environment: prod');
  } else {
    console.log('Environment prod already exists');
  }
  
  console.log('Seed completed successfully!');
  console.log('');
  console.log('Test Accounts:');
  console.log('  - Developer: username=developer, password=password123');
  console.log('  - Approver: username=approver, password=password123');
  console.log('');
  console.log('Applications:');
  console.log('  - user-service');
  console.log('  - order-service');
  console.log('');
  console.log('Environments:');
  console.log('  - dev (非生产环境)');
  console.log('  - prod (生产环境)');
  
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});