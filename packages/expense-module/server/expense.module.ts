import { Module } from '@nestjs/common';
import { EXPENSE_SERVICE } from '@product/core';
import { ExpenseCategoryService } from './services/expense-category.service';
import { ExpenseReportService } from './services/expense-report.service';
import { ExpenseController } from './controllers/expense.controller';

@Module({
  controllers: [ExpenseController],
  providers: [
    ExpenseCategoryService,
    ExpenseReportService,
    { provide: EXPENSE_SERVICE, useExisting: ExpenseReportService },
  ],
  exports: [
    ExpenseCategoryService,
    ExpenseReportService,
    EXPENSE_SERVICE,
  ],
})
export class ExpenseServerModule {}
