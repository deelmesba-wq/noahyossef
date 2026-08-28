import './globals.css'
import type { Metadata } from 'next'
import { ReactNode } from 'react'
import { AuthProvider } from '@/context/AuthContext'

export const metadata: Metadata = {
  title: 'نوح - منصة الإدارة الشخصية',
  description: 'نظام إدارة شخصي مرن وقابل للتخصيص',
}

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}

