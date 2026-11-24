import React from 'react';
import { Box, Typography, Button, Container, Chip } from '@mui/material';
import { getFullAssetUrl } from '../../services/api';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation, EffectFade } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import 'swiper/css/effect-fade';
import { ArrowRight } from 'lucide-react';

const BannerSlider = ({ data, banners }) => {
  if (!banners || banners.length === 0) return null;

  return (
    <Box
      sx={{
        py: { xs: 5, md: 10 },
        background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
      }}
    >
      <Container maxWidth="xl">
        {(data.title || data.subtitle) && (
          <Box sx={{ textAlign: 'center', mb: { xs: 4, md: 7 } }}>
            {data.title && (
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 800,
                  mb: 1.5,
                  fontSize: { xs: '1.8rem', md: '2.5rem' },
                  background: 'linear-gradient(135deg, #1e1b4b 0%, #4f46e5 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {data.title}
              </Typography>
            )}
            {data.subtitle && (
              <Typography variant="h6" color="text.secondary" fontWeight={400}>
                {data.subtitle}
              </Typography>
            )}
          </Box>
        )}

        <Box
          sx={{
            borderRadius: { xs: 3, md: 5 },
            overflow: 'hidden',
            boxShadow: '0 25px 60px rgba(0,0,0,0.12)',
            '& .swiper-button-next, & .swiper-button-prev': {
              color: 'white',
              bgcolor: 'rgba(255,255,255,0.15)',
              backdropFilter: 'blur(8px)',
              borderRadius: '50%',
              width: 48,
              height: 48,
              '&::after': { fontSize: '18px', fontWeight: 800 },
              border: '1px solid rgba(255,255,255,0.2)',
              transition: 'all 0.2s',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
            },
            '& .swiper-pagination-bullet': {
              bgcolor: 'rgba(255,255,255,0.5)',
              opacity: 1,
              width: 8, height: 8,
              transition: 'all 0.3s',
            },
            '& .swiper-pagination-bullet-active': {
              bgcolor: 'white',
              width: 28,
              borderRadius: 4,
            },
          }}
        >
          <Swiper
            modules={[Autoplay, Pagination, Navigation, EffectFade]}
            effect="fade"
            slidesPerView={1}
            navigation
            pagination={{ clickable: true }}
            autoplay={{ delay: 5000, disableOnInteraction: false }}
            style={{ width: '100%' }}
          >
            {banners.map((banner, index) => (
              <SwiperSlide key={index}>
                <Box
                  sx={{
                    height: { xs: 320, sm: 420, md: 560 },
                    position: 'relative',
                    backgroundImage: `url(${getFullAssetUrl(banner.imageUrl)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {/* Gradient overlay */}
                  <Box sx={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(105deg, rgba(15,23,42,0.88) 0%, rgba(30,27,75,0.7) 50%, rgba(30,27,75,0.2) 100%)',
                  }} />

                  <Container sx={{ position: 'relative', zIndex: 1 }}>
                    <Box sx={{ maxWidth: { xs: '100%', md: 580 } }}>
                      {banner.badge && (
                        <Chip
                          label={banner.badge}
                          size="small"
                          sx={{
                            mb: 2,
                            bgcolor: 'rgba(99,102,241,0.2)',
                            color: '#a5b4fc',
                            border: '1px solid rgba(99,102,241,0.35)',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                          }}
                        />
                      )}
                      <Typography
                        variant="h2"
                        sx={{
                          fontWeight: 900,
                          mb: 2,
                          fontSize: { xs: '1.8rem', sm: '2.5rem', md: '3.5rem' },
                          color: 'white',
                          lineHeight: 1.1,
                          letterSpacing: '-0.02em',
                        }}
                      >
                        {banner.title}
                      </Typography>

                      {banner.subtitle && (
                        <Typography
                          variant="h6"
                          sx={{
                            mb: 4,
                            color: 'rgba(255,255,255,0.75)',
                            fontWeight: 400,
                            lineHeight: 1.6,
                            fontSize: { xs: '0.95rem', md: '1.1rem' },
                          }}
                        >
                          {banner.subtitle}
                        </Typography>
                      )}

                      {banner.buttonText && (
                        <Button
                          variant="contained"
                          size="large"
                          href={banner.buttonUrl || '#'}
                          endIcon={<ArrowRight size={18} />}
                          sx={{
                            px: 4, py: 1.5,
                            fontWeight: 700,
                            fontSize: '1rem',
                            borderRadius: 3,
                            textTransform: 'none',
                            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                            boxShadow: '0 8px 25px rgba(99,102,241,0.4)',
                            transition: 'all 0.25s',
                            '&:hover': {
                              transform: 'translateY(-2px)',
                              boxShadow: '0 12px 30px rgba(99,102,241,0.5)',
                            },
                          }}
                        >
                          {banner.buttonText}
                        </Button>
                      )}
                    </Box>
                  </Container>
                </Box>
              </SwiperSlide>
            ))}
          </Swiper>
        </Box>
      </Container>
    </Box>
  );
};

export default BannerSlider;
