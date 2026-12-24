import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'EV8NT · Provider Administration & Governance Console',
  description: 'Dedicated desktop web console for EV8NT platform governance, validation, commercial configuration, and 136 canonical reports.',
};

export default function ProviderAdminLayout({ children }: { children: React.ReactNode }) {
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
