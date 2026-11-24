import React, { useState, useEffect } from 'react';
import { Container, Typography, Box, Card, CardContent, Avatar, CircularProgress, Rating } from '@mui/material';
import { useSelector } from 'react-redux';
import { Quote } from 'lucide-react';
import api, { getFullAssetUrl } from '../../services/api';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';

const Testimonials = ({ data }) => {
  const { config } = useSelector((state) => state.company);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (config?.companyId) fetchTestimonials();
  }, [config]);

  const fetchTestimonials = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get(`/public/cms/testimonials?companyId=${config.companyId}`);
      if (res.success) setItems(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        py: { xs: 8, md: 14 },
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Grid dots */}
      <Box sx={{
        position: 'absolute', inset: 0,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '35px 35px',
      }} />

      {/* Glow orbs */}
      <Box sx={{
        position: 'absolute', top: '20%', left: '-10%',
        width: 400, height: 400, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <Box sx={{
        position: 'absolute', bottom: '10%', right: '-5%',
        width: 350, height: 350, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(167,139,250,0.15) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <Container maxWidth="xl" sx={{ position: 'relative' }}>
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: { xs: 6, md: 9 } }}>
          <Typography
            variant="overline"
            sx={{ color: '#a5b4fc', fontWeight: 700, letterSpacing: 3, fontSize: '0.75rem', display: 'block', mb: 1.5 }}
          >
            TESTIMONIALS
          </Typography>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              mb: 2,
              color: 'white',
              fontSize: { xs: '1.8rem', md: '2.5rem' },
              letterSpacing: '-0.02em',
            }}
          >
            {data.title || 'What Our Clients Say'}
          </Typography>
          <Typography
            variant="h6"
            sx={{ color: 'rgba(255,255,255,0.6)', maxWidth: 560, mx: 'auto', fontWeight: 400, lineHeight: 1.7 }}
          >
            {data.subtitle || 'Real reviews from our valued customers across the globe.'}
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress sx={{ color: 'rgba(255,255,255,0.5)' }} />
          </Box>
        ) : items.length === 0 ? (
          <Typography textAlign="center" sx={{ color: 'rgba(255,255,255,0.4)' }}>
            No testimonials available.
          </Typography>
        ) : (
          <Box sx={{
            '& .swiper-pagination-bullet': {
              bgcolor: 'rgba(255,255,255,0.3)', opacity: 1, width: 8, height: 8, transition: 'all 0.3s',
            },
            '& .swiper-pagination-bullet-active': {
              bgcolor: '#a5b4fc', width: 24, borderRadius: 4,
            },
          }}>
            <Swiper
              modules={[Autoplay, Pagination]}
              spaceBetween={24}
              slidesPerView={1}
              breakpoints={{
                640: { slidesPerView: 1 },
                900: { slidesPerView: 2 },
                1200: { slidesPerView: 3 },
              }}
              pagination={{ clickable: true, dynamicBullets: false }}
              autoplay={{ delay: 4500, disableOnInteraction: false }}
              style={{ paddingBottom: '52px' }}
            >
              {items.map((t, i) => (
                <SwiperSlide key={i} style={{ height: 'auto' }}>
                  <Card
                    sx={{
                      height: '100%',
                      borderRadius: 4,
                      background: 'rgba(255,255,255,0.06)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      boxShadow: 'none',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        background: 'rgba(255,255,255,0.1)',
                        transform: 'translateY(-5px)',
                        borderColor: 'rgba(165,180,252,0.3)',
                      },
                    }}
                  >
                    <CardContent sx={{ p: { xs: 3, md: 4 }, display: 'flex', flexDirection: 'column', height: '100%' }}>
                      {/* Quote icon */}
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 2,
                          background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          mb: 3,
                          boxShadow: '0 4px 15px rgba(99,102,241,0.4)',
                        }}
                      >
                        <Quote size={20} color="white" />
                      </Box>

                      {/* Rating */}
                      <Rating
                        value={t.rating || 5}
                        readOnly
                        size="small"
                        sx={{
                          mb: 2,
                          '& .MuiRating-iconFilled': { color: '#fbbf24' },
                          '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.2)' },
                        }}
                      />

                      {/* Text */}
                      <Typography
                        variant="body1"
                        sx={{
                          color: 'rgba(255,255,255,0.82)',
                          lineHeight: 1.75,
                          fontStyle: 'italic',
                          flexGrow: 1,
                          mb: 4,
                          fontSize: '0.97rem',
                        }}
                      >
                        "{t.testimonialText}"
                      </Typography>

                      {/* Author */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 2,
                          pt: 3,
                          borderTop: '1px solid rgba(255,255,255,0.1)',
                        }}
                      >
                        <Avatar
                          src={getFullAssetUrl(t.photoUrl)}
                          sx={{
                            width: 48,
                            height: 48,
                            border: '2px solid rgba(165,180,252,0.4)',
                            flexShrink: 0,
                          }}
                        >
                          {t.customerName?.[0]}
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'white' }}>
                            {t.customerName}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', mt: 0.3 }}>
                            {t.designation}{t.companyName ? `, ${t.companyName}` : ''}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </SwiperSlide>
              ))}
            </Swiper>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default Testimonials;
