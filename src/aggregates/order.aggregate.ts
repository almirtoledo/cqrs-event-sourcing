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

  private status:
    | 'none'
    | 'created'
    | 'payment_processed'
    | 'stock_reserved'
    | 'stock_failed'
    | 'refunded'
    | 'cancelled' = 'none';
  private paymentProcessed = false;
  private stockReserved = false;
  private version = 0;

  createOrder() {
    this.apply(new OrderCreatedEvent(this.id));
    this.onOrderCreated();
  }

  processPayment() {
    this.apply(new PaymentProcessedEvent(this.id));
    this.onPaymentProcessed();
  }

  reserveStock(success: boolean) {
    if (success) {
      this.apply(new StockReservedEvent(this.id));
      this.onStockReserved();
    } else {
      this.apply(new StockReservationFailedEvent(this.id));
      this.onStockReservationFailed();
    }
  }

  refundPayment() {
    this.apply(new PaymentRefundedEvent(this.id));
    this.onPaymentRefunded();
  }

  cancelOrder(reason: string) {
    this.apply(new OrderCancelledEvent(this.id, reason));
    this.onOrderCancelled();
  }

  private onOrderCreated() {
    this.status = 'created';
    this.version++;
  }

  private onPaymentProcessed() {
    this.paymentProcessed = true;
    this.status = 'payment_processed';
    this.version++;
  }

  private onStockReserved() {
    this.stockReserved = true;
    this.status = 'stock_reserved';
    this.version++;
  }

  private onStockReservationFailed() {
    this.stockReserved = false;
    this.status = 'stock_failed';
    this.version++;
  }

  private onPaymentRefunded() {
    this.paymentProcessed = false;
    this.status = 'refunded';
    this.version++;
  }

  private onOrderCancelled() {
    this.status = 'cancelled';
    this.version++;
  }

  loadFromHistory(events: any[]) {
    for (const evt of events) {
      const name =
        (evt && evt.constructor && evt.constructor.name) || evt.type || '';
      switch (name) {
        case 'OrderCreatedEvent':
          this.onOrderCreated();
          break;
        case 'PaymentProcessedEvent':
          this.onPaymentProcessed();
          break;
        case 'StockReservedEvent':
          this.onStockReserved();
          break;
        case 'StockReservationFailedEvent':
          this.onStockReservationFailed();
          break;
        case 'PaymentRefundedEvent':
          this.onPaymentRefunded();
          break;
        case 'OrderCancelledEvent':
          this.onOrderCancelled();
          break;
        default:
          break;
      }
    }
  }

  getState() {
    return {
      status: this.status,
      paymentProcessed: this.paymentProcessed,
      stockReserved: this.stockReserved,
      version: this.version,
    };
  }
}
