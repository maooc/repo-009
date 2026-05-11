# DevOps 发布审批与部署记录系统

一个基于 Node.js + NestJS + PostgreSQL 的 MVP 级发布审批与部署记录系统。

## 功能特性

- **发布申请**：开发者为应用创建生产发布申请
- **审批流程**：审批人可以批准或驳回发布申请
- **Mock 部署**：使用 MockPipelineProvider 模拟部署流程
- **幂等回调**：pipeline_run_id 唯一，重复回调不重复改变状态
- **回滚机制**：部署失败后可以提交回滚记录并关闭发布单
- **审计日志**：完整记录所有操作的审计链路

## 技术栈

- **Node.js**: 20+
- **NestJS**: 10.x
- **PostgreSQL**: 15.x
- **TypeORM**: 0.3.x
- **JWT**: 用于身份认证
- **Dockerfile**: 自包含一键启动

## 数据表设计

系统包含 7 张核心数据表：

1. **users** - 用户表
2. **applications** - 应用表
3. **environments** - 环境表
4. **release_requests** - 发布申请表
5. **approval_records** - 审批记录表
6. **deployment_records** - 部署记录表
7. **audit_logs** - 审计日志表

## 发布单状态

- `submitted` - 已提交
- `approved` - 已批准
- `rejected` - 已驳回
- `deploying` - 部署中
- `deployed` - 已部署
- `failed` - 部署失败
- `rolled_back` - 已回滚
- `closed` - 已关闭

## 状态机转换规则

```
submitted → approved → deploying → deployed
    ↓            ↓
  rejected      ↓
                 ↓
              failed → rolled_back → closed
```

## 快速开始

### 前置条件

- Docker

### 一键启动

```bash
docker build -t devops-release-approval-deployment-system .
docker run -d -p 18009:3000 --name docker-question-009 devops-release-approval-deployment-system
```

Dockerfile 会在镜像内安装并启动 PostgreSQL，不依赖外部数据库服务。

首次启动时，系统会自动：
1. 启动容器内 PostgreSQL
2. 创建数据库并运行迁移
3. 初始化种子数据
4. 启动 NestJS 应用

### 查看日志

```bash
docker logs -f docker-question-009
```

### 停止服务

```bash
docker rm -f docker-question-009
```

## 测试账号

系统默认创建以下测试账号：

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| developer | password123 | DEVELOPER | 开发者，可创建发布申请 |
| approver | password123 | APPROVER | 审批人，可审批、触发部署、提交回滚 |

## 种子数据

系统默认创建：

### 应用
- `user-service` - 用户服务
- `order-service` - 订单服务

### 环境
- `dev` - 开发环境（非生产）
- `prod` - 生产环境

## API 接口

### 1. 登录

```bash
curl -X POST http://127.0.0.1:18009/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "developer",
    "password": "password123"
  }'
```

响应示例：
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "username": "developer",
    "email": "developer@example.com",
    "role": "developer"
  }
}
```

### 2. 获取应用列表

```bash
curl -X GET http://127.0.0.1:18009/api/applications \
  -H "Authorization: Bearer <accessToken>"
```

### 3. 获取环境列表

```bash
curl -X GET http://127.0.0.1:18009/api/environments \
  -H "Authorization: Bearer <accessToken>"
```

### 4. 创建发布申请

```bash
curl -X POST http://127.0.0.1:18009/api/release-requests \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <developerToken>" \
  -d '{
    "title": "发布 user-service v1.0.0 到生产环境",
    "description": "包含新功能 A 和 Bug 修复 B",
    "version": "v1.0.0",
    "applicationId": "<applicationId>",
    "environmentId": "<prodEnvironmentId>"
  }'
```

### 5. 获取发布申请列表

```bash
curl -X GET http://127.0.0.1:18009/api/release-requests \
  -H "Authorization: Bearer <accessToken>"
```

可选查询参数：
- `applicationId` - 按应用过滤
- `environmentId` - 按环境过滤
- `status` - 按状态过滤

### 6. 获取发布申请详情

```bash
curl -X GET http://127.0.0.1:18009/api/release-requests/<releaseRequestId> \
  -H "Authorization: Bearer <accessToken>"
```

### 7. 审批通过

```bash
curl -X POST http://127.0.0.1:18009/api/approvals/<releaseRequestId>/approve \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <approverToken>" \
  -d '{
    "comment": "代码已审核，同意发布"
  }'
```

### 8. 审批驳回

```bash
curl -X POST http://127.0.0.1:18009/api/approvals/<releaseRequestId>/reject \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <approverToken>" \
  -d '{
    "comment": "存在安全漏洞，需要修复后重新提交"
  }'
```

### 9. 触发部署

```bash
curl -X POST http://127.0.0.1:18009/api/deployments/<releaseRequestId>/trigger \
  -H "Authorization: Bearer <approverToken>"
```

响应示例：
```json
{
  "pipelineRunId": "pipeline-abc12345",
  "releaseRequest": {
    "id": "uuid",
    "status": "deploying",
    "pipelineRunId": "pipeline-abc12345",
    ...
  }
}
```

### 10. Mock Pipeline 回调

**成功回调示例：**

```bash
curl -X POST http://127.0.0.1:18009/api/deployments/callback \
  -H "Content-Type: application/json" \
  -d '{
    "pipelineRunId": "pipeline-abc12345",
    "success": true,
    "logMessage": "部署成功！所有服务已启动"
  }'
```

**失败回调示例：**

```bash
curl -X POST http://127.0.0.1:18009/api/deployments/callback \
  -H "Content-Type: application/json" \
  -d '{
    "pipelineRunId": "pipeline-abc12345",
    "success": false,
    "errorMessage": "数据库连接超时，部署失败"
  }'
```

**幂等性说明：**

同一 `pipelineRunId` 多次调用回调接口时，只有第一次会生效，后续调用会返回 `processed: false`，确保幂等性。

### 11. 提交回滚记录

```bash
curl -X POST http://127.0.0.1:18009/api/deployments/<releaseRequestId>/rollback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <approverToken>" \
  -d '{
    "rollbackNote": "已回滚到上一个版本 v0.9.9，数据库已恢复"
  }'
```

提交回滚后，发布单状态会从 `failed` 变为 `rolled_back`，然后自动变为 `closed`。

### 12. 获取审计日志列表

```bash
curl -X GET http://127.0.0.1:18009/api/audit-logs \
  -H "Authorization: Bearer <accessToken>"
```

可选查询参数：
- `releaseRequestId` - 按发布申请过滤
- `userId` - 按用户过滤
- `action` - 按操作类型过滤

## 验收步骤

按照以下步骤验证完整的核心链路：

### 步骤 1：登录获取 Token

```bash
# 开发者登录
DEV_TOKEN=$(curl -s -X POST http://127.0.0.1:18009/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"developer","password":"password123"}' | jq -r '.accessToken')

echo "开发者 Token: $DEV_TOKEN"

# 审批人登录
APPROVER_TOKEN=$(curl -s -X POST http://127.0.0.1:18009/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"approver","password":"password123"}' | jq -r '.accessToken')

echo "审批人 Token: $APPROVER_TOKEN"
```

### 步骤 2：获取应用和环境 ID

```bash
# 获取应用列表
APPS=$(curl -s -X GET http://127.0.0.1:18009/api/applications \
  -H "Authorization: Bearer $DEV_TOKEN")

echo "应用列表:"
echo "$APPS" | jq .

# 获取环境列表
ENVS=$(curl -s -X GET http://127.0.0.1:18009/api/environments \
  -H "Authorization: Bearer $DEV_TOKEN")

echo "环境列表:"
echo "$ENVS" | jq .

# 提取 user-service 的 ID
APP_ID=$(echo "$APPS" | jq -r '.[] | select(.name=="user-service") | .id')

# 提取 prod 环境的 ID
ENV_ID=$(echo "$ENVS" | jq -r '.[] | select(.name=="prod") | .id')

echo "应用 ID: $APP_ID"
echo "生产环境 ID: $ENV_ID"
```

### 步骤 3：开发者创建发布申请

```bash
RELEASE=$(curl -s -X POST http://127.0.0.1:18009/api/release-requests \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DEV_TOKEN" \
  -d "{
    \"title\": \"发布 user-service v1.0.0 到生产环境\",
    \"description\": \"新功能上线\",
    \"version\": \"v1.0.0\",
    \"applicationId\": \"$APP_ID\",
    \"environmentId\": \"$ENV_ID\"
  }")

RELEASE_ID=$(echo "$RELEASE" | jq -r '.id')
RELEASE_STATUS=$(echo "$RELEASE" | jq -r '.status')

echo "发布申请 ID: $RELEASE_ID"
echo "当前状态: $RELEASE_STATUS"
echo "完整响应:"
echo "$RELEASE" | jq .
```

### 步骤 4：审批人批准发布

```bash
APPROVED=$(curl -s -X POST http://127.0.0.1:18009/api/approvals/$RELEASE_ID/approve \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $APPROVER_TOKEN" \
  -d '{"comment": "代码审核通过，同意发布"}')

NEW_STATUS=$(echo "$APPROVED" | jq -r '.status')

echo "审批后状态: $NEW_STATUS"
echo "完整响应:"
echo "$APPROVED" | jq .
```

### 步骤 5：触发 Mock 部署

```bash
TRIGGERED=$(curl -s -X POST http://127.0.0.1:18009/api/deployments/$RELEASE_ID/trigger \
  -H "Authorization: Bearer $APPROVER_TOKEN")

PIPELINE_RUN_ID=$(echo "$TRIGGERED" | jq -r '.pipelineRunId')
DEPLOY_STATUS=$(echo "$TRIGGERED" | jq -r '.releaseRequest.status')

echo "Pipeline Run ID: $PIPELINE_RUN_ID"
echo "触发后状态: $DEPLOY_STATUS"
echo "完整响应:"
echo "$TRIGGERED" | jq .
```

### 步骤 6：验证幂等性 - 重复发送同一 pipeline_run_id 回调

```bash
# 第一次回调（成功）
CALLBACK1=$(curl -s -X POST http://127.0.0.1:18009/api/deployments/callback \
  -H "Content-Type: application/json" \
  -d "{
    \"pipelineRunId\": \"$PIPELINE_RUN_ID\",
    \"success\": true,
    \"logMessage\": \"部署成功！\"
  }")

PROCESSED1=$(echo "$CALLBACK1" | jq -r '.processed')
STATUS1=$(echo "$CALLBACK1" | jq -r '.releaseRequest.status')

echo "第一次回调:"
echo "  processed: $PROCESSED1"
echo "  状态: $STATUS1"

# 第二次回调（相同 pipeline_run_id）
CALLBACK2=$(curl -s -X POST http://127.0.0.1:18009/api/deployments/callback \
  -H "Content-Type: application/json" \
  -d "{
    \"pipelineRunId\": \"$PIPELINE_RUN_ID\",
    \"success\": false,
    \"errorMessage\": \"模拟失败\"
  }")

PROCESSED2=$(echo "$CALLBACK2" | jq -r '.processed')

echo "第二次回调（幂等验证）:"
echo "  processed: $PROCESSED2 (应为 false，说明幂等生效)"

# 验证发布单状态未改变
FINAL_STATUS=$(curl -s -X GET http://127.0.0.1:18009/api/release-requests/$RELEASE_ID \
  -H "Authorization: Bearer $APPROVER_TOKEN" | jq -r '.status')

echo "最终状态: $FINAL_STATUS (应为 deployed，未被第二次回调改变)"
```

### 步骤 7：模拟失败并提交回滚记录（完整链路）

为了测试完整链路，让我们创建一个新的发布申请，模拟部署失败，然后提交回滚。

```bash
# 1. 创建新的发布申请
RELEASE2=$(curl -s -X POST http://127.0.0.1:18009/api/release-requests \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $DEV_TOKEN" \
  -d "{
    \"title\": \"发布 order-service v2.0.0 到生产环境\",
    \"description\": \"测试失败回滚流程\",
    \"version\": \"v2.0.0\",
    \"applicationId\": \"$APP_ID\",
    \"environmentId\": \"$ENV_ID\"
  }")

RELEASE_ID2=$(echo "$RELEASE2" | jq -r '.id')
echo "第二个发布申请 ID: $RELEASE_ID2"

# 2. 审批通过
curl -s -X POST http://127.0.0.1:18009/api/approvals/$RELEASE_ID2/approve \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $APPROVER_TOKEN" \
  -d '{"comment": "批准用于测试回滚"}' > /dev/null

# 3. 触发部署
TRIGGERED2=$(curl -s -X POST http://127.0.0.1:18009/api/deployments/$RELEASE_ID2/trigger \
  -H "Authorization: Bearer $APPROVER_TOKEN")

PIPELINE_RUN_ID2=$(echo "$TRIGGERED2" | jq -r '.pipelineRunId')
echo "第二个 Pipeline Run ID: $PIPELINE_RUN_ID2"

# 4. 发送失败回调
FAILED_CALLBACK=$(curl -s -X POST http://127.0.0.1:18009/api/deployments/callback \
  -H "Content-Type: application/json" \
  -d "{
    \"pipelineRunId\": \"$PIPELINE_RUN_ID2\",
    \"success\": false,
    \"errorMessage\": \"数据库迁移失败，回滚所有更改\"
  }")

FAILED_STATUS=$(echo "$FAILED_CALLBACK" | jq -r '.releaseRequest.status')
echo "失败回调后状态: $FAILED_STATUS"

# 5. 提交回滚记录
ROLLED_BACK=$(curl -s -X POST http://127.0.0.1:18009/api/deployments/$RELEASE_ID2/rollback \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $APPROVER_TOKEN" \
  -d '{"rollbackNote": "已回滚到 v1.9.9 版本，数据库已恢复，服务已重启"}')

ROLLED_STATUS=$(echo "$ROLLED_BACK" | jq -r '.status')
echo "回滚后状态: $ROLLED_STATUS"

# 6. 查看完整审计链路
AUDIT_LOGS=$(curl -s -X GET "http://127.0.0.1:18009/api/audit-logs?releaseRequestId=$RELEASE_ID2" \
  -H "Authorization: Bearer $APPROVER_TOKEN")

echo "完整审计链路:"
echo "$AUDIT_LOGS" | jq .
```

## 企业级特性

### 状态机

系统实现了严格的状态机，确保状态转换的合法性：

- 只有 `submitted` 状态可以转换为 `approved` 或 `rejected`
- 只有 `approved` 状态可以转换为 `deploying`
- 只有 `deploying` 状态可以转换为 `deployed` 或 `failed`
- 只有 `failed` 状态可以转换为 `rolled_back`
- 只有 `rolled_back` 状态可以转换为 `closed`

### 回调幂等

- `pipeline_run_id` 是唯一的
- 同一 `pipeline_run_id` 多次回调时，只有第一次会生效
- 后续回调会返回 `processed: false`，不会改变发布单状态

### 生产环境并发控制

- 同一应用在生产环境（`isProduction: true`）同时只能有一个 `deploying` 状态的发布单
- 这确保了生产环境的部署串行化，避免并发部署导致的问题

## API 清单

| 序号 | 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|------|
| 1 | 登录 | POST | /api/auth/login | 用户登录获取 Token |
| 2 | 应用列表 | GET | /api/applications | 获取所有应用 |
| 3 | 环境列表 | GET | /api/environments | 获取所有环境 |
| 4 | 创建发布申请 | POST | /api/release-requests | 开发者创建发布申请 |
| 5 | 发布申请列表 | GET | /api/release-requests | 获取发布申请列表 |
| 6 | 发布申请详情 | GET | /api/release-requests/:id | 获取发布申请详情 |
| 7 | 审批通过 | POST | /api/approvals/:id/approve | 审批人批准发布 |
| 8 | 审批驳回 | POST | /api/approvals/:id/reject | 审批人驳回发布 |
| 9 | 触发部署 | POST | /api/deployments/:id/trigger | 触发 Mock 部署 |
| 10 | Mock 回调 | POST | /api/deployments/callback | Mock Pipeline 回调接口 |
| 11 | 提交回滚 | POST | /api/deployments/:id/rollback | 提交回滚记录 |
| 12 | 审计日志 | GET | /api/audit-logs | 获取审计日志列表 |

## 注意事项

1. **synchronize: true**：当前配置使用 `synchronize: true`，适用于开发环境。生产环境应改为 `false` 并使用迁移脚本。

2. **JWT 密钥**：当前使用硬编码的密钥，生产环境应使用环境变量并设置强密钥。

3. **Mock 实现**：CI/CD、Webhook 签名、通知、代码仓库都使用 Mock Provider，生产环境需要替换为真实实现。

4. **幂等性**：当前幂等性基于内存中的 Set，服务重启后会丢失。生产环境应使用 Redis 或数据库来持久化已处理的 pipeline_run_id。

## License

MIT
