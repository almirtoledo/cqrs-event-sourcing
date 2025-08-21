import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ReserveStockCommand } from 'src/commands/reserve-stock.command';
import { OrderRepository } from 'src/order.repository';

@CommandHandler(ReserveStockCommand)
export class ReserveStockHandler
  implements ICommandHandler<ReserveStockCommand>
{
  constructor(private readonly repo: OrderRepository) {}

  async execute(command: ReserveStockCommand) {
    const order = await this.repo.findById(command.orderId);
    if (!order) throw new Error('Order not found');

    order.reserveStock(true);

    await this.repo.save(order);
  }
}
