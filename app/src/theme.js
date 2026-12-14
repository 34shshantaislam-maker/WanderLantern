
export const C = {
  green: '#0e9f6e', greenDark: '#07332b', greenDeep: '#064e3b',
  blue: '#0b7a8c', sky: '#38b6d3', amber: '#ffb020',
  bg: '#f2f7f4', card: '#ffffff', ink: '#12312a', muted: '#5b7269',
  line: '#dce8e1', danger: '#c0392b', warnBg: '#fff6e0', warnInk: '#7a5200',
};
export const fmtBDT = (n) => '৳' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const discounted = (p) => Math.round(p.price * (1 - (p.discount || 0) / 100));
