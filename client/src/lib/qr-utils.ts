import QRCode from 'qrcode';

export async function generateQRCodeDataUrl(value: string): Promise<string> {
  try {
    const dataUrl = await QRCode.toDataURL(value, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
    return dataUrl;
  } catch (error) {
    console.error('Failed to generate QR code:', error);
    throw error;
  }
}

export function generateInventoryNumber(prefix: string, number: number): string {
  const paddedNumber = String(number).padStart(6, '0');
  return `${prefix}-${paddedNumber}`;
}

export function printQRCodes(items: Array<{ inventoryNumber: string; qrCodeDataUrl: string; content: string }>) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to print QR codes');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Print QR Codes</title>
      <style>
        @media print {
          body { margin: 0; padding: 0; }
          .page-break { page-break-after: always; }
        }
        body {
          font-family: system-ui, -apple-system, sans-serif;
          padding: 20px;
        }
        .qr-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .qr-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 16px;
          border: 1px solid #e5e5e5;
          border-radius: 8px;
        }
        .qr-image {
          width: 120px;
          height: 120px;
        }
        .qr-number {
          font-size: 14px;
          font-weight: 600;
          margin-top: 8px;
        }
        .qr-content {
          font-size: 12px;
          color: #666;
          margin-top: 4px;
          text-align: center;
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      </style>
    </head>
    <body>
      <div class="qr-grid">
        ${items.map(item => `
          <div class="qr-item">
            <img class="qr-image" src="${item.qrCodeDataUrl}" alt="QR Code" />
            <div class="qr-number">${item.inventoryNumber}</div>
            <div class="qr-content">${item.content}</div>
          </div>
        `).join('')}
      </div>
      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
