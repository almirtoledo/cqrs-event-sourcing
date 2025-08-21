import { AggregateRoot } from '@nestjs/cqrs';
import { OrderCancelledEvent } from 'src/events/order-cancelled.event';
import { OrderCreatedEvent } from 'src/events/order-created.event';
import { PaymentProcessedEvent } from 'src/events/payment-processed.event';
import { PaymentRefundedEvent } from 'src/events/payment-refunded.event';
import { StockReservationFailedEvent } from 'src/events/stock-reservation-failed.event';
import { StockReservedEvent } from 'src/events/stock-reserved.event';

export class OrderAggregate extends AggregateRoot {
  constructor(public readonly id: string) {
    super();
  }

  createOrder() {
    this.apply(new OrderCreatedEvent(this.id));
  }

  processPayment() {
    this.apply(new PaymentProcessedEvent(this.id));
  }

  reserveStock(success: boolean) {
    if (success) {
      this.apply(new StockReservedEvent(this.id));
    } else {
      this.apply(new StockReservationFailedEvent(this.id));
    }
  }

  refundPayment() {
    this.apply(new PaymentRefundedEvent(this.id));
  }

  cancelOrder(reason: string) {
    this.apply(new OrderCancelledEvent(this.id, reason));
  }
}
