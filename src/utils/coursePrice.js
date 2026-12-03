// UI amounts are dollars; stored/API amounts remain integer USD cents.
export function usdToCents(value) {
  const text=String(value).trim();
  if(!/^\d+(?:\.\d{1,2})?$/.test(text))throw new Error('Enter a USD amount with up to two decimal places.');
  const [whole,fraction='']=text.split('.');
  const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  if(!Number.isSafeInteger(cents)||cents<0||cents>999999)throw new Error('Price must be between $0 and $9,999.99.');
  return cents;
}
export function centsToUsd(cents) {
  if(!Number.isSafeInteger(cents)||cents<0||cents>999999)throw new Error('Invalid stored course price.');
  return (cents/100).toFixed(2);
}
