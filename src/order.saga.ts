import { Injectable } from '@nestjs/common';
import { ICommand, Saga } from '@nestjs/cqrs';
import { EMPTY, Observable, mergeMap, of } from 'rxjs';
import { CancelOrderCommand } from 'src/commands/cancel-order.command';
import { ProcessPaymentCommand } from 'src/commands/process-payment.command';
import { RefundPaymentCommand } from 'src/commands/refund-payment.command';
import { ReserveStockCommand } from 'src/commands/reserve-stock.command';
import { OrderCreatedEvent } from 'src/events/order-created.event';
import { PaymentProcessedEvent } from 'src/events/payment-processed.event';
import { PaymentRefundedEvent } from 'src/events/payment-refunded.event';
import { StockReservationFailedEvent } from 'src/events/stock-reservation-failed.event';

@Injectable()
export class OrderSaga {
  @Saga()
  orderWorkflow = (events$: Observable<any>): Observable<ICommand> => {
    return events$.pipe(
      mergeMap((event) => {
        if (event instanceof OrderCreatedEvent) {
          return of(new ProcessPaymentCommand(event.orderId));
        }

        if (event instanceof PaymentProcessedEvent) {
          return of(new ReserveStockCommand(event.orderId));
        }

        if (event instanceof StockReservationFailedEvent) {
          return of(new RefundPaymentCommand(event.orderId));
        }

        if (event instanceof PaymentRefundedEvent) {
          return of(
            new CancelOrderCommand(
              event.orderId,
              'Falha na reserva de estoque',
            ),
          );
        }

        return EMPTY;
      }),
    );
  };
}
