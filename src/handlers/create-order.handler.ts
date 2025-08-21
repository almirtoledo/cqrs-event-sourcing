import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { OrderAggregate } from 'src/aggregates/order.aggregate';
import { CreateOrderCommand } from 'src/commands/create-order.command';
import { OrderRepository } from 'src/order.repository';

@CommandHandler(CreateOrderCommand)
export class CreateOrderHandler implements ICommandHandler<CreateOrderCommand> {
  constructor(private readonly repo: OrderRepository) {}

  async execute(command: CreateOrderCommand) {
    const order = new OrderAggregate(command.orderId);
    order.createOrder();
    await this.repo.save(order);
  }
}
