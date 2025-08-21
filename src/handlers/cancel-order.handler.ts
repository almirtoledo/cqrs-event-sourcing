import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CancelOrderCommand } from 'src/commands/cancel-order.command';
import { OrderRepository } from 'src/order.repository';

@CommandHandler(CancelOrderCommand)
export class CancelOrderHandler implements ICommandHandler<CancelOrderCommand> {
  constructor(private readonly repo: OrderRepository) {}

  async execute(command: CancelOrderCommand) {
    const order = await this.repo.findById(command.orderId);
    if (!order) throw new Error('Pedido não encontrado');
    order.cancelOrder(command.reason);
    await this.repo.save(order);
  }
}
