import { Injectable } from '@nestjs/common';
import {
  AuctionEvent,
  Prisma,
} from '../../database/prisma/prisma-client';
import { AuctionEventType } from '../../common/enums/auction-event-type.enum';
import { AuctionEventResponseDto } from './dto/auction-event-response.dto';
import { CreateAuctionEventDto } from './dto/create-auction-event.dto';
import { AuctionEventsRepository } from '../../database/auction-event/auction-events.repository';

@Injectable()
export class AuctionEventsService {
  constructor(
    private readonly auctionEventsRepository: AuctionEventsRepository,
  ) {}

  async create(
    dto: CreateAuctionEventDto,
    tx?: Prisma.TransactionClient,
  ): Promise<AuctionEventResponseDto> {
    const event = await this.auctionEventsRepository.create(
      {
        auctionId: dto.auctionId,
        actorId: dto.actorId,
        type: dto.type,
        metadata: dto.metadata,
      },
      tx,
    );

    return this.toResponse(event);
  }

  async findByAuction(auctionId: string): Promise<AuctionEventResponseDto[]> {
    const events = await this.auctionEventsRepository.findByAuction(auctionId);
    return events.map((event) => this.toResponse(event));
  }

  private toResponse(event: AuctionEvent): AuctionEventResponseDto {
    return {
      id: event.id,
      auctionId: event.auctionId,
      actorId: event.actorId,
      type: event.type as AuctionEventType,
      metadata: event.metadata as Record<string, unknown>,
      createdAt: event.createdAt,
    };
  }
}
