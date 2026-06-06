export const NotificationKey = {
  OUTBID: 'OUTBID',
  AUCTION_WON: 'AUCTION_WON',
  AUCTION_ENDED_OWNER: 'AUCTION_ENDED_OWNER',
  AUCTION_ENDED_NO_BIDS_OWNER: 'AUCTION_ENDED_NO_BIDS_OWNER',
} as const;

export type NotificationKeyType =
  (typeof NotificationKey)[keyof typeof NotificationKey];
