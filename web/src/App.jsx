import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Header, Footer, Icon } from './components.jsx';
import { SITE } from './config.js';
import Home from './pages/Home.jsx';
import Tours, { Destinations } from './pages/Tours.jsx';
import { SpotPage, TourPage, BookingPage } from './pages/Details.jsx';
import { Protected } from './auth.jsx';
import { useSeo } from './seo.jsx';
import { useLang } from './i18n.jsx';
// Route-level code splitting: landing/catalog pages stay in the main bundle,
// account/admin/static/chat code loads only when visited.
const named = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));
const Login = named(() => import('./pages/Auth.jsx'), 'Login');
const Signup = named(() => import('./pages/Auth.jsx'), 'Signup');
const Profile = named(() => import('./pages/Auth.jsx'), 'Profile');
const MyBookings = named(() => import('./pages/MyBookings.jsx'), 'MyBookings');
const GuestLookup = named(() => import('./pages/MyBookings.jsx'), 'GuestLookup');
const Wishlist = named(() => import('./pages/Wishlist.jsx'), 'Wishlist');
const About = named(() => import('./pages/Static.jsx'), 'About');
const Contact = named(() => import('./pages/Static.jsx'), 'Contact');
const Corporate = named(() => import('./pages/Static.jsx'), 'Corporate');
const Offers = named(() => import('./pages/Static.jsx'), 'Offers');
const Faq = named(() => import('./pages/Static.jsx'), 'Faq');
const Terms = named(() => import('./pages/Static.jsx'), 'Terms');
const Privacy = named(() => import('./pages/Static.jsx'), 'Privacy');
const Refund = named(() => import('./pages/Static.jsx'), 'Refund');
const BlogIndex = named(() => import('./pages/Static.jsx'), 'BlogIndex');
const BlogPost = named(() => import('./pages/Static.jsx'), 'BlogPost');
const Tips = named(() => import('./pages/Static.jsx'), 'Tips');
const Admin = lazy(() => import('./pages/Admin.jsx'));
const ChatWidget = named(() => import('./pages/Chat.jsx'), 'ChatWidget');
function ScrollTop(){const {pathname}=useLocation();useEffect(()=>{window.scrollTo(0,0);},[pathname]);return null;}
// Accessibility helpers: give <main> a skip-link target and associate every
// visible <label> with its field (forms use label+field siblings), including
// fields that appear later (chat panel, admin tabs) via MutationObserver.
let fieldSeq = 0;
function associateLabels(root = document) {
  root.querySelectorAll('.field > label:not([for])').forEach((label) => {
    const field = label.parentElement.querySelector('input, select, textarea');
    if (!field) return;
    if (!field.id) { fieldSeq += 1; field.id = `wl-field-${fieldSeq}`; }
    label.htmlFor = field.id;
  });
  root.querySelectorAll('input:not([aria-label]), select:not([aria-label]), textarea:not([aria-label])').forEach((field) => {
    if (field.id && root.querySelector(`label[for="${field.id}"]`)) return;
    if (field.placeholder) field.setAttribute('aria-label', field.placeholder);
  });
}
function A11yHelpers(){
  const {pathname}=useLocation();
  useEffect(()=>{
    const apply=()=>{const m=document.querySelector('main');if(m){m.id='main-content';m.tabIndex=-1;}associateLabels();};
    apply();
    const obs=new MutationObserver(()=>apply());
    obs.observe(document.body,{childList:true,subtree:true});
    return ()=>obs.disconnect();
  },[pathname]);
  return null;
}
// Account/booking/admin screens: correct titles, kept out of search indexes.
const PRIVATE = [['/login','Log in'],['/signup','Sign up'],['/profile','My profile'],['/my-bookings','My bookings'],['/booking-lookup','Find my booking'],['/wishlist','Wishlist'],['/admin','Admin'],['/book/','Book this tour']];
function PrivateSeoApply({title,path,lang}){useSeo({title:`${title} | WanderLantern`,description:'WanderLantern account and booking pages.',path,lang,noindex:true});return null;}
function PrivateSeo(){const {pathname}=useLocation();const {lang}=useLang();
  const hit=PRIVATE.find(([p])=>pathname===p||(p.endsWith('/')&&pathname.startsWith(p)));
  // Public pages set their own SEO; this only fills private screens.
  return hit ? <PrivateSeoApply title={hit[1]} path={pathname} lang={lang}/> : null;}
const NotFound=()=><main className="wrap" style={{padding:'90px 0',textAlign:'center'}}><h1>404</h1><p>Page not found.</p><Link className="btn" to="/">Home</Link></main>;
const PageFallback=()=><main className="wrap" style={{padding:'90px 0',textAlign:'center'}} role="status" aria-label="Loading page">…</main>;
export default function App(){
  return <><a className="skip-link" href="#main-content">Skip to main content</a><ScrollTop/><A11yHelpers/><PrivateSeo/><Header/><Suspense fallback={<PageFallback/>}><Routes><Route path="/" element={<Home/>}/><Route path="/tours" element={<Tours/>}/><Route path="/destinations" element={<Destinations/>}/><Route path="/spot/:id" element={<SpotPage/>}/><Route path="/tour/:id" element={<TourPage/>}/><Route path="/book/:id" element={<BookingPage/>}/><Route path="/login" element={<Login/>}/><Route path="/signup" element={<Signup/>}/><Route path="/profile" element={<Protected><Profile/></Protected>}/><Route path="/my-bookings" element={<Protected><MyBookings/></Protected>}/><Route path="/booking-lookup" element={<GuestLookup/>}/><Route path="/wishlist" element={<Wishlist/>}/><Route path="/about" element={<About/>}/><Route path="/contact" element={<Contact/>}/><Route path="/corporate" element={<Corporate/>}/><Route path="/offers" element={<Offers/>}/><Route path="/faq" element={<Faq/>}/><Route path="/terms" element={<Terms/>}/><Route path="/privacy" element={<Privacy/>}/><Route path="/refund" element={<Refund/>}/><Route path="/blog" element={<BlogIndex/>}/><Route path="/blog/:id" element={<BlogPost/>}/><Route path="/tips" element={<Tips/>}/><Route path="/admin" element={<Admin/>}/><Route path="*" element={<NotFound/>}/></Routes></Suspense><Footer/>
  <a className="btn float-call" href={SITE.phoneHref}><Icon n="phone" s={17}/>{SITE.phone}</a><Suspense fallback={null}><ChatWidget/></Suspense></>;
}
