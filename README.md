# CQRS com Saga, Eventos e Comandos de Compensação

Exemplo prático de como funciona CQRS usando eventos, sagas e comandos de compensação. Aqui a ideia é mostrar como um fluxo de pedido pode ser orquestrado usando eventos e comandos, e como tratar falhas de forma automática.

## O que está sendo testado?

No arquivo `test/saga.test.ts` é testado:

- Quando tudo dá certo, o pedido é criado, o pagamento é processado, o estoque é reservado e ok.
- Quando a reserva de estoque falha, o sistema dispara comandos de compensação: faz o estorno do pagamento e cancela o pedido automaticamente.
- O teste cobre tanto o caminho feliz quanto o de falha, garantindo que a saga está orquestrando tudo certinho.

## Como funciona o fluxo

- Tudo começa com um evento de pedido criado.
- O saga escuta esse evento e dispara o comando para processar o pagamento.
- Quando o pagamento é processado, dispara o comando para reservar o estoque.
- Se a reserva do estoque der certo, acabou!
- Se der errado, o saga dispara o comando para estornar o pagamento e, depois, cancela o pedido.

## Diagramas

```mermaid
sequenceDiagram
    participant Cliente
    participant Saga
    participant Order
    participant Pagamento
    participant Estoque

    Cliente->>Order: Cria Pedido
    Order-->>Saga: OrderCreatedEvent
    Saga->>Pagamento: ProcessPaymentCommand
    Pagamento-->>Saga: PaymentProcessedEvent
    Saga->>Estoque: ReserveStockCommand
    alt Reserva OK
        Estoque-->>Saga: StockReservedEvent
        Saga-->>Cliente: Pedido finalizado com sucesso
    else Reserva Falha
        Estoque-->>Saga: StockReservationFailedEvent
        Saga->>Pagamento: RefundPaymentCommand
        Pagamento-->>Saga: PaymentRefundedEvent
        Saga->>Order: CancelOrderCommand
        Order-->>Cliente: Pedido cancelado e pagamento estornado
    end
```
