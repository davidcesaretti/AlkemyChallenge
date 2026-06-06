import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuctionEventsService } from './auction-events.service';
import { AuctionEventResponseDto } from './dto/auction-event-response.dto';

@ApiTags('auction-events')
@ApiBearerAuth()
@Controller('auctions/:auctionId/events')
export class AuctionEventsController {
  constructor(private readonly auctionEventsService: AuctionEventsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List audit events for an auction' })
  @ApiResponse({ status: 200, type: [AuctionEventResponseDto] })
  findByAuction(
    @Param('auctionId', ParseUUIDPipe) auctionId: string,
  ): Promise<AuctionEventResponseDto[]> {
    return this.auctionEventsService.findByAuction(auctionId);
  }
}
