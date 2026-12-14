import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Header, Footer, Icon } from './components.jsx';
import { SITE } from './config.js';
import Home from './pages/Home.jsx';
import Tours, { Destinations } from './pages/Tours.jsx';
import { SpotPage, TourPage, BookingPage } from './pages/Details.jsx';
function ScrollTop(){const {pathname}=useLocation();useEffect(()=>window.scrollTo(0,0),[pathname]);return null;}
const NotFound=()=><main className="wrap" style={{padding:'90px 0',textAlign:'center'}}><h1>404</h1><p>Page not found.</p><Link className="btn" to="/">Home</Link></main>;
export default function App(){
  return <><ScrollTop/><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/tours" element={<Tours/>}/><Route path="/destinations" element={<Destinations/>}/><Route path="/spot/:id" element={<SpotPage/>}/><Route path="/tour/:id" element={<TourPage/>}/><Route path="/book/:id" element={<BookingPage/>}/><Route path="*" element={<NotFound/>}/></Routes><Footer/>
  <a className="btn float-call" href={SITE.phoneHref}><Icon n="phone" s={17}/>{SITE.phone}</a></>;
}
