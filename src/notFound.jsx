import React from 'react';
import ReactDOM from 'react-dom/client';
import ConsentBar from './components/ConsentBar.tsx';

// 404.html is a plain page; it only needs the cookie bar so the same answer applies there too.
ReactDOM.createRoot(document.getElementById('consent')).render(
  <React.StrictMode>
    <ConsentBar />
  </React.StrictMode>,
);
