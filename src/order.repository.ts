import { Injectable } from '@nestjs/common';
import { OrderAggregate } from 'src/aggregates/order.aggregate';

@Injectable()
export class OrderRepository {
  private readonly store = new Map<string, OrderAggregate>();

  async save(order: OrderAggregate) {
    this.store.set(order.id, order);
    order.commit();
  }

  async findById(id: string): Promise<OrderAggregate | undefined> {
    return this.store.get(id);
  }
}
