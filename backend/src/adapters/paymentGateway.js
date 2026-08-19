class PaymentGatewayAdapter {
  async charge({ amount, cardNumber, name }) {
    const cleaned = String(cardNumber || '').replace(/\s+/g, '');
    if (!cleaned || cleaned.length < 13) {
      return { success: false, message: 'Invalid card number' };
    }
    if (cleaned.startsWith('4000000000000002')) {
      return { success: false, message: 'Card declined by issuer' };
    }
    const authorizationCode = `AUTH-${Date.now().toString(36).toUpperCase()}`;
    return {
      success: true,
      authorizationCode,
      last4: cleaned.slice(-4),
      amount,
      payer: name || null,
    };
  }

  async refund({ amount, authorizationCode }) {
    return {
      success: true,
      refundRef: `REF-${Date.now().toString(36).toUpperCase()}`,
      amount,
      originalAuth: authorizationCode,
    };
  }
}

module.exports = new PaymentGatewayAdapter();
