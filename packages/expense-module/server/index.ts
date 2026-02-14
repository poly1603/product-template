import { defineServerModule, EXPENSE_SERVICE } from '@product/core';
import { ExpenseServerModule } from './expense.module';

export default defineServerModule({
  name: 'expense',
  module: ExpenseServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [EXPENSE_SERVICE],
  dependencies: [],
});

export { ExpenseServerModule } from './expense.module';
export { ExpenseCategoryService } from './services/expense-category.service';
export { ExpenseReportService } from './services/expense-report.service';
