import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'EV8NT — Discover, Connect & Manage Your Events Business',
  description: 'Industry Marketplace and Business Management Platform for the events industry by Storytellers Branding and Advertising Pvt. Ltd.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body style={{ margin: 0, fontFamily: "'DM Sans', system-ui, sans-serif", backgroundColor: '#FFFFFF', color: '#30272D' }}>
        {children}
      </body>
    </html>
  );
}
