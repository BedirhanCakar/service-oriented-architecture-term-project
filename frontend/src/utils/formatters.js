export function formatUsd(value) {
  const num = Number(value || 0);
  return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatTry(value) {
  const num = Number(value || 0);
  return '₺' + num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

export function formatXml(xml) {
  if (!xml) return '<!-- XML zarfı henüz yakalanmadı -->';
  try {
    const formatted = xml.replace(/(>)(<)(\/*)/g, '$1\n$2$3');
    let indent = 0;
    return formatted
      .split('\n')
      .map((line) => {
        if (line.match(/^<\/\w/)) indent = Math.max(0, indent - 1);
        const padded = '  '.repeat(indent) + line;
        if (line.match(/^<\w[^>]*[^/]>.*$/) && !line.includes('</')) indent += 1;
        return padded;
      })
      .join('\n');
  } catch {
    return xml;
  }
}

export function shipmentStatusBadgeClass(status) {
  switch (status) {
    case 'Teslim Edildi':
      return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
    case 'Transitte':
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    case 'Gümrükte':
      return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    case 'Hazırlanıyor':
    default:
      return 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]';
  }
}

export function riskBadgeClass(level) {
  if (level === 'YÜKSEK') return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
  if (level === 'ORTA') return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
}

export function clearanceBadgeClass(status) {
  if (status === 'APPROVED') return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  if (status === 'MANUAL_REVIEW') return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
}
