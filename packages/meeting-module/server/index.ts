import { defineServerModule, MEETING_SERVICE } from '@product/core';
import { MeetingServerModule } from './meeting.module';

export default defineServerModule({
  name: 'meeting',
  module: MeetingServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [MEETING_SERVICE],
  dependencies: [],
});

export { MeetingServerModule } from './meeting.module';
export { MeetingRoomService } from './services/meeting-room.service';
export { MeetingBookingService } from './services/meeting-booking.service';
