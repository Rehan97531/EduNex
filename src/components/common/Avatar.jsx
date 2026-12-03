export function Avatar({ name, src, size = '' }) {
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'EN';
  return <span className={'avatar ' + size} aria-hidden="true">{src ? <img src={src} alt=""/> : initials}</span>;
}
