import Footer from '@/src/components/Footer'
import Navbar from '@/src/components/Navbar'
import React, { ReactNode } from 'react'

export default function layout({children}:{children:ReactNode}) {
  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
        <Navbar home />
        <main>{children}</main>
        <Footer/>
    </div>
  )
}
