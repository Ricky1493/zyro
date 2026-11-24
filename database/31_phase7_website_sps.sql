-- sp_GetCommerceConfig
DROP PROCEDURE IF EXISTS `sp_GetCommerceConfig`;
CREATE PROCEDURE `sp_GetCommerceConfig`(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM commerce_config WHERE company_id = p_company_id LIMIT 1;
END;

-- sp_SaveCommerceConfig
DROP PROCEDURE IF EXISTS `sp_SaveCommerceConfig`;
CREATE PROCEDURE `sp_SaveCommerceConfig`(
    IN p_company_id INT UNSIGNED,
    
    -- Inventory
    IN p_inv_management TINYINT(1), IN p_inv_low_stock_alerts TINYINT(1),
    IN p_inv_negative_stock TINYINT(1), IN p_inv_multi_warehouse TINYINT(1),
    IN p_inv_stock_reservation TINYINT(1), IN p_inv_batch_tracking TINYINT(1),
    IN p_inv_serial_tracking TINYINT(1),
    
    -- Orders
    IN p_ord_partial_dispatch TINYINT(1), IN p_ord_multiple_dispatches TINYINT(1),
    IN p_ord_multiple_tracking TINYINT(1), IN p_ord_return_management TINYINT(1),
    IN p_ord_enable_orders TINYINT(1), IN p_ord_order_approval TINYINT(1),
    IN p_ord_order_cancellation TINYINT(1), IN p_ord_order_edit TINYINT(1),
    IN p_ord_auto_order_number TINYINT(1), IN p_ord_customer_orders TINYINT(1),
    IN p_ord_dealer_orders TINYINT(1), IN p_ord_sales_exec_orders TINYINT(1),
    
    -- Dealer
    IN p_dlr_dealer_management TINYINT(1), IN p_dlr_dealer_login TINYINT(1),
    IN p_dlr_dealer_pricing TINYINT(1), IN p_dlr_bulk_orders TINYINT(1),
    IN p_dlr_credit_limit TINYINT(1), IN p_dlr_outstanding_tracking TINYINT(1),
    IN p_dlr_registration_approval TINYINT(1), IN p_dlr_territories TINYINT(1),
    IN p_dlr_multiple_addresses TINYINT(1), IN p_dlr_order_history TINYINT(1),
    IN p_dlr_dealer_registration TINYINT(1),
    
    -- Field Sales
    IN p_fs_visit_management TINYINT(1), IN p_fs_gps_checkin TINYINT(1),
    IN p_fs_order_on_behalf TINYINT(1), IN p_fs_beat_plan TINYINT(1),
    IN p_fs_customer_visits TINYINT(1), IN p_fs_dealer_visits TINYINT(1),
    IN p_fs_lead_visits TINYINT(1), IN p_fs_photo_capture TINYINT(1),
    IN p_fs_visit_notes TINYINT(1),
    
    -- Customer
    IN p_cust_customer_login TINYINT(1), IN p_cust_guest_checkout TINYINT(1),
    IN p_cust_wishlist TINYINT(1), IN p_cust_loyalty_points TINYINT(1),
    IN p_cust_customer_management TINYINT(1), IN p_cust_customer_registration TINYINT(1),
    IN p_cust_multiple_addresses TINYINT(1), IN p_cust_billing_address TINYINT(1),
    IN p_cust_shipping_address TINYINT(1), IN p_cust_order_history TINYINT(1),
    
    -- Payments
    IN p_pay_payment_gateway TINYINT(1), IN p_pay_cod TINYINT(1),
    IN p_pay_partial_payment TINYINT(1), IN p_pay_gateway_mandatory TINYINT(1),
    IN p_pay_dealer_credit TINYINT(1), IN p_pay_offline_bank TINYINT(1),
    IN p_pay_manual_entry TINYINT(1),
    
    -- Website
    IN p_web_blogs TINYINT(1), IN p_web_testimonials TINYINT(1),
    IN p_web_seo TINYINT(1), IN p_web_homepage_banners TINYINT(1),
    IN p_web_about_us TINYINT(1), IN p_web_contact_us TINYINT(1),
    IN p_web_faq TINYINT(1), IN p_web_product_enquiry TINYINT(1),
    IN p_web_analytics TINYINT(1),
    
    -- Phase 7.1 Website settings
    IN p_web_name VARCHAR(255),
    IN p_web_url VARCHAR(255),
    IN p_web_support_email VARCHAR(255),
    IN p_web_support_mobile VARCHAR(50),
    IN p_web_footer_text TEXT,
    IN p_web_status TINYINT(1),
    
    -- CRM Integration
    IN p_crm_web_enquiry_to_lead TINYINT(1), IN p_crm_product_enquiry_to_lead TINYINT(1),
    IN p_crm_dealer_enquiry_to_lead TINYINT(1), IN p_crm_auto_lead_assignment TINYINT(1),
    IN p_crm_auto_followup TINYINT(1),
    IN p_crm_default_lead_source VARCHAR(100),
    IN p_crm_default_lead_owner INT UNSIGNED,
    
    -- Product Management
    IN p_prod_images TINYINT(1), IN p_prod_documents TINYINT(1),
    IN p_prod_videos TINYINT(1), IN p_prod_variants TINYINT(1),
    IN p_prod_seo TINYINT(1), IN p_prod_reviews TINYINT(1),
    
    -- Catalog Settings
    IN p_cat_show_price TINYINT(1), IN p_cat_show_stock TINYINT(1),
    IN p_cat_show_dealer_price TINYINT(1), IN p_cat_show_documents TINYINT(1),
    IN p_cat_show_videos TINYINT(1), IN p_cat_show_related TINYINT(1),
    
    -- SEO Settings
    IN p_seo_meta_title TEXT,
    IN p_seo_meta_description TEXT,
    IN p_seo_meta_keywords TEXT,
    IN p_seo_google_analytics TEXT,
    IN p_seo_google_tag_manager TEXT,
    IN p_seo_facebook_pixel TEXT,
    IN p_seo_canonical_url VARCHAR(500),

    -- WhatsApp Settings
    IN p_wa_number VARCHAR(50),
    IN p_wa_order_notif TINYINT(1),
    IN p_wa_enquiry_notif TINYINT(1),
    IN p_wa_otp_notif TINYINT(1),

    -- Others
    IN p_website_ordering_mode INT
)
BEGIN
    INSERT INTO commerce_config (
        company_id,
        inv_management, inv_low_stock_alerts, inv_negative_stock, inv_multi_warehouse, inv_stock_reservation, inv_batch_tracking, inv_serial_tracking,
        ord_partial_dispatch, ord_multiple_dispatches, ord_multiple_tracking, ord_return_management, ord_enable_orders, ord_order_approval, ord_order_cancellation, ord_order_edit, ord_auto_order_number, ord_customer_orders, ord_dealer_orders, ord_sales_exec_orders,
        dlr_dealer_management, dlr_dealer_login, dlr_dealer_pricing, dlr_bulk_orders, dlr_credit_limit, dlr_outstanding_tracking, dlr_registration_approval, dlr_territories, dlr_multiple_addresses, dlr_order_history, dlr_dealer_registration,
        fs_visit_management, fs_gps_checkin, fs_order_on_behalf, fs_beat_plan, fs_customer_visits, fs_dealer_visits, fs_lead_visits, fs_photo_capture, fs_visit_notes,
        cust_customer_login, cust_guest_checkout, cust_wishlist, cust_loyalty_points, cust_customer_management, cust_customer_registration, cust_multiple_addresses, cust_billing_address, cust_shipping_address, cust_order_history,
        pay_payment_gateway, pay_cod, pay_partial_payment, pay_gateway_mandatory, pay_dealer_credit, pay_offline_bank, pay_manual_entry,
        web_blogs, web_testimonials, web_seo, web_homepage_banners, web_about_us, web_contact_us, web_faq, web_product_enquiry, web_analytics,
        web_name, web_url, web_support_email, web_support_mobile, web_footer_text, web_status,
        crm_web_enquiry_to_lead, crm_product_enquiry_to_lead, crm_dealer_enquiry_to_lead, crm_auto_lead_assignment, crm_auto_followup, crm_default_lead_source, crm_default_lead_owner,
        prod_images, prod_documents, prod_videos, prod_variants, prod_seo, prod_reviews,
        cat_show_price, cat_show_stock, cat_show_dealer_price, cat_show_documents, cat_show_videos, cat_show_related,
        seo_meta_title, seo_meta_description, seo_meta_keywords, seo_google_analytics, seo_google_tag_manager, seo_facebook_pixel, seo_canonical_url,
        wa_number, wa_order_notif, wa_enquiry_notif, wa_otp_notif,
        website_ordering_mode
    ) VALUES (
        p_company_id,
        p_inv_management, p_inv_low_stock_alerts, p_inv_negative_stock, p_inv_multi_warehouse, p_inv_stock_reservation, p_inv_batch_tracking, p_inv_serial_tracking,
        p_ord_partial_dispatch, p_ord_multiple_dispatches, p_ord_multiple_tracking, p_ord_return_management, p_ord_enable_orders, p_ord_order_approval, p_ord_order_cancellation, p_ord_order_edit, p_ord_auto_order_number, p_ord_customer_orders, p_ord_dealer_orders, p_ord_sales_exec_orders,
        p_dlr_dealer_management, p_dlr_dealer_login, p_dlr_dealer_pricing, p_dlr_bulk_orders, p_dlr_credit_limit, p_dlr_outstanding_tracking, p_dlr_registration_approval, p_dlr_territories, p_dlr_multiple_addresses, p_dlr_order_history, p_dlr_dealer_registration,
        p_fs_visit_management, p_fs_gps_checkin, p_fs_order_on_behalf, p_fs_beat_plan, p_fs_customer_visits, p_fs_dealer_visits, p_fs_lead_visits, p_fs_photo_capture, p_fs_visit_notes,
        p_cust_customer_login, p_cust_guest_checkout, p_cust_wishlist, p_cust_loyalty_points, p_cust_customer_management, p_cust_customer_registration, p_cust_multiple_addresses, p_cust_billing_address, p_cust_shipping_address, p_cust_order_history,
        p_pay_payment_gateway, p_pay_cod, p_pay_partial_payment, p_pay_gateway_mandatory, p_pay_dealer_credit, p_pay_offline_bank, p_pay_manual_entry,
        p_web_blogs, p_web_testimonials, p_web_seo, p_web_homepage_banners, p_web_about_us, p_web_contact_us, p_web_faq, p_web_product_enquiry, p_web_analytics,
        p_web_name, p_web_url, p_web_support_email, p_web_support_mobile, p_web_footer_text, p_web_status,
        p_crm_web_enquiry_to_lead, p_crm_product_enquiry_to_lead, p_crm_dealer_enquiry_to_lead, p_crm_auto_lead_assignment, p_crm_auto_followup, p_crm_default_lead_source, p_crm_default_lead_owner,
        p_prod_images, p_prod_documents, p_prod_videos, p_prod_variants, p_prod_seo, p_prod_reviews,
        p_cat_show_price, p_cat_show_stock, p_cat_show_dealer_price, p_cat_show_documents, p_cat_show_videos, p_cat_show_related,
        p_seo_meta_title, p_seo_meta_description, p_seo_meta_keywords, p_seo_google_analytics, p_seo_google_tag_manager, p_seo_facebook_pixel, p_seo_canonical_url,
        p_wa_number, p_wa_order_notif, p_wa_enquiry_notif, p_wa_otp_notif,
        p_website_ordering_mode
    )
    ON DUPLICATE KEY UPDATE
        inv_management = p_inv_management, inv_low_stock_alerts = p_inv_low_stock_alerts, inv_negative_stock = p_inv_negative_stock, inv_multi_warehouse = p_inv_multi_warehouse, inv_stock_reservation = p_inv_stock_reservation, inv_batch_tracking = p_inv_batch_tracking, inv_serial_tracking = p_inv_serial_tracking,
        ord_partial_dispatch = p_ord_partial_dispatch, ord_multiple_dispatches = p_ord_multiple_dispatches, ord_multiple_tracking = p_ord_multiple_tracking, ord_return_management = p_ord_return_management, ord_enable_orders = p_ord_enable_orders, ord_order_approval = p_ord_order_approval, ord_order_cancellation = p_ord_order_cancellation, ord_order_edit = p_ord_order_edit, ord_auto_order_number = p_ord_auto_order_number, ord_customer_orders = p_ord_customer_orders, ord_dealer_orders = p_ord_dealer_orders, ord_sales_exec_orders = p_ord_sales_exec_orders,
        dlr_dealer_management = p_dlr_dealer_management, dlr_dealer_login = p_dlr_dealer_login, dlr_dealer_pricing = p_dlr_dealer_pricing, dlr_bulk_orders = p_dlr_bulk_orders, dlr_credit_limit = p_dlr_credit_limit, dlr_outstanding_tracking = p_dlr_outstanding_tracking, dlr_registration_approval = p_dlr_registration_approval, dlr_territories = p_dlr_territories, dlr_multiple_addresses = p_dlr_multiple_addresses, dlr_order_history = p_dlr_order_history, dlr_dealer_registration = p_dlr_dealer_registration,
        fs_visit_management = p_fs_visit_management, fs_gps_checkin = p_fs_gps_checkin, fs_order_on_behalf = p_fs_order_on_behalf, fs_beat_plan = p_fs_beat_plan, fs_customer_visits = p_fs_customer_visits, fs_dealer_visits = p_fs_dealer_visits, fs_lead_visits = p_fs_lead_visits, fs_photo_capture = p_fs_photo_capture, fs_visit_notes = p_fs_visit_notes,
        cust_customer_login = p_cust_customer_login, cust_guest_checkout = p_cust_guest_checkout, cust_wishlist = p_cust_wishlist, cust_loyalty_points = p_cust_loyalty_points, cust_customer_management = p_cust_customer_management, cust_customer_registration = p_cust_customer_registration, cust_multiple_addresses = p_cust_multiple_addresses, cust_billing_address = p_cust_billing_address, cust_shipping_address = p_cust_shipping_address, cust_order_history = p_cust_order_history,
        pay_payment_gateway = p_pay_payment_gateway, pay_cod = p_pay_cod, pay_partial_payment = p_pay_partial_payment, pay_gateway_mandatory = p_pay_gateway_mandatory, pay_dealer_credit = p_pay_dealer_credit, pay_offline_bank = p_pay_offline_bank, pay_manual_entry = p_pay_manual_entry,
        web_blogs = p_web_blogs, web_testimonials = p_web_testimonials, web_seo = p_web_seo, web_homepage_banners = p_web_homepage_banners, web_about_us = p_web_about_us, web_contact_us = p_web_contact_us, web_faq = p_web_faq, web_product_enquiry = p_web_product_enquiry, web_analytics = p_web_analytics,
        web_name = p_web_name, web_url = p_web_url, web_support_email = p_web_support_email, web_support_mobile = p_web_support_mobile, web_footer_text = p_web_footer_text, web_status = p_web_status,
        crm_web_enquiry_to_lead = p_crm_web_enquiry_to_lead, crm_product_enquiry_to_lead = p_crm_product_enquiry_to_lead, crm_dealer_enquiry_to_lead = p_crm_dealer_enquiry_to_lead, crm_auto_lead_assignment = p_crm_auto_lead_assignment, crm_auto_followup = p_crm_auto_followup, crm_default_lead_source = p_crm_default_lead_source, crm_default_lead_owner = p_crm_default_lead_owner,
        prod_images = p_prod_images, prod_documents = p_prod_documents, prod_videos = p_prod_videos, prod_variants = p_prod_variants, prod_seo = p_prod_seo, prod_reviews = p_prod_reviews,
        cat_show_price = p_cat_show_price, cat_show_stock = p_cat_show_stock, cat_show_dealer_price = p_cat_show_dealer_price, cat_show_documents = p_cat_show_documents, cat_show_videos = p_cat_show_videos, cat_show_related = p_cat_show_related,
        seo_meta_title = p_seo_meta_title, seo_meta_description = p_seo_meta_description, seo_meta_keywords = p_seo_meta_keywords, seo_google_analytics = p_seo_google_analytics, seo_google_tag_manager = p_seo_google_tag_manager, seo_facebook_pixel = p_seo_facebook_pixel, seo_canonical_url = p_seo_canonical_url,
        wa_number = p_wa_number, wa_order_notif = p_wa_order_notif, wa_enquiry_notif = p_wa_enquiry_notif, wa_otp_notif = p_wa_otp_notif,
        website_ordering_mode = p_website_ordering_mode;
END;


-- sp_GetCompanyBranding
DROP PROCEDURE IF EXISTS `sp_GetCompanyBranding`;
CREATE PROCEDURE `sp_GetCompanyBranding`(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM company_branding WHERE company_id = p_company_id LIMIT 1;
END;

-- sp_SaveCompanyBranding
DROP PROCEDURE IF EXISTS `sp_SaveCompanyBranding`;
CREATE PROCEDURE `sp_SaveCompanyBranding`(
    IN p_company_id      INT UNSIGNED,
    IN p_logo_url        VARCHAR(500),
    IN p_favicon_url     VARCHAR(500),
    IN p_theme_color     VARCHAR(10),
    IN p_primary_color   VARCHAR(20),
    IN p_secondary_color VARCHAR(20),
    IN p_header_style    VARCHAR(50),
    IN p_footer_style    VARCHAR(50),
    IN p_website_name    VARCHAR(200),
    IN p_contact_email   VARCHAR(200),
    IN p_contact_phone   VARCHAR(30),
    IN p_contact_address TEXT
)
BEGIN
    INSERT INTO company_branding (
        company_id, logo_url, favicon_url, theme_color, primary_color, secondary_color, 
        header_style, footer_style, website_name, contact_email, contact_phone, contact_address
    ) VALUES (
        p_company_id, p_logo_url, p_favicon_url, p_theme_color, p_primary_color, p_secondary_color, 
        p_header_style, p_footer_style, p_website_name, p_contact_email, p_contact_phone, p_contact_address
    )
    ON DUPLICATE KEY UPDATE
        logo_url        = COALESCE(NULLIF(p_logo_url,''), logo_url),
        favicon_url     = COALESCE(NULLIF(p_favicon_url,''), favicon_url),
        theme_color     = p_theme_color,
        primary_color   = p_primary_color,
        secondary_color = p_secondary_color,
        header_style    = p_header_style,
        footer_style    = p_footer_style,
        website_name    = p_website_name,
        contact_email   = p_contact_email,
        contact_phone   = p_contact_phone,
        contact_address = p_contact_address;
END;
