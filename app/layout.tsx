import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Smart To-Do List',
  description: 'AI-powered task management to boost your productivity',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50">{children}</body>
    </html>
  )
}
