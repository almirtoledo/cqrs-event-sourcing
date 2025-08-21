import { Injectable } from '@nestjs/common';
import { OrderAggregate } from 'src/aggregates/order.aggregate';

@Injectable()
export class OrderRepository {
  private readonly store = new Map<string, OrderAggregate>();
  private readonly eventStore = new Map<string, any[]>();
  private failNextSave = false;

  simulateNextSaveFailure() {
    this.failNextSave = true;
  }

  async save(order: OrderAggregate) {
    const events = order.getUncommittedEvents();
    if (!this.eventStore.has(order.id)) {
      this.eventStore.set(order.id, []);
    }
    this.eventStore.get(order.id)!.push(...events);

    if (this.failNextSave) {
      this.failNextSave = false;
      throw new Error('Simulated persistence failure');
    }

    this.store.set(order.id, order);
    order.commit();
  }

  async findById(id: string): Promise<OrderAggregate | undefined> {
    return this.store.get(id);
  }

  getEvents(orderId: string): any[] {
    return this.eventStore.get(orderId) || [];
  }

  replay(orderId: string): OrderAggregate {
    const events = this.getEvents(orderId);
    const order = new OrderAggregate(orderId);
    order.loadFromHistory(events);
    return order;
  }
}
