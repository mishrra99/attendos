import Navbar from './Navbar'
import Footer from './Footer'

export default function Layout({ children }) {
  return (
    <div className="relative min-h-screen">
      {/* Animated Background Blobs */}
      <div className="gradient-mesh">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-grow pt-16 lg:pt-18">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  )
}
