const env = require('../config/env');

function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function computeEffectivePrice(price, discount = 0) {
  const base = Number(price);
  const pct = Number(discount || 0);
  return roundCurrency(base * (1 - pct / 100));
}

function computeStockStatus(stock) {
  if (stock <= 0) return 'OUT_OF_STOCK';
  if (stock <= env.lowStockThreshold) return 'LOW_STOCK';
  return 'IN_STOCK';
}

function computeShippingFee(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= env.freeShippingThreshold ? 0 : env.standardShippingFee;
}

module.exports = {
  roundCurrency,
  computeEffectivePrice,
  computeStockStatus,
  computeShippingFee,
};
