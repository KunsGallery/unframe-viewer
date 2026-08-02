import { QRCodeSVG } from 'qrcode.react';

export default function LiveQrCode({ value, label = '참여 QR코드', size = 168 }) {
  return (
    <div className="live-qr" aria-label={label}>
      <QRCodeSVG
        value={value}
        size={size}
        level="M"
        marginSize={2}
        bgColor="#ffffff"
        fgColor="#090909"
        title={label}
      />
    </div>
  );
}
