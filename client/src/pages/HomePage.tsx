import React from 'react';
import { HomeHeroCarousel } from '../components/HomeHeroCarousel';

export const HomePage: React.FC = () => {
  return (
    <div className="w-full bg-[#FAF8F5] text-[#13382B] selection:bg-[#13382B] selection:text-white">
      <HomeHeroCarousel />
    </div>
  );
};

export default HomePage;
