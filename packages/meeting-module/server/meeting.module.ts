import { Module } from '@nestjs/common';
import { MEETING_SERVICE } from '@product/core';
import { MeetingRoomService } from './services/meeting-room.service';
import { MeetingBookingService } from './services/meeting-booking.service';
import { MeetingController } from './controllers/meeting.controller';

@Module({
  controllers: [MeetingController],
  providers: [
    MeetingRoomService,
    MeetingBookingService,
    { provide: MEETING_SERVICE, useExisting: MeetingBookingService },
  ],
  exports: [
    MeetingRoomService,
    MeetingBookingService,
    MEETING_SERVICE,
  ],
})
export class MeetingServerModule {}
