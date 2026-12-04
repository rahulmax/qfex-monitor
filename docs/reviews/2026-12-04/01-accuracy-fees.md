> ## Documentation Index
> Fetch the complete documentation index at: https://docs.qfex.com/llms.txt
> Use this file to discover all available pages before exploring further.

# Fees

> [!NOTE]
>
> **Lifetime lowest fee tier for existing depositors**
>
> Starting at **00:01 UTC on Monday, 24 August 2026**, all users who have
> already deposited will receive our lowest fee tier for life on the following
> products:
>
> `USA500`, `SKHYNIX`, `US100`, `SPCX`, `SNDK`, `GOOGL`, `NVDA`, `MU`, `SKHY`,
> `INTC`, `SAMSUNG`, `NBIS`, `CRCL`, `CBRS`, `META`, `TSLA`, `MRVL`, `AAPL`,
> `AMZN`, `MSFT`, and `MSTR`.
>
> This means **0 bps maker fees** on all listed products, with taker fees of
> **1.5 bps for equities** and **0.6 bps for indices**.

QFEX uses a maker-taker fee model for determining its trading fees. Orders that provide liquidity (maker orders) are charged different fees than orders that take liquidity (taker orders). Fees are calculated based on the current pricing tier you are in when the order is placed, and not on the tier you would be in after a trade is completed.

Transactions made on books quoted in USD, e.g. EUR-USD, are counted as the total USD amount of each filled order.

When you place an order at the market price that gets filled immediately, you are considered a taker and will pay a fee between 0.006% and 0.10%. When you place an order which is not immediately matched by an existing order, that order is placed on the order book. If another customer places an order that matches yours, you are considered the maker and will pay a fee between 0.00% and 0.10%.

When you place an order that gets partially matched immediately, you pay a taker fee for that portion. The remainder of the order is placed on the order book and, when matched, is considered a maker order. You pay a maker fee for this remaining portion of the total order.

Please note that the pricing tiers can take some time to update. For future orders, we recommend checking your fee tier before you trade to ensure you are in the updated pricing tier.

Integrators can earn a share of trading fees with a [builder code](https://docs.qfex.com/qfex/builder-code.md). Traders attach the code on the Trade WebSocket [auth message](https://docs.qfex.com/websocket/channels/trade/authenticate.md); with a valid code, the trader pays the combined QFEX and builder shares of the base trading fee, and the remainder is a discount. Both shares are calculated from the fee before this discount. The builder's configured share is credited as builder rewards.

Builder-code attribution takes priority over referral and affiliate rewards. Fees from an attributed trade side generate no referral or affiliate commission and no trader rebate, including the standard 10% rebate. See [builder-code priority](https://docs.qfex.com/qfex/builder-code.md#priority-over-referral-and-affiliate-rewards).

QFEX assigns one of five fee tiers based on your effective volume across 30 UTC calendar dates. The window includes trades from today and the preceding 29 UTC dates. At 00:00 UTC each day, the oldest date drops out and a new date begins.

Calculate effective volume using the following formula.

$$
\text{Effective Volume} = 2 \times \text{Commodities} + 2 \times \text{Indices} + 5 \times \text{Single stocks}
$$

Where:

* Commodities = volume traded against commodities futures (eg Gold)
* Indices = volume traded against equity index futures (eg US100)
* Single stocks = volume traded against single stock futures (eg PLTR)

| Taker fees (%) / Tier | Effective volume | Commodities | Indices | Single stocks |
| :- | :- | - | - | - |
| Tier 5 | \<2m\$ | 0.05% | 0.05% | 0.10% |
| Tier 4 | \$2m - \$10m | 0.04% | 0.04% | 0.08% |
| Tier 3 | \$10m - \$100m | 0.02% | 0.02% | 0.05% |
| Tier 2 | \$100m - \$400m | 0.01% | 0.01% | 0.02% |
| Tier 1 | \$400m+ | 0.006% | 0.006% | 0.015% |

| Maker fees (%) / Tier | Effective volume | Commodities | Indices | Single stocks |
| :- | :- | - | - | - |
| Tier 5 | \<2m\$ | 0.02% | 0.02% | 0.05% |
| Tier 4 | \$2m - \$10m | 0.015% | 0.015% | 0.04% |
| Tier 3 | \$10m - \$100m | 0.01% | 0.01% | 0.025% |
| Tier 2 | \$100m - \$400m | 0.005% | 0.005% | 0.01% |
| Tier 1 | \$400m+ | 0% | 0% | 0% |


This documentation is built and hosted on [Mintlify](https://mintlify.com), a developer documentation platform.