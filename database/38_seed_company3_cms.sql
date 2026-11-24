-- Seed default CMS pages for Company 3

INSERT INTO cms_pages (company_id, title, slug, content, is_active) VALUES 
(3, 'Home', 'home', '<h1>Welcome to our website</h1><p>This is the home page.</p>', 1),
(3, 'About', 'about', '<h1>About Us</h1><p>We are a leading company in our industry.</p>', 1),
(3, 'Contact', 'contact', '<h1>Contact Us</h1><p>Get in touch with us using the form below.</p>', 1),
(3, 'Privacy Policy', 'privacy-policy', '<h1>Privacy Policy</h1><p>We respect your privacy.</p>', 1),
(3, 'Terms & Conditions', 'terms-and-conditions', '<h1>Terms & Conditions</h1><p>Please read these terms carefully.</p>', 1),
(3, 'FAQ', 'faq', '<h1>Frequently Asked Questions</h1><p>Find answers to common questions here.</p>', 1),
(3, 'Career', 'career', '<h1>Career Opportunities</h1><p>Join our team.</p>', 1),
(3, 'Blog', 'blog', '<h1>Our Blog</h1><p>Read our latest news and updates.</p>', 1),
(3, 'Dealer Network', 'dealer-network', '<h1>Our Dealer Network</h1><p>Find a dealer near you.</p>', 1),
(3, 'Warranty', 'warranty', '<h1>Warranty Information</h1><p>Learn about our product warranties.</p>', 1),
(3, 'Shipping Policy', 'shipping-policy', '<h1>Shipping Policy</h1><p>Information about shipping and delivery.</p>', 1),
(3, 'Refund Policy', 'refund-policy', '<h1>Refund Policy</h1><p>Our refund and return policy.</p>', 1)
ON DUPLICATE KEY UPDATE is_active = 1;

-- Seed Navigation Menus if the table exists (Assuming we create website_menu soon, but the user just said "add all the possible page for companyid=3")

-- Stored Procedure for Contact Form Submission -> CRM Lead
-- "For Contact Page, what user added move to CRM Module"
DROP PROCEDURE IF EXISTS sp_CMS_SubmitContactForm;

CREATE PROCEDURE sp_CMS_SubmitContactForm(
    IN p_CompanyId INT,
    IN p_Name VARCHAR(150),
    IN p_Email VARCHAR(200),
    IN p_Mobile VARCHAR(20),
    IN p_Message TEXT,
    OUT p_NewLeadId INT,
    OUT p_MessageText VARCHAR(255)
)
BEGIN
    DECLARE v_LeadCode VARCHAR(50);
    DECLARE v_NextId INT;
    
    -- Generate Lead Code
    SELECT IFNULL(MAX(id), 0) + 1 INTO v_NextId FROM crm_leads WHERE company_id = p_CompanyId;
    SET v_LeadCode = CONCAT('L-', LPAD(v_NextId, 5, '0'));
    
    -- Insert into CRM Leads
    INSERT INTO crm_leads (
        company_id, lead_code, lead_name, mobile, email, requirement, source, status
    ) VALUES (
        p_CompanyId, v_LeadCode, p_Name, p_Mobile, p_Email, p_Message, 'Website Enquiry', 'New'
    );
    
    SET p_NewLeadId = LAST_INSERT_ID();
    
    -- Log timeline
    INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description)
    VALUES (p_CompanyId, p_NewLeadId, 'Created', 'Lead created via Website Contact Form');
    
    SET p_MessageText = 'Contact form submitted and lead created successfully.';
END;
