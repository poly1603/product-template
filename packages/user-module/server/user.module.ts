import { Module } from '@nestjs/common';
import { USER_SERVICE } from '@product/core';
import { UsersService } from './services/users.service';
import { OrganizationService } from './services/organization.service';
import { UserGroupService } from './services/user-group.service';
import { PositionService } from './services/position.service';
import { UsersController } from './controllers/users.controller';
import { OrganizationController } from './controllers/organization.controller';
import { UserGroupController } from './controllers/user-group.controller';
import { PositionController } from './controllers/position.controller';

@Module({
  controllers: [UsersController, OrganizationController, UserGroupController, PositionController],
  providers: [
    PositionService,
    UsersService,
    OrganizationService,
    UserGroupService,
    // 注册 USER_SERVICE Token，供 auth-module 等消费
    { provide: USER_SERVICE, useExisting: UsersService },
  ],
  exports: [UsersService, OrganizationService, UserGroupService, PositionService, USER_SERVICE],
})
export class UserServerModule {}
