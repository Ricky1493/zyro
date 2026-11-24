import React, { useRef, useState, useEffect } from 'react';
import { Box, IconButton } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, A11y } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import StoreProductCard from './StoreProductCard';

export default function ProductCarouselSlider({
  products = [],
  onOpenEnquiry,
  badgeLabel = null
}) {
  const swiperRef = useRef(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);
  const [canSlide, setCanSlide] = useState(false);

  useEffect(() => {
    if (swiperRef.current) {
      setIsBeginning(swiperRef.current.isBeginning);
      setIsEnd(swiperRef.current.isEnd);
      setCanSlide(!swiperRef.current.isLocked);
    }
  }, [products]);

  if (!products || products.length === 0) return null;

  return (
    <Box sx={{ position: 'relative', width: '100%', px: { xs: 0, sm: 1 } }}>
      <Swiper
        modules={[Navigation, A11y]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
          setIsBeginning(swiper.isBeginning);
          setIsEnd(swiper.isEnd);
          setCanSlide(!swiper.isLocked);
        }}
        onSlideChange={(swiper) => {
          setIsBeginning(swiper.isBeginning);
          setIsEnd(swiper.isEnd);
        }}
        onResize={(swiper) => {
          setIsBeginning(swiper.isBeginning);
          setIsEnd(swiper.isEnd);
          setCanSlide(!swiper.isLocked);
        }}
        breakpoints={{
          320: { slidesPerView: 1.25, spaceBetween: 12 },
          550: { slidesPerView: 2, spaceBetween: 14 },
          820: { slidesPerView: 3, spaceBetween: 16 },
          1120: { slidesPerView: 4, spaceBetween: 20 },
          1440: { slidesPerView: 5, spaceBetween: 20 }
        }}
        style={{ padding: '8px 2px 14px 2px', overflow: 'hidden' }}
      >
        {products.map((prod, idx) => (
          <SwiperSlide key={prod.id || idx} style={{ height: 'auto', display: 'flex' }}>
            <Box sx={{ width: '100%', height: '100%' }}>
              <StoreProductCard
                product={prod}
                onOpenEnquiry={onOpenEnquiry}
                badgeLabel={badgeLabel}
              />
            </Box>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Floating Prev Button */}
      {canSlide && !isBeginning && (
        <IconButton
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label="Previous Products"
          sx={{
            position: 'absolute',
            left: { xs: 4, md: -14 },
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 10,
            bgcolor: '#ffffff',
            color: '#0f172a',
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
            border: '1px solid #e2e8f0',
            width: 44,
            height: 44,
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: '#ffffff',
              boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
              transform: 'translateY(-50%) scale(1.08)'
            }
          }}
        >
          <ChevronLeft fontSize="medium" />
        </IconButton>
      )}

      {/* Floating Next Button */}
      {canSlide && !isEnd && (
        <IconButton
          onClick={() => swiperRef.current?.slideNext()}
          aria-label="Next Products"
          sx={{
            position: 'absolute',
            right: { xs: 4, md: -14 },
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 10,
            bgcolor: '#ffffff',
            color: '#0f172a',
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
            border: '1px solid #e2e8f0',
            width: 44,
            height: 44,
            transition: 'all 0.2s ease',
            '&:hover': {
              bgcolor: '#ffffff',
              boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
              transform: 'translateY(-50%) scale(1.08)'
            }
          }}
        >
          <ChevronRight fontSize="medium" />
        </IconButton>
      )}
    </Box>
  );
}
