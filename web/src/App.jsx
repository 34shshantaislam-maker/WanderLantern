import React from 'react';
import { Header, Footer } from './components.jsx';
import { LangProvider } from './i18n.jsx';
export default function App(){
  return <LangProvider><Header/><main className="wrap" style={{padding:'70px 0'}}><h1>WanderLantern</h1><p>Book tours easily at best price.</p></main><Footer/></LangProvider>;
}
