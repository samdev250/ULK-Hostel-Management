import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSplash } from '../../hooks/useSplash.js';
import { HeroSection } from '../../components/public/HeroSection.jsx';
import { StatsSection } from '../../components/public/StatsSection.jsx';
import { HostelShowcase } from '../../components/public/HostelShowcase.jsx';
import { HowItWorks } from '../../components/public/HowItWorks.jsx';
import { FeaturesSection } from '../../components/public/FeaturesSection.jsx';
import { CampusGallerySection } from '../../components/public/CampusGallerySection.jsx';
import { ApplicationSection } from '../../components/public/ApplicationSection.jsx';
import { FaqSection } from '../../components/public/FaqSection.jsx';
import { FinalCtaSection } from '../../components/public/FinalCtaSection.jsx';

export default function LandingPage() {
  const { loading, error, data } = useSplash();
  const location = useLocation();
  const status = loading ? 'loading' : error ? 'error' : (data?.health?.status ?? data?.status ?? 'error');
  const live = Boolean(data && (data.stats?.hostels > 0 || data.stats?.beds > 0));

  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (typeof target?.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  return (
    <div>
      <HeroSection
        period={data?.period}
        stats={data?.stats}
        status={status}
        error={error}
        reason={data?.reason}
        loading={loading}
      />
      <StatsSection stats={data?.stats} live={live} />
      <HostelShowcase
        hostels={data?.hostels ?? []}
        filters={data?.filters}
        loading={loading}
        live={live}
      />
      <HowItWorks />
      <FeaturesSection />
      <CampusGallerySection />
      <ApplicationSection period={data?.period} upcomingPeriods={data?.upcomingPeriods ?? []} />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
}
