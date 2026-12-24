import React from 'react';
import { DM_Sans } from 'next/font/google';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata = {
  title: 'EV8NT · Provider Administration & Governance Console',
  description: 'Dedicated desktop web console for EV8NT platform governance, validation, commercial configuration, and 136 canonical reports.',
};

export default function ProviderAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={dmSans.className} style={{ margin: 0 }}>
        {children}
      </body>
    </html>
  );
}
