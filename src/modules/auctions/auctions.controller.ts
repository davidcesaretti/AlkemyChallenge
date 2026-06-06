import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { AuctionsService } from './auctions.service';
import { AuctionResponseDto } from './dto/auction-response.dto';
import { CreateAuctionDto } from './dto/create-auction.dto';

@ApiTags('auctions')
@Controller('auctions')
export class AuctionsController {
  constructor(private readonly auctionsService: AuctionsService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new auction (admin only)' })
  @ApiResponse({ status: 201, type: AuctionResponseDto })
  create(
    @Body() dto: CreateAuctionDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<AuctionResponseDto> {
    return this.auctionsService.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List all auctions' })
  @ApiResponse({ status: 200, type: [AuctionResponseDto] })
  findAll(): Promise<AuctionResponseDto[]> {
    return this.auctionsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get auction by id' })
  @ApiResponse({ status: 200, type: AuctionResponseDto })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AuctionResponseDto> {
    return this.auctionsService.findOne(id);
  }

  @Patch(':id/start')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Start an auction (admin only)' })
  @ApiResponse({ status: 200, type: AuctionResponseDto })
  start(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<AuctionResponseDto> {
    return this.auctionsService.start(id, user.sub);
  }

  @Patch(':id/close')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Manually close an auction (admin only)' })
  @ApiResponse({ status: 200, type: AuctionResponseDto })
  close(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<AuctionResponseDto> {
    return this.auctionsService.closeAuction(id, user.sub);
  }
}
