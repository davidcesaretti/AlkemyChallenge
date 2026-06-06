import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { BidsService } from './bids.service';
import { BidResponseDto } from './dto/bid-response.dto';
import { PlaceBidDto } from './dto/place-bid.dto';

@ApiTags('bids')
@Controller('auctions/:auctionId/bids')
export class BidsController {
  constructor(private readonly bidsService: BidsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BIDDER)
  @ApiOperation({ summary: 'Place a bid on an active auction (bidder only)' })
  @ApiResponse({ status: 201, type: BidResponseDto })
  placeBid(
    @Param('auctionId', ParseUUIDPipe) auctionId: string,
    @Body() dto: PlaceBidDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<BidResponseDto> {
    return this.bidsService.placeBid(auctionId, user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List bids for an auction' })
  @ApiResponse({ status: 200, type: [BidResponseDto] })
  findByAuction(
    @Param('auctionId', ParseUUIDPipe) auctionId: string,
  ): Promise<BidResponseDto[]> {
    return this.bidsService.findByAuction(auctionId);
  }
}
