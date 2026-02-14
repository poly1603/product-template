import { defineServerModule, USER_SERVICE } from '@product/core';
import { UserServerModule } from './user.module';

export default defineServerModule({
  name: 'user',
  module: UserServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [USER_SERVICE],
  dependencies: [],
});

export { UserServerModule } from './user.module';
export { UsersService } from './services/users.service';
export { OrganizationService } from './services/organization.service';
export { UserGroupService } from './services/user-group.service';
export { PositionService } from './services/position.service';
