export const SITE = {
  name: 'WanderLantern',
  tagline: 'Book tours easily at best price',
  phone: '01617105850',
  phoneHref: 'tel:+8801617105850',
  email: '34sh.shantaislam@gmail.com',
  address: 'Dhaka, Bangladesh',
  facebook: 'https://facebook.com/wanderlantern',
  instagram: 'https://instagram.com/wanderlantern',
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:4000',
};
export const fmtBDT = (n) => '৳' + Math.round(n).toLocaleString('en-IN');
