import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RefundPaymentCommand } from 'src/commands/refund-payment.command';
import { OrderRepository } from 'src/order.repository';

@CommandHandler(RefundPaymentCommand)
export class RefundPaymentHandler
  implements ICommandHandler<RefundPaymentCommand>
{
  constructor(private readonly repo: OrderRepository) {}

  async execute(command: RefundPaymentCommand) {
    const order = await this.repo.findById(command.orderId);
    if (!order) throw new Error('Pedido não encontrado');
    order.refundPayment();
    await this.repo.save(order);
  }
}
