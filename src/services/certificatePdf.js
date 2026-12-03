import { saveBlob } from './demoFiles';

export function downloadCertificate(certificate, instructor) {
  const canvas = document.createElement('canvas');
  const width = 1584;
  const height = 1120;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fcfaff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#5732bc';
  ctx.lineWidth = 4;
  ctx.strokeRect(43, 43, width - 86, height - 86);
  ctx.strokeStyle = '#c9b8f5';
  ctx.strokeRect(62, 62, width - 124, height - 124);
  ctx.textAlign = 'center';
  const line = (value, y, font, fill) => {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.fillText(value, width / 2, y, width - 180);
  };
  line('EduNex', 190, 'bold 44px Arial', '#5732bc');
  line('CERTIFICATE OF COMPLETION', 325, 'bold 52px Arial', '#231a3c');
  line('Awarded to', 421, '32px Arial', '#5e5573');
  line(certificate.holder, 545, 'bold 77px Arial', '#231a3c');
  line('for successfully completing', 634, '32px Arial', '#5e5573');
  line(certificate.course, 727, 'bold 54px Arial', '#5732bc');
  line('Instructor · ' + (certificate.instructor || instructor || 'EduNex Faculty'), 818, '31px Arial', '#231a3c');
  line('Issued ' + new Date(certificate.issuedAt).toLocaleDateString(), 883, '29px Arial', '#5e5573');
  line('Verification ID · ' + certificate.code, 980, '27px Arial', '#5e5573');
  return new Promise((resolve, reject) => canvas.toBlob(async image => {
    if (!image) return reject(new Error('The certificate PDF could not be created.'));
    try {
      const bytes = new Uint8Array(await image.arrayBuffer());
      saveBlob(renderPdf(bytes, width, height), 'EduNex-certificate-' + certificate.code.slice(0, 8) + '.pdf');
      resolve();
    } catch (error) { reject(error); }
  }, 'image/jpeg', 0.94));
}
function renderPdf(image, imageWidth, imageHeight) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let length = 0;
  const add = value => {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    length += bytes.byteLength;
    chunks.push(bytes);
  };
  add('%PDF-1.4\n');
  function object(number, text, stream) {
    offsets[number] = length;
    add(number + ' 0 obj\n' + text);
    if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); }
    add('\nendobj\n');
  }
  const draw = 'q\n792 0 0 560 0 0 cm\n/Im0 Do\nQ';
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 560] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  object(4, '<< /Type /XObject /Subtype /Image /Width ' + imageWidth + ' /Height ' + imageHeight + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + image.byteLength + ' >>', image);
  object(5, '<< /Length ' + draw.length + ' >>', draw);
  const start = length;
  add('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const pointer of offsets.slice(1)) add(String(pointer).padStart(10, '0') + ' 00000 n \n');
  add('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return new Blob(chunks, { type: 'application/pdf' });
}
