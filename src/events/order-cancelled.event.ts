export class OrderCancelledEvent {
  constructor(
    readonly orderId: string,
    readonly reason: string,
  ) {}
}
