import React, { useState, useEffect } from 'react';
import { Container, Typography, Box, Accordion, AccordionSummary, AccordionDetails, CircularProgress } from '@mui/material';
import { useSelector } from 'react-redux';
import { ChevronDown, HelpCircle } from 'lucide-react';
import api from '../../services/api';

const FAQ = ({ data }) => {
  const { config } = useSelector((state) => state.company);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const handleChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  useEffect(() => {
    if (config?.companyId) fetchFaqs();
  }, [config]);

  const fetchFaqs = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get(`/public/cms/faqs?companyId=${config.companyId}`);
      if (res.success) setFaqs(res.data);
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
        background: 'linear-gradient(180deg, #ffffff 0%, #f8faff 50%, #ffffff 100%)',
      }}
    >
      <Container maxWidth="md">
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: { xs: 6, md: 9 } }}>
          <Typography
            variant="overline"
            sx={{ color: '#6366f1', fontWeight: 700, letterSpacing: 3, fontSize: '0.75rem', display: 'block', mb: 1.5 }}
          >
            SUPPORT
          </Typography>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              mb: 2,
              fontSize: { xs: '1.8rem', md: '2.5rem' },
              color: '#0f172a',
              letterSpacing: '-0.02em',
            }}
          >
            {data.title || 'Frequently Asked Questions'}
          </Typography>
          <Typography variant="h6" color="text.secondary" fontWeight={400} sx={{ maxWidth: 520, mx: 'auto', lineHeight: 1.7 }}>
            {data.subtitle || 'Find answers to common queries about our products and services.'}
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress />
          </Box>
        ) : faqs.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <HelpCircle size={40} color="#d1d5db" />
            <Typography variant="h6" color="text.disabled" sx={{ mt: 2 }}>
              No FAQs available at the moment.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {faqs.map((f, i) => {
              const isOpen = expanded === `panel${i}`;
              return (
                <Accordion
                  key={i}
                  expanded={isOpen}
                  onChange={handleChange(`panel${i}`)}
                  disableGutters
                  elevation={0}
                  sx={{
                    border: '1px solid',
                    borderColor: isOpen ? '#6366f1' : 'rgba(0,0,0,0.07)',
                    borderRadius: '16px !important',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    boxShadow: isOpen ? '0 8px 30px rgba(99,102,241,0.12)' : '0 2px 8px rgba(0,0,0,0.04)',
                    '&:before': { display: 'none' },
                    bgcolor: isOpen ? 'rgba(99,102,241,0.02)' : 'white',
                  }}
                >
                  <AccordionSummary
                    expandIcon={
                      <Box
                        sx={{
                          width: 32, height: 32,
                          borderRadius: '50%',
                          bgcolor: isOpen ? '#6366f1' : 'rgba(0,0,0,0.04)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'all 0.3s',
                          flexShrink: 0,
                        }}
                      >
                        <ChevronDown
                          size={16}
                          color={isOpen ? 'white' : '#64748b'}
                          style={{
                            transition: 'transform 0.3s',
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          }}
                        />
                      </Box>
                    }
                    sx={{
                      py: 2, px: 3,
                      '& .MuiAccordionSummary-content': { my: 1, mr: 2 },
                    }}
                  >
                    <Typography
                      sx={{
                        fontWeight: 600,
                        fontSize: '1rem',
                        color: isOpen ? '#4f46e5' : '#1e293b',
                        lineHeight: 1.5,
                        transition: 'color 0.2s',
                      }}
                    >
                      {f.question}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 3, pb: 3, pt: 0 }}>
                    <Typography
                      color="text.secondary"
                      sx={{ lineHeight: 1.75, fontSize: '0.95rem', borderTop: '1px solid rgba(0,0,0,0.05)', pt: 2 }}
                    >
                      {f.answer}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              );
            })}
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default FAQ;
