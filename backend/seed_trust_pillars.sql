INSERT INTO cms_homepage_sections (company_id, section_type, is_enabled, sort_order, title, subtitle, content, updated_at) 
VALUES (1, 'TrustPillars', 1, 5, 'Trust & Features', 'Why Buy From Us', 
'[{"id":1,"title":"Free Express Delivery","description":"On all orders above ₹999 across 27,000+ pincodes","icon":"shipping","sortOrder":1,"isActive":true},{"id":2,"title":"100% Genuine OEM Parts","description":"Direct from Gabriel India manufacturing plant","icon":"verified","sortOrder":2,"isActive":true},{"id":3,"title":"Razorpay 256-bit Secure","description":"UPI, Credit/Debit cards, NetBanking and COD","icon":"security","sortOrder":3,"isActive":true},{"id":4,"title":"B2B Wholesale Inquiries","description":"Direct sales rep support and volume tier discounts","icon":"business","sortOrder":4,"isActive":true}]', 
NOW()) 
ON DUPLICATE KEY UPDATE content = VALUES(content), is_enabled = 1;
