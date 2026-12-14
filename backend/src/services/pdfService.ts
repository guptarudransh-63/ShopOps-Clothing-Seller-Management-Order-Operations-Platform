import PDFDocument from 'pdfkit';
import { IOrder } from '../models/Order';
import { IBusiness } from '../models/Business';
import { formatCurrency } from '../utils/money';

export class PdfService {
  /**
   * Generate PDF Packing Slip for an order
   */
  static generatePackingSlip(order: IOrder, business: IBusiness): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Header
      doc.fontSize(22).font('Helvetica-Bold').text(business.name, { align: 'left' });
      doc.fontSize(10).font('Helvetica').fillColor('#555555').text('Apparel Fulfillment & Packing Slip');
      doc.moveDown();

      // Divider
      doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown();

      // Order & Customer Details (Two columns)
      const startY = doc.y;
      doc.fillColor('#111827');
      doc.fontSize(12).font('Helvetica-Bold').text(`Order #: ${order.orderNumber}`, 40, startY);
      doc.fontSize(10).font('Helvetica').text(`Date: ${new Date(order.orderDate).toLocaleDateString()}`);
      doc.text(`Channel: ${order.channel.toUpperCase()}`);
      doc.text(`Fulfillment Status: ${order.fulfillmentStatus.toUpperCase()}`);
      doc.text(`Payment Status: ${order.paymentStatus.toUpperCase()}`);

      doc.fontSize(12).font('Helvetica-Bold').text('Ship To:', 320, startY);
      doc.fontSize(10).font('Helvetica').text(order.shippingAddress.fullName, 320);
      doc.text(order.shippingAddress.phone, 320);
      doc.text(order.shippingAddress.street1, 320);
      if (order.shippingAddress.street2) doc.text(order.shippingAddress.street2, 320);
      doc.text(
        `${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.postalCode}`,
        320
      );

      doc.moveDown(2);

      // Packing Items Table
      const tableTop = doc.y + 20;
      doc.rect(40, tableTop, 515, 24).fill('#f3f4f6');
      doc.fillColor('#1f2937').fontSize(10).font('Helvetica-Bold');
      doc.text('#', 45, tableTop + 7);
      doc.text('SKU', 70, tableTop + 7);
      doc.text('Product Name', 170, tableTop + 7);
      doc.text('Size / Color', 360, tableTop + 7);
      doc.text('Qty', 460, tableTop + 7);
      doc.text('Packed [x]', 495, tableTop + 7);

      let currentY = tableTop + 24;
      doc.font('Helvetica').fontSize(9).fillColor('#374151');

      order.items.forEach((item, index) => {
        doc.rect(40, currentY, 515, 24).strokeColor('#f3f4f6').stroke();
        doc.text(String(index + 1), 45, currentY + 7);
        doc.text(item.sku, 70, currentY + 7);
        doc.text(item.productName.slice(0, 32), 170, currentY + 7);
        doc.text(`${item.size} / ${item.color}`, 360, currentY + 7);
        doc.text(String(item.quantity), 465, currentY + 7);
        doc.rect(505, currentY + 5, 14, 14).strokeColor('#9ca3af').stroke(); // checkbox

        currentY += 24;
      });

      doc.y = currentY + 30;

      // Notes
      if (order.customerNotes) {
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#111827').text('Customer Notes:');
        doc.font('Helvetica').fontSize(9).fillColor('#4b5563').text(order.customerNotes);
        doc.moveDown();
      }

      // Footer
      doc
        .fontSize(8)
        .fillColor('#9ca3af')
        .text('Thank you for shopping with us! Please verify contents upon receipt.', 40, 780, {
          align: 'center',
          width: 515,
        });

      doc.end();
    });
  }
}
