namespace CRMCommerce.MODEL.DTOs.CommerceConfig;

public class CommerceConfigDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    // Catalog settings removed as requested
    // Inventory
    public bool InvManagement { get; set; }
    public bool InvLowStockAlerts { get; set; }
    public bool InvNegativeStock { get; set; }
    public bool InvMultiWarehouse { get; set; }
    public bool InvStockReservation { get; set; }
    public bool InvBatchTracking { get; set; }
    public bool InvSerialTracking { get; set; }

    // Orders
    public bool OrdPartialDispatch { get; set; }
    public bool OrdMultipleDispatches { get; set; }
    public bool OrdMultipleTracking { get; set; }
    public bool OrdReturnManagement { get; set; }
    public bool OrdEnableOrders { get; set; }
    public bool OrdOrderApproval { get; set; }
    public bool OrdOrderCancellation { get; set; }
    public bool OrdOrderEdit { get; set; }
    public bool OrdAutoOrderNumber { get; set; }
    public bool OrdCustomerOrders { get; set; }
    public bool OrdDealerOrders { get; set; }
    public bool OrdSalesExecOrders { get; set; }

    // Dealer
    public bool DlrDealerManagement { get; set; }
    public bool DlrDealerLogin { get; set; }
    public bool DlrDealerPricing { get; set; }
    public bool DlrBulkOrders { get; set; }
    public bool DlrCreditLimit { get; set; }
    public bool DlrOutstandingTracking { get; set; }
    public bool DlrRegistrationApproval { get; set; }
    public bool DlrTerritories { get; set; }
    public bool DlrMultipleAddresses { get; set; }
    public bool DlrOrderHistory { get; set; }

    // Field Sales
    public bool FsVisitManagement { get; set; }
    public bool FsGpsCheckin { get; set; }
    public bool FsOrderOnBehalf { get; set; }
    public bool FsBeatPlan { get; set; }
    public bool FsCustomerVisits { get; set; }
    public bool FsDealerVisits { get; set; }
    public bool FsLeadVisits { get; set; }
    public bool FsPhotoCapture { get; set; }
    public bool FsVisitNotes { get; set; }

    // Customer
    public bool CustCustomerLogin { get; set; }
    public bool CustGuestCheckout { get; set; }
    public bool CustWishlist { get; set; }
    public bool CustLoyaltyPoints { get; set; }
    public bool CustCustomerManagement { get; set; }
    public bool CustCustomerRegistration { get; set; }
    public bool CustMultipleAddresses { get; set; }
    public bool CustBillingAddress { get; set; }
    public bool CustShippingAddress { get; set; }
    public bool CustOrderHistory { get; set; }

    // Payments
    public bool PayPaymentGateway { get; set; }
    public bool PayCod { get; set; }
    public bool PayPartialPayment { get; set; }
    public bool PayGatewayMandatory { get; set; }
    public bool PayDealerCredit { get; set; }
    public bool PayOfflineBank { get; set; }
    public bool PayManualEntry { get; set; }

    // Website
    public bool WebBlogs { get; set; }
    public bool WebTestimonials { get; set; }
    public bool WebSeo { get; set; }
    public bool WebHomepageBanners { get; set; }
    public bool WebAboutUs { get; set; }
    public bool WebContactUs { get; set; }
    public bool WebFaq { get; set; }
    public bool WebProductEnquiry { get; set; }
    public bool WebAnalytics { get; set; }

    // CRM Integration
    public bool CrmWebEnquiryToLead { get; set; }
    public bool CrmProductEnquiryToLead { get; set; }
    public bool CrmDealerEnquiryToLead { get; set; }
    public bool CrmAutoLeadAssignment { get; set; }
    public bool CrmAutoFollowup { get; set; }

    // Product Management
    public bool ProdImages { get; set; }
    public bool ProdDocuments { get; set; }
    public bool ProdVideos { get; set; }
    public bool ProdVariants { get; set; }
    public bool ProdSeo { get; set; }
    public bool ProdReviews { get; set; }

    public int WebsiteOrderingMode { get; set; } // 1=Enquiry, 2=Order, 3=Both

    // NEW FIELDS (Phase 7.1)
    public string WebName { get; set; } = string.Empty;
    public string WebUrl { get; set; } = string.Empty;
    public string WebSupportEmail { get; set; } = string.Empty;
    public string WebSupportMobile { get; set; } = string.Empty;
    public string WebFooterText { get; set; } = string.Empty;
    public string WebCopyrightText { get; set; } = string.Empty;
    public bool WebStatus { get; set; }

    public string CrmDefaultLeadSource { get; set; } = string.Empty;
    public int? CrmDefaultLeadOwner { get; set; }

    public bool DlrDealerRegistration { get; set; }

    public bool CatShowPrice { get; set; }
    public bool CatShowStock { get; set; }
    public bool CatShowDealerPrice { get; set; }
    public bool CatShowDocuments { get; set; }
    public bool CatShowVideos { get; set; }
    public bool CatShowRelated { get; set; }

    public string SeoMetaTitle { get; set; } = string.Empty;
    public string SeoMetaDescription { get; set; } = string.Empty;
    public string SeoMetaKeywords { get; set; } = string.Empty;
    public string SeoGoogleAnalytics { get; set; } = string.Empty;
    public string SeoGoogleTagManager { get; set; } = string.Empty;
    public string SeoFacebookPixel { get; set; } = string.Empty;
    public string SeoCanonicalUrl { get; set; } = string.Empty;

    public string WaNumber { get; set; } = string.Empty;
    public bool WaOrderNotif { get; set; }
    public bool WaEnquiryNotif { get; set; }
    public bool WaOtpNotif { get; set; }

    public DateTime UpdatedAt { get; set; }
}

public class SaveCommerceConfigDto
{
    public bool InvManagement { get; set; }
    public bool InvLowStockAlerts { get; set; }
    public bool InvNegativeStock { get; set; }
    public bool InvMultiWarehouse { get; set; }
    public bool InvStockReservation { get; set; }
    public bool InvBatchTracking { get; set; }
    public bool InvSerialTracking { get; set; }

    public bool OrdPartialDispatch { get; set; }
    public bool OrdMultipleDispatches { get; set; }
    public bool OrdMultipleTracking { get; set; }
    public bool OrdReturnManagement { get; set; }
    public bool OrdEnableOrders { get; set; }
    public bool OrdOrderApproval { get; set; }
    public bool OrdOrderCancellation { get; set; }
    public bool OrdOrderEdit { get; set; }
    public bool OrdAutoOrderNumber { get; set; }
    public bool OrdCustomerOrders { get; set; }
    public bool OrdDealerOrders { get; set; }
    public bool OrdSalesExecOrders { get; set; }

    public bool DlrDealerManagement { get; set; }
    public bool DlrDealerLogin { get; set; }
    public bool DlrDealerPricing { get; set; }
    public bool DlrBulkOrders { get; set; }
    public bool DlrCreditLimit { get; set; }
    public bool DlrOutstandingTracking { get; set; }
    public bool DlrRegistrationApproval { get; set; }
    public bool DlrTerritories { get; set; }
    public bool DlrMultipleAddresses { get; set; }
    public bool DlrOrderHistory { get; set; }

    public bool FsVisitManagement { get; set; }
    public bool FsGpsCheckin { get; set; }
    public bool FsOrderOnBehalf { get; set; }
    public bool FsBeatPlan { get; set; }
    public bool FsCustomerVisits { get; set; }
    public bool FsDealerVisits { get; set; }
    public bool FsLeadVisits { get; set; }
    public bool FsPhotoCapture { get; set; }
    public bool FsVisitNotes { get; set; }

    public bool CustCustomerLogin { get; set; }
    public bool CustGuestCheckout { get; set; }
    public bool CustWishlist { get; set; }
    public bool CustLoyaltyPoints { get; set; }
    public bool CustCustomerManagement { get; set; }
    public bool CustCustomerRegistration { get; set; }
    public bool CustMultipleAddresses { get; set; }
    public bool CustBillingAddress { get; set; }
    public bool CustShippingAddress { get; set; }
    public bool CustOrderHistory { get; set; }

    public bool PayPaymentGateway { get; set; }
    public bool PayCod { get; set; }
    public bool PayPartialPayment { get; set; }
    public bool PayGatewayMandatory { get; set; }
    public bool PayDealerCredit { get; set; }
    public bool PayOfflineBank { get; set; }
    public bool PayManualEntry { get; set; }

    public bool WebBlogs { get; set; }
    public bool WebTestimonials { get; set; }
    public bool WebSeo { get; set; }
    public bool WebHomepageBanners { get; set; }
    public bool WebAboutUs { get; set; }
    public bool WebContactUs { get; set; }
    public bool WebFaq { get; set; }
    public bool WebProductEnquiry { get; set; }
    public bool WebAnalytics { get; set; }

    public bool CrmWebEnquiryToLead { get; set; }
    public bool CrmProductEnquiryToLead { get; set; }
    public bool CrmDealerEnquiryToLead { get; set; }
    public bool CrmAutoLeadAssignment { get; set; }
    public bool CrmAutoFollowup { get; set; }

    public bool ProdImages { get; set; }
    public bool ProdDocuments { get; set; }
    public bool ProdVideos { get; set; }
    public bool ProdVariants { get; set; }
    public bool ProdSeo { get; set; }
    public bool ProdReviews { get; set; }

    public int WebsiteOrderingMode { get; set; }

    // NEW FIELDS (Phase 7.1)
    public string WebName { get; set; } = string.Empty;
    public string WebUrl { get; set; } = string.Empty;
    public string WebSupportEmail { get; set; } = string.Empty;
    public string WebSupportMobile { get; set; } = string.Empty;
    public string WebFooterText { get; set; } = string.Empty;
    public string WebCopyrightText { get; set; } = string.Empty;
    public bool WebStatus { get; set; }

    public string CrmDefaultLeadSource { get; set; } = string.Empty;
    public int? CrmDefaultLeadOwner { get; set; }

    public bool DlrDealerRegistration { get; set; }

    public bool CatShowPrice { get; set; }
    public bool CatShowStock { get; set; }
    public bool CatShowDealerPrice { get; set; }
    public bool CatShowDocuments { get; set; }
    public bool CatShowVideos { get; set; }
    public bool CatShowRelated { get; set; }

    public string SeoMetaTitle { get; set; } = string.Empty;
    public string SeoMetaDescription { get; set; } = string.Empty;
    public string SeoMetaKeywords { get; set; } = string.Empty;
    public string SeoGoogleAnalytics { get; set; } = string.Empty;
    public string SeoGoogleTagManager { get; set; } = string.Empty;
    public string SeoFacebookPixel { get; set; } = string.Empty;
    public string SeoCanonicalUrl { get; set; } = string.Empty;

    public string WaNumber { get; set; } = string.Empty;
    public bool WaOrderNotif { get; set; }
    public bool WaEnquiryNotif { get; set; }
    public bool WaOtpNotif { get; set; }
}
