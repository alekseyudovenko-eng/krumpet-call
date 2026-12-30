const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
export const uid = () => hex(crypto.getRandomValues(new Uint8Array(8)));
