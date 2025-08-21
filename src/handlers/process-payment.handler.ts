import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ProcessPaymentCommand } from 'src/commands/process-payment.command';
import { OrderRepository } from 'src/order.repository';

@CommandHandler(ProcessPaymentCommand)
export class ProcessPaymentHandler
  implements ICommandHandler<ProcessPaymentCommand>
{
  constructor(private readonly repo: OrderRepository) {}

  async execute(command: ProcessPaymentCommand) {
    const order = await this.repo.findById(command.orderId);
    if (!order) throw new Error('Pedido não encontrado');
    order.processPayment();
    await this.repo.save(order);
  }
}
