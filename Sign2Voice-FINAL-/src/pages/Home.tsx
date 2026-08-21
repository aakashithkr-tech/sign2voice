import { Hero } from '../components/home/Hero'
import { HowItWorks } from '../components/home/HowItWorks'
import { WhySign2Voice } from '../components/home/WhySign2Voice'
import { SocialImpact } from '../components/home/SocialImpact'
import { SupportedVocabulary } from '../components/home/SupportedVocabulary'
import { FinalCTA } from '../components/home/FinalCTA'

export function Home() {
  return (
    <div>
      <Hero />
      <HowItWorks />
      <WhySign2Voice />
      <SocialImpact />
      <SupportedVocabulary />
      <FinalCTA />
    </div>
  )
}
