import React from 'react';
import { useSelector } from 'react-redux';
import Hero from './Hero';
import WhyChooseUs from './WhyChooseUs';
import FeaturedProducts from './FeaturedProducts';
import FAQ from './FAQ';
import Testimonials from './Testimonials';
import BannerSlider from './BannerSlider';
import FeaturedCategories from './FeaturedCategories';
import { Box, Typography, Container } from '@mui/material';

const CMSSectionRenderer = ({ sections }) => {
  const { banners, featuredProducts, featuredCategories, productCollections } = useSelector(s => s.company);
  if (!sections || sections.length === 0) return null;

  return (
    <>
      {sections.map((section, index) => {
        const { sectionType } = section;
        
        switch (sectionType) {
          case 'Hero':
            return <Hero key={index} data={section} />;
          case 'BannerSlider':
            return <BannerSlider key={index} data={section} banners={banners} />;
          case 'WhyChooseUs':
            return <WhyChooseUs key={index} data={section} />;
          case 'FeaturedProducts':
            if (productCollections && productCollections.length > 0) {
              const hpCollections = productCollections.filter(c => c.showOnHomepage);
              if (hpCollections.length > 0) {
                return (
                  <React.Fragment key={index}>
                    {hpCollections.map(collection => (
                      <FeaturedProducts 
                        key={`collection-${collection.id}`} 
                        data={{ title: collection.title, subtitle: '' }} 
                        products={collection.products} 
                      />
                    ))}
                  </React.Fragment>
                );
              }
            }
            return <FeaturedProducts key={index} data={section} products={featuredProducts} />;
          case 'FeaturedCategories':
            return <FeaturedCategories key={index} data={section} categories={featuredCategories} />;
          case 'FAQ':
            return <FAQ key={index} data={section} />;
          case 'Testimonials':
            return <Testimonials key={index} data={section} />;
          default:
            return (
              <Box key={index} sx={{ py: 4, borderBottom: '1px dashed #ccc' }}>
                <Container>
                  <Typography variant="caption" color="textSecondary">
                    Section: {sectionType} (Component implementation pending)
                  </Typography>
                </Container>
              </Box>
            );
        }
      })}
    </>
  );
};

export default CMSSectionRenderer;
