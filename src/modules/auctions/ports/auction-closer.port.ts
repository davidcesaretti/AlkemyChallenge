export interface AuctionCloserPort {
  closeAuction(id: string, actorId?: string | null): Promise<unknown>;
}

export const AUCTION_CLOSER = Symbol('AUCTION_CLOSER');
