import GlobalNav from './sections/GlobalNav'
import StickyNav from './sections/StickyNav'
import Hero from './sections/Hero'
import SeasonPreview from './sections/SeasonPreview'
import MagicWords from './sections/MagicWords'
import GalleryDisplay from './sections/GalleryDisplay'
import Houses from './sections/Houses'
import SortingHat from './sections/SortingHat'
import ProductCarousel from './sections/ProductCarousel'
import WebOSLogo from './sections/WebOSLogo'
import { useRevealOnScroll } from './components/useInView'

export default function App() {
  useRevealOnScroll()
  return (
    <>
      <GlobalNav />
      <StickyNav />
      <main>
        <Hero />
        <SeasonPreview />
        <MagicWords />
        <GalleryDisplay />
        <Houses />
        <SortingHat />
        <ProductCarousel />
        <WebOSLogo />
      </main>
    </>
  )
}
