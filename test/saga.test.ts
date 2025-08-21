import { CqrsModule } from '@nestjs/cqrs';
import { Test, TestingModule } from '@nestjs/testing';
import { of } from 'rxjs';
import { OrderAggregate } from 'src/aggregates/order.aggregate';
import { CancelOrderCommand } from 'src/commands/cancel-order.command';
import { ProcessPaymentCommand } from 'src/commands/process-payment.command';
import { RefundPaymentCommand } from 'src/commands/refund-payment.command';
import { ReserveStockCommand } from 'src/commands/reserve-stock.command';
import { OrderCreatedEvent } from 'src/events/order-created.event';
import { PaymentProcessedEvent } from 'src/events/payment-processed.event';
import { PaymentRefundedEvent } from 'src/events/payment-refunded.event';
import { StockReservationFailedEvent } from 'src/events/stock-reservation-failed.event';
import { StockReservedEvent } from 'src/events/stock-reserved.event';
import { ReserveStockHandler } from 'src/handlers/reserve-stock.handler';
import { OrderRepository } from 'src/order.repository';
import { OrderSaga } from 'src/order.saga';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('Order Saga & ReserveStockHandler', () => {
  let module: TestingModule;
  let repo: OrderRepository;
  let handler: ReserveStockHandler;
  let saga: OrderSaga;

  const orderId = 'order-1';

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [CqrsModule],
      providers: [OrderSaga, ReserveStockHandler, OrderRepository],
    }).compile();

    repo = module.get(OrderRepository);
    handler = module.get(ReserveStockHandler);
    saga = module.get(OrderSaga);
  });

  it('should reserve stock successfully and emit StockReservedEvent', async () => {
    const order = new OrderAggregate(orderId);
    vi.spyOn(order, 'reserveStock');
    vi.spyOn(order, 'apply');
    await repo.save(order);

    await handler.execute(new ReserveStockCommand(orderId));

    expect(order.reserveStock).toHaveBeenCalledWith(true);
    expect(order.apply).toHaveBeenCalledWith(expect.any(StockReservedEvent));
    const eventArg = (order.apply as any).mock.calls[0][0];
    expect(eventArg).toBeInstanceOf(StockReservedEvent);
    expect(eventArg.orderId).toBe(orderId);
  });

  it('should handle stock reservation failure and trigger compensating actions', async () => {
    const order = new OrderAggregate(orderId);
    const applySpy = vi.spyOn(order, 'apply');
    order.reserveStock = function (success: boolean) {
      if (!success) {
        this.apply(new StockReservationFailedEvent(this.id));
      } else {
        this.apply(new StockReservedEvent(this.id));
      }
    };
    await repo.save(order);

    vi.spyOn(repo, 'findById').mockResolvedValue(order);

    order.reserveStock(false);

    expect(applySpy).toHaveBeenCalledWith(
      expect.any(StockReservationFailedEvent),
    );
    const eventArg = applySpy.mock.calls[0][0];
    expect(eventArg).toBeInstanceOf(StockReservationFailedEvent);
    expect((eventArg as StockReservationFailedEvent).orderId).toBe(orderId);

    const events$ = of(
      new StockReservationFailedEvent(orderId),
      new PaymentRefundedEvent(orderId),
    );
    const commands: any[] = [];
    saga.orderWorkflow(events$).subscribe((cmd) => commands.push(cmd));

    expect(commands[0]).toBeInstanceOf(RefundPaymentCommand);
    expect(commands[0].orderId).toBe(orderId);
    expect(commands[1]).toBeInstanceOf(CancelOrderCommand);
    expect(commands[1].orderId).toBe(orderId);
    expect(commands[1].reason).toBe('Falha na reserva de estoque');
  });

  it('should execute full saga workflow: success path', async () => {
    const events$ = of(
      new OrderCreatedEvent(orderId),
      new PaymentProcessedEvent(orderId),
    );
    const commands: any[] = [];
    saga.orderWorkflow(events$).subscribe((cmd) => commands.push(cmd));

    expect(commands[0]).toBeInstanceOf(ProcessPaymentCommand);
    expect(commands[0].orderId).toBe(orderId);
    expect(commands[1]).toBeInstanceOf(ReserveStockCommand);
    expect(commands[1].orderId).toBe(orderId);
  });

  it('should execute full saga workflow: failure path', async () => {
    const events$ = of(
      new OrderCreatedEvent(orderId),
      new PaymentProcessedEvent(orderId),
      new StockReservationFailedEvent(orderId),
      new PaymentRefundedEvent(orderId),
    );
    const commands: any[] = [];
    saga.orderWorkflow(events$).subscribe((cmd) => commands.push(cmd));

    expect(commands[0]).toBeInstanceOf(ProcessPaymentCommand);
    expect(commands[1]).toBeInstanceOf(ReserveStockCommand);
    expect(commands[2]).toBeInstanceOf(RefundPaymentCommand);
    expect(commands[3]).toBeInstanceOf(CancelOrderCommand);
    expect(commands[3].reason).toBe('Falha na reserva de estoque');
  });

  it('should recover from persistence failure by replaying events', async () => {
    const repo = new OrderRepository();
    const orderId = 'order-failure';

    repo.simulateNextSaveFailure();
    const order = new OrderAggregate(orderId);
    order.createOrder();

    await expect(repo.save(order)).rejects.toThrow(
      'Simulated persistence failure',
    );

    expect(await repo.findById(orderId)).toBeUndefined();
    const events = repo.getEvents(orderId);
    expect(events.length).toBeGreaterThan(0);
    expect(events[0]).toBeInstanceOf(OrderCreatedEvent);

    const recovered = repo.replay(orderId);
    expect(recovered.id).toBe(orderId);
    const state = recovered.getState();
    expect(state.status).toBe('created');
    expect(state.version).toBe(1);
    recovered.processPayment();
    const eventsUncommitted = recovered.getUncommittedEvents();
    const event = eventsUncommitted[eventsUncommitted.length - 1];
    expect(event).toBeDefined();
    expect(event.constructor.name).toBe('PaymentProcessedEvent');
    expect((event as any).orderId).toBe(orderId);
  });
});
