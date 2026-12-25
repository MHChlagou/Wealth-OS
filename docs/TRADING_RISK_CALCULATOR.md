# Trading Risk Calculator

The position-sizing calculator is a deterministic estimate and does not connect to a broker.

Inputs:

- account equity in the selected currency;
- risk percentage;
- stop distance in price units;
- account-currency value of one position unit per one price unit.

Calculation:

- risk amount = equity × risk percentage / 100;
- loss per position unit = stop distance × value per unit;
- position size = risk amount / loss per position unit.

The user must supply the correct instrument/contract multiplier, pip/tick value and account currency conversion. The tool does not infer them.

Spread, commissions, slippage, gaps, liquidity and execution differences are excluded. A stop order does not guarantee the calculated loss cap. The result is a planning estimate, not a trade signal or instruction to place an order.
