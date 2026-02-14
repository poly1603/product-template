/**
 * 工作流服务接口
 *
 * 由 @product/workflow-module 实现，通过 WORKFLOW_SERVICE Token 注入。
 * 供报销、合同、印章等需要审批流的模块调用。
 */
export interface IWorkflowService {
  /** 启动一个流程实例 */
  startInstance(definitionKey: string, initiatorId: string, businessKey: string, variables?: Record<string, any>): Promise<WorkflowInstanceInfo>;
  /** 查询用户的待办任务数 */
  countPendingTasks(userId: string): Promise<number>;
  /** 取消流程实例 */
  cancelInstance(instanceId: string, reason?: string): Promise<void>;
}

export interface WorkflowInstanceInfo {
  id: string;
  definitionId: string;
  businessKey: string;
  status: string;
  initiatorId: string;
  createdAt: Date;
}
