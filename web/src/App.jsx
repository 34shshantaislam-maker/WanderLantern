import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Header, Footer, Icon } from './components.jsx';
import { SITE } from './config.js';
import Home from './pages/Home.jsx';
import Tours, { Destinations } from './pages/Tours.jsx';
import { SpotPage, TourPage, BookingPage } from './pages/Details.jsx';
import { Login, Signup, Profile } from './pages/Auth.jsx';
import { MyBookings, GuestLookup } from './pages/MyBookings.jsx';
import { Wishlist } from './pages/Wishlist.jsx';
import { Protected } from './auth.jsx';
import { About, Contact, Corporate, Offers, Faq, Terms, Privacy, Refund, BlogIndex, BlogPost, Tips } from './pages/Static.jsx';
import Admin from './pages/Admin.jsx';
import { ChatWidget } from './pages/Chat.jsx';
function ScrollTop(){const {pathname}=useLocation();useEffect(()=>{window.scrollTo(0,0);},[pathname]);return null;}
const NotFound=()=><main className="wrap" style={{padding:'90px 0',textAlign:'center'}}><h1>404</h1><p>Page not found.</p><Link className="btn" to="/">Home</Link></main>;
export default function App(){
  return <><ScrollTop/><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/tours" element={<Tours/>}/><Route path="/destinations" element={<Destinations/>}/><Route path="/spot/:id" element={<SpotPage/>}/><Route path="/tour/:id" element={<TourPage/>}/><Route path="/book/:id" element={<BookingPage/>}/><Route path="/login" element={<Login/>}/><Route path="/signup" element={<Signup/>}/><Route path="/profile" element={<Protected><Profile/></Protected>}/><Route path="/my-bookings" element={<Protected><MyBookings/></Protected>}/><Route path="/booking-lookup" element={<GuestLookup/>}/><Route path="/wishlist" element={<Wishlist/>}/><Route path="/about" element={<About/>}/><Route path="/contact" element={<Contact/>}/><Route path="/corporate" element={<Corporate/>}/><Route path="/offers" element={<Offers/>}/><Route path="/faq" element={<Faq/>}/><Route path="/terms" element={<Terms/>}/><Route path="/privacy" element={<Privacy/>}/><Route path="/refund" element={<Refund/>}/><Route path="/blog" element={<BlogIndex/>}/><Route path="/blog/:id" element={<BlogPost/>}/><Route path="/tips" element={<Tips/>}/><Route path="/admin" element={<Admin/>}/><Route path="*" element={<NotFound/>}/></Routes><Footer/>
  <a className="btn float-call" href={SITE.phoneHref}><Icon n="phone" s={17}/>{SITE.phone}</a><ChatWidget/></>;
}
