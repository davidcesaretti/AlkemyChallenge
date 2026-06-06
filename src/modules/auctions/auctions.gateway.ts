import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuctionClosedEventDto } from './dto/auction-closed-event.dto';
import { AuctionUpdatedEventDto } from './dto/auction-updated-event.dto';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/auctions',
})
export class AuctionsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(AuctionsGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  emitAuctionUpdated(payload: AuctionUpdatedEventDto): void {
    this.server.emit('auction.updated', payload);
  }

  emitAuctionClosed(payload: AuctionClosedEventDto): void {
    this.server.emit('auction.closed', payload);
  }
}
