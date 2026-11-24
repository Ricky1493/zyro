const spParams = [
  'p_company_id',
  'p_inv_management', 'p_inv_low_stock_alerts', 'p_inv_negative_stock', 'p_inv_multi_warehouse', 'p_inv_stock_reservation', 'p_inv_batch_tracking', 'p_inv_serial_tracking',
  'p_ord_partial_dispatch', 'p_ord_multiple_dispatches', 'p_ord_multiple_tracking', 'p_ord_return_management',
  'p_ord_enable_orders', 'p_ord_order_approval', 'p_ord_order_cancellation', 'p_ord_order_edit', 'p_ord_auto_order_number', 'p_ord_customer_orders', 'p_ord_dealer_orders', 'p_ord_sales_exec_orders',
  'p_dlr_dealer_management', 'p_dlr_dealer_login', 'p_dlr_dealer_pricing', 'p_dlr_bulk_orders',
  'p_dlr_credit_limit', 'p_dlr_outstanding_tracking', 'p_dlr_registration_approval', 'p_dlr_territories', 'p_dlr_multiple_addresses', 'p_dlr_order_history',
  'p_fs_visit_management', 'p_fs_gps_checkin', 'p_fs_order_on_behalf',
  'p_fs_beat_plan', 'p_fs_customer_visits', 'p_fs_dealer_visits', 'p_fs_lead_visits', 'p_fs_photo_capture', 'p_fs_visit_notes',
  'p_cust_customer_login', 'p_cust_guest_checkout', 'p_cust_wishlist', 'p_cust_loyalty_points',
  'p_cust_customer_management', 'p_cust_customer_registration', 'p_cust_multiple_addresses', 'p_cust_billing_address', 'p_cust_shipping_address', 'p_cust_order_history',
  'p_pay_payment_gateway', 'p_pay_cod', 'p_pay_partial_payment',
  'p_pay_gateway_mandatory', 'p_pay_dealer_credit', 'p_pay_offline_bank', 'p_pay_manual_entry',
  'p_web_blogs', 'p_web_testimonials', 'p_web_seo',
  'p_web_homepage_banners', 'p_web_about_us', 'p_web_contact_us', 'p_web_faq', 'p_web_product_enquiry', 'p_web_analytics',
  'p_crm_web_enquiry_to_lead', 'p_crm_product_enquiry_to_lead', 'p_crm_dealer_enquiry_to_lead', 'p_crm_auto_lead_assignment', 'p_crm_auto_followup',
  'p_prod_images', 'p_prod_documents', 'p_prod_videos', 'p_prod_variants', 'p_prod_seo', 'p_prod_reviews',
  'p_website_ordering_mode'
];

const csParams = [
  'p_company_id',
  'p_inv_management', 'p_inv_low_stock_alerts',
  'p_inv_negative_stock', 'p_inv_multi_warehouse', 'p_inv_stock_reservation', 'p_inv_batch_tracking', 'p_inv_serial_tracking',
  'p_ord_partial_dispatch', 'p_ord_multiple_dispatches', 'p_ord_multiple_tracking', 'p_ord_return_management',
  'p_ord_enable_orders', 'p_ord_order_approval', 'p_ord_order_cancellation', 'p_ord_order_edit', 'p_ord_auto_order_number', 'p_ord_customer_orders', 'p_ord_dealer_orders', 'p_ord_sales_exec_orders',
  'p_dlr_dealer_management', 'p_dlr_dealer_login', 'p_dlr_dealer_pricing', 'p_dlr_bulk_orders',
  'p_dlr_credit_limit', 'p_dlr_outstanding_tracking', 'p_dlr_registration_approval', 'p_dlr_territories', 'p_dlr_multiple_addresses', 'p_dlr_order_history',
  'p_fs_visit_management', 'p_fs_gps_checkin', 'p_fs_order_on_behalf',
  'p_fs_beat_plan', 'p_fs_customer_visits', 'p_fs_dealer_visits', 'p_fs_lead_visits', 'p_fs_photo_capture', 'p_fs_visit_notes',
  'p_cust_customer_login', 'p_cust_guest_checkout', 'p_cust_wishlist', 'p_cust_loyalty_points',
  'p_cust_customer_management', 'p_cust_customer_registration', 'p_cust_multiple_addresses', 'p_cust_billing_address', 'p_cust_shipping_address', 'p_cust_order_history',
  'p_pay_payment_gateway', 'p_pay_cod', 'p_pay_partial_payment',
  'p_pay_gateway_mandatory', 'p_pay_dealer_credit', 'p_pay_offline_bank', 'p_pay_manual_entry',
  'p_web_blogs', 'p_web_testimonials', 'p_web_seo',
  'p_web_homepage_banners', 'p_web_about_us', 'p_web_contact_us', 'p_web_faq', 'p_web_product_enquiry', 'p_web_analytics',
  'p_crm_web_enquiry_to_lead', 'p_crm_product_enquiry_to_lead', 'p_crm_dealer_enquiry_to_lead', 'p_crm_auto_lead_assignment', 'p_crm_auto_followup',
  'p_prod_images', 'p_prod_documents', 'p_prod_videos', 'p_prod_variants', 'p_prod_seo', 'p_prod_reviews',
  'p_website_ordering_mode'
];

console.log("SP only:", spParams.filter(x => !csParams.includes(x)));
console.log("CS only:", csParams.filter(x => !spParams.includes(x)));
