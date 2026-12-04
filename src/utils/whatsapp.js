export const OFFICIAL_PHONE = "0705 311 635";
export const OFFICIAL_PHONE_INTL = "+256 705 311 635";
export const OFFICIAL_PHONE_RAW = "+256705311635";
export const WHATSAPP_NUMBER = "256705311635";

/**
 * Creates a WhatsApp link for general inquiries
 */
export function getWhatsAppInquiryUrl(customMessage) {
  const message = customMessage || "Hello Lutwama Metal Works, I would like to inquire about your metal fabrication services.";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Creates a WhatsApp link for a specific product inquiry/order
 */
export function getProductWhatsAppUrl(product) {
  const priceText = product.isQuoteBased 
    ? `Starting from ${product.priceFormatted} (Quote-based)` 
    : product.priceFormatted;

  const message = `Hello Lutwama Metal Works,\n\nI am interested in ordering / inquiring about this product:\n- Product: ${product.name}\n- Price: ${priceText}\n- Category: ${product.category}\n- Steel Spec: ${product.materialGauge || 'Standard Heavy Gauge Mild Steel'}\n\nPlease share availability, customization options, and lead time. Thank you!`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Creates a WhatsApp link for Custom Fabrication Quote
 */
export function getQuoteWhatsAppUrl(quoteData) {
  const message = `Hello Lutwama Metal Works,\n\nI would like to request a Custom Metal Fabrication Quote:\n\n` +
    `* Project Type: ${quoteData.projectType}\n` +
    `* Metal Specification: ${quoteData.metalType}\n` +
    `* Estimated Dimensions: ${quoteData.dimensions || 'To be measured on site'}\n` +
    `* Finish / Coating: ${quoteData.finish || 'Red Oxide Primer + Topcoat'}\n` +
    `* Installation Location: ${quoteData.location || 'Kampala / Wakiso'}\n` +
    `* Additional Notes: ${quoteData.notes || 'None'}\n\n` +
    `* Client Name: ${quoteData.name || 'Interested Client'}\n` +
    `* Contact Phone: ${quoteData.phone || 'Via WhatsApp'}\n\n` +
    `Please advise on estimate, workshop lead time, and site inspection schedule.`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Creates a WhatsApp link for Checkout Order Summary
 */
export function getOrderWhatsAppUrl(cartItems, customerData, subtotal, deliveryOption, paymentMethod, orderId) {
  const itemsList = cartItems.map((item, idx) => {
    return `${idx + 1}. ${item.name} (x${item.quantity}) - UGX ${(item.price * item.quantity).toLocaleString()}`;
  }).join('\n');

  const deliveryText = deliveryOption === 'delivery' 
    ? 'Delivery & Site Installation (Kampala / Wakiso)' 
    : 'Workshop Pickup (Kibuye–Entebbe Rd, Kampala)';

  const message = `*ORDER - LUTWAMA METAL WORKS*\n${orderId ? `Reference: ${orderId}\n` : ''}\n` +
    `*Customer Details:*\n` +
    `- Name: ${customerData.name}\n` +
    `- Phone: ${customerData.phone}\n` +
    `- Location / Address: ${customerData.address || 'Kibuye / Kampala'}\n\n` +
    `*Fulfillment Method:* ${deliveryText}\n` +
    `*Payment Method:* ${paymentMethod}\n\n` +
    `*Ordered Items:*\n${itemsList}\n\n` +
    `*Total Estimated Amount:* UGX ${subtotal.toLocaleString()}\n` +
    `*Client Notes:* ${customerData.notes || 'N/A'}\n\n` +
    `Please confirm fabrication readiness, payment processing, and delivery timeframe.`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
