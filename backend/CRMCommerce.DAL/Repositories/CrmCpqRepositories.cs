using System.Data;
using System.Security.Cryptography;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Deals;
using Dapper;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class CrmCpqRepositories : ICrmCpqRepositories
    {
        private readonly string _connectionString;

        public CrmCpqRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        public async Task<(List<QuotationDto> Items, int TotalCount)> GetQuotationsAsync(int companyId, int? dealId, int? customerId, int? leadId, string? status, string? search, int page, int pageSize)
        {
            using var conn = CreateConnection();
            string whereClause = "WHERE q.company_id = @companyId";
            if (dealId.HasValue && dealId.Value > 0) whereClause += " AND q.deal_id = @dealId";
            if (customerId.HasValue && customerId.Value > 0) whereClause += " AND q.customer_id = @customerId";
            if (leadId.HasValue && leadId.Value > 0)
            {
                whereClause += @" AND (q.lead_id = @leadId 
                    OR q.customer_id IN (SELECT c.id FROM customers c WHERE c.customer_code = CONCAT('ACC-', LPAD(@leadId, 5, '0')) OR c.mobile = (SELECT mobile FROM crm_leads WHERE id = @leadId))
                    OR q.deal_id IN (SELECT d.id FROM crm_deals d JOIN customers c ON d.customer_id = c.id WHERE c.customer_code = CONCAT('ACC-', LPAD(@leadId, 5, '0')) OR c.mobile = (SELECT mobile FROM crm_leads WHERE id = @leadId)))";
            }
            if (!string.IsNullOrWhiteSpace(status)) whereClause += " AND q.status = @status";
            if (!string.IsNullOrWhiteSpace(search)) whereClause += " AND (q.quote_number LIKE @search OR c.customer_name LIKE @search OR d.deal_name LIKE @search)";

            string countSql = $@"
                SELECT COUNT(*)
                FROM crm_quotations q
                JOIN customers c ON q.customer_id = c.id
                JOIN crm_deals d ON q.deal_id = d.id
                {whereClause};
            ";

            int totalCount = await conn.ExecuteScalarAsync<int>(countSql, new
            {
                companyId,
                dealId,
                customerId,
                leadId,
                status,
                search = string.IsNullOrWhiteSpace(search) ? null : $"%{search}%"
            });

            string dataSql = $@"
                SELECT q.id AS Id, q.company_id AS CompanyId, q.deal_id AS DealId, d.deal_name AS DealName, d.deal_code AS DealCode,
                       q.customer_id AS CustomerId, q.lead_id AS LeadId, c.customer_name AS CustomerName,
                       COALESCE(NULLIF(ac.full_name, ''), NULLIF(l.lead_name, ''), NULLIF(c.contact_person, '')) AS ContactPerson,
                       COALESCE(NULLIF(ac.mobile, ''), NULLIF(l.mobile, ''), NULLIF(c.mobile, '')) AS CustomerMobile,
                       COALESCE(NULLIF(ac.email, ''), NULLIF(l.email, ''), NULLIF(c.email, '')) AS CustomerEmail,
                       c.gst_number AS CustomerGstin, q.quote_number AS QuoteNumber, q.revision_number AS RevisionNumber,
                       q.subtotal AS Subtotal, q.discount_amount AS DiscountAmount, q.tax_amount AS TaxAmount, q.grand_total AS GrandTotal,
                       q.status AS Status, q.terms_conditions AS TermsConditions, q.public_token AS PublicToken, q.valid_until AS ValidUntil,
                       q.created_by AS CreatedBy, TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS CreatedByName,
                       q.created_at AS CreatedAt, q.updated_at AS UpdatedAt
                FROM crm_quotations q
                JOIN customers c ON q.customer_id = c.id
                JOIN crm_deals d ON q.deal_id = d.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN crm_leads l ON q.lead_id = l.id
                LEFT JOIN company_users u ON q.created_by = u.id
                {whereClause}
                ORDER BY q.id DESC
                LIMIT @offset, @pageSize;
            ";

            var items = (await conn.QueryAsync<QuotationDto>(dataSql, new
            {
                companyId,
                dealId,
                customerId,
                leadId,
                status,
                search = string.IsNullOrWhiteSpace(search) ? null : $"%{search}%",
                offset = (page - 1) * pageSize,
                pageSize
            })).ToList();

            return (items, totalCount);
        }

        public async Task<QuotationDto?> GetQuotationByIdAsync(int companyId, int quoteId)
        {
            using var conn = CreateConnection();
            const string quoteSql = @"
                SELECT q.id AS Id, q.company_id AS CompanyId, comp.company_name AS CompanyName,
                       comp.logo_url AS CompanyLogo, comp.address AS CompanyAddress, comp.gstin AS CompanyGstin,
                       comp.email AS CompanyEmail, comp.mobile AS CompanyMobile, comp.website_url AS CompanyWebsite,
                       q.deal_id AS DealId, d.deal_name AS DealName, d.deal_code AS DealCode,
                       q.customer_id AS CustomerId, c.customer_name AS CustomerName,
                       COALESCE(NULLIF(ac.full_name, ''), NULLIF(l.lead_name, ''), NULLIF(c.contact_person, '')) AS ContactPerson,
                       COALESCE(NULLIF(ac.mobile, ''), NULLIF(l.mobile, ''), NULLIF(c.mobile, '')) AS CustomerMobile,
                       COALESCE(NULLIF(ac.email, ''), NULLIF(l.email, ''), NULLIF(c.email, '')) AS CustomerEmail,
                       c.gst_number AS CustomerGstin, q.quote_number AS QuoteNumber, q.revision_number AS RevisionNumber,
                       q.subtotal AS Subtotal, q.discount_amount AS DiscountAmount, q.tax_amount AS TaxAmount, q.grand_total AS GrandTotal,
                       q.status AS Status, q.terms_conditions AS TermsConditions, q.public_token AS PublicToken, q.valid_until AS ValidUntil,
                       q.created_by AS CreatedBy, TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS CreatedByName,
                       u.designation AS CreatorDesignation, u.department AS CreatorDepartment,
                       u.email AS CreatorEmail, u.mobile AS CreatorMobile,
                       q.created_at AS CreatedAt, q.updated_at AS UpdatedAt
                FROM crm_quotations q
                JOIN customers c ON q.customer_id = c.id
                JOIN crm_deals d ON q.deal_id = d.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN crm_leads l ON q.lead_id = l.id
                LEFT JOIN companies comp ON q.company_id = comp.id
                LEFT JOIN company_users u ON q.created_by = u.id
                WHERE q.company_id = @companyId AND q.id = @quoteId LIMIT 1;

                SELECT qi.id AS Id, qi.quotation_id AS QuotationId, qi.product_id AS ProductId,
                       COALESCE(NULLIF(qi.item_name, ''), p.product_name, qi.sku, 'Standard Product Item') AS ItemName,
                       COALESCE(NULLIF(qi.item_name, ''), p.product_name, qi.sku, 'Standard Product Item') AS ProductName,
                       p.description AS Description,
                       COALESCE(qi.sku, p.sku) AS Sku, qi.quantity AS Quantity, qi.unit_price AS UnitPrice,
                       qi.discount_percent AS DiscountPercent, qi.tax_percent AS TaxPercent, qi.line_total AS LineTotal
                FROM crm_quotation_items qi
                LEFT JOIN products p ON qi.product_id = p.id OR (qi.product_id IS NULL AND qi.sku = p.sku)
                WHERE qi.quotation_id = @quoteId;
            ";

            using var multi = await conn.QueryMultipleAsync(quoteSql, new { companyId, quoteId });
            var quote = await multi.ReadFirstOrDefaultAsync<QuotationDto>();
            if (quote != null)
            {
                quote.Items = (await multi.ReadAsync<QuotationItemDto>()).ToList();
            }

            return quote;
        }

        public async Task<List<QuotationDto>> GetQuotationRevisionsAsync(int companyId, string quoteNumber)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT q.id AS Id, q.company_id AS CompanyId, q.deal_id AS DealId,
                       q.quote_number AS QuoteNumber, q.revision_number AS RevisionNumber,
                       q.subtotal AS Subtotal, q.discount_amount AS DiscountAmount, q.grand_total AS GrandTotal,
                       q.status AS Status, q.created_at AS CreatedAt
                FROM crm_quotations q
                WHERE q.company_id = @companyId AND q.quote_number = @quoteNumber
                ORDER BY q.revision_number ASC;
            ";
            return (await conn.QueryAsync<QuotationDto>(sql, new { companyId, quoteNumber })).ToList();
        }

        public async Task<PublicQuotationDto?> GetQuotationByPublicTokenAsync(string publicToken)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT q.quote_number AS QuoteNumber, q.revision_number AS RevisionNumber,
                       comp.company_name AS CompanyName, comp.logo_url AS CompanyLogo, comp.address AS CompanyAddress,
                       c.customer_name AS CustomerName,
                       COALESCE(NULLIF(ac.full_name, ''), NULLIF(l.lead_name, ''), NULLIF(c.contact_person, '')) AS ContactPerson,
                       COALESCE(NULLIF(ac.mobile, ''), NULLIF(l.mobile, ''), NULLIF(c.mobile, '')) AS CustomerMobile,
                       COALESCE(NULLIF(ac.email, ''), NULLIF(l.email, ''), NULLIF(c.email, '')) AS CustomerEmail,
                       d.deal_name AS DealName, q.subtotal AS Subtotal, q.discount_amount AS DiscountAmount,
                       q.tax_amount AS TaxAmount, q.grand_total AS GrandTotal, q.status AS Status,
                       q.valid_until AS ValidUntil, q.terms_conditions AS TermsConditions, q.id AS QuoteId
                FROM crm_quotations q
                JOIN companies comp ON q.company_id = comp.id
                JOIN customers c ON q.customer_id = c.id
                JOIN crm_deals d ON q.deal_id = d.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN crm_leads l ON q.lead_id = l.id
                WHERE q.public_token = @publicToken LIMIT 1;
            ";

            var quoteHeader = await conn.QueryFirstOrDefaultAsync<dynamic>(sql, new { publicToken });
            if (quoteHeader == null) return null;

            int qId = (int)quoteHeader.QuoteId;
            var items = (await conn.QueryAsync<QuotationItemDto>(@"
                SELECT qi.id AS Id, qi.quotation_id AS QuotationId, qi.product_id AS ProductId,
                       COALESCE(NULLIF(qi.item_name, ''), p.product_name, qi.sku, 'Standard Product Item') AS ItemName,
                       COALESCE(NULLIF(qi.item_name, ''), p.product_name, qi.sku, 'Standard Product Item') AS ProductName,
                       p.description AS Description,
                       COALESCE(qi.sku, p.sku) AS Sku, qi.quantity AS Quantity, qi.unit_price AS UnitPrice,
                       qi.discount_percent AS DiscountPercent, qi.tax_percent AS TaxPercent, qi.line_total AS LineTotal
                FROM crm_quotation_items qi
                LEFT JOIN products p ON qi.product_id = p.id OR (qi.product_id IS NULL AND qi.sku = p.sku)
                WHERE qi.quotation_id = @qId;
            ", new { qId })).ToList();

            return new PublicQuotationDto
            {
                QuoteNumber = quoteHeader.QuoteNumber,
                RevisionNumber = quoteHeader.RevisionNumber,
                CompanyName = quoteHeader.CompanyName,
                CompanyLogo = quoteHeader.CompanyLogo,
                CompanyAddress = quoteHeader.CompanyAddress,
                CustomerName = quoteHeader.CustomerName,
                ContactPerson = quoteHeader.ContactPerson,
                CustomerMobile = quoteHeader.CustomerMobile,
                CustomerEmail = quoteHeader.CustomerEmail,
                DealName = quoteHeader.DealName,
                Subtotal = quoteHeader.Subtotal,
                DiscountAmount = quoteHeader.DiscountAmount,
                TaxAmount = quoteHeader.TaxAmount,
                GrandTotal = quoteHeader.GrandTotal,
                Status = quoteHeader.Status,
                ValidUntil = quoteHeader.ValidUntil,
                TermsConditions = quoteHeader.TermsConditions,
                Items = items
            };
        }

        public async Task<int> CreateQuotationAsync(int companyId, CreateQuotationRequest req, int createdBy)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                string quoteNumber = $"QT-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";
                string publicToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();

                decimal subtotal = 0;
                decimal discountTotal = 0;
                decimal taxTotal = 0;

                foreach (var it in req.Items)
                {
                    decimal lineTaxable = it.Quantity * it.UnitPrice;
                    decimal lineDisc = lineTaxable * (it.DiscountPercent / 100m);
                    decimal lineNet = lineTaxable - lineDisc;
                    decimal lineTax = lineNet * (it.TaxPercent / 100m);
                    it.LineTotal = lineNet + lineTax;

                    subtotal += lineTaxable;
                    discountTotal += lineDisc;
                    taxTotal += lineTax;
                }

                decimal grandTotal = (subtotal - discountTotal) + taxTotal;

                // Discount governance rule
                decimal overallDiscPercent = subtotal > 0 ? (discountTotal / subtotal) * 100m : 0m;
                string status = overallDiscPercent > 10m ? "PendingApproval" : "Draft";

                // Resolve associated lead if any
                int? leadId = req.LeadId;
                if (!leadId.HasValue || leadId.Value <= 0)
                {
                    leadId = await conn.ExecuteScalarAsync<int?>(@"
                        SELECT l.id FROM crm_leads l 
                        JOIN customers c ON (c.customer_code = CONCAT('ACC-', LPAD(l.id, 5, '0')) OR c.mobile = l.mobile) 
                        WHERE c.id = @customerId LIMIT 1
                    ", new { customerId = req.CustomerId }, tran);
                }

                const string insertQuoteSql = @"
                    INSERT INTO crm_quotations
                    (company_id, deal_id, customer_id, lead_id, quote_number, revision_number,
                     subtotal, discount_amount, tax_amount, grand_total, status,
                     terms_conditions, public_token, valid_until, created_by)
                    VALUES
                    (@companyId, @DealId, @CustomerId, @leadId, @quoteNumber, 1,
                     @subtotal, @discountTotal, @taxTotal, @grandTotal, @status,
                     @TermsConditions, @publicToken, @ValidUntil, @createdBy);
                    SELECT LAST_INSERT_ID();
                ";

                int quoteId = await conn.ExecuteScalarAsync<int>(insertQuoteSql, new
                {
                    companyId,
                    req.DealId,
                    req.CustomerId,
                    leadId,
                    quoteNumber,
                    subtotal,
                    discountTotal,
                    taxTotal,
                    grandTotal,
                    status,
                    req.TermsConditions,
                    publicToken,
                    req.ValidUntil,
                    createdBy
                }, tran);

                const string insertItemSql = @"
                    INSERT INTO crm_quotation_items
                    (quotation_id, product_id, item_name, sku, quantity, unit_price, discount_percent, tax_percent, line_total)
                    VALUES
                    (@quoteId, @ProductId, @ItemName, @Sku, @Quantity, @UnitPrice, @DiscountPercent, @TaxPercent, @LineTotal);
                ";

                foreach (var it in req.Items)
                {
                    var resolvedName = !string.IsNullOrWhiteSpace(it.ItemName)
                        ? it.ItemName
                        : (!string.IsNullOrWhiteSpace(it.ProductName) ? it.ProductName : (it.Sku ?? "Standard Product"));

                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        quoteId,
                        it.ProductId,
                        ItemName = resolvedName,
                        it.Sku,
                        it.Quantity,
                        it.UnitPrice,
                        it.DiscountPercent,
                        it.TaxPercent,
                        it.LineTotal
                    }, tran);
                }

                // If quotation is linked to a lead, update lead status to Quotation Sent
                if (leadId.HasValue && leadId.Value > 0)
                {
                    await conn.ExecuteAsync(@"
                        UPDATE crm_leads 
                        SET status = 'Quotation Sent', updated_at = NOW(), updated_by = @createdBy 
                        WHERE id = @leadId AND company_id = @companyId AND status NOT IN ('Convert to Deal', 'Converted', 'Won');
                    ", new { leadId = leadId.Value, companyId, createdBy }, tran);
                }

                tran.Commit();
                return quoteId;
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<int> ReviseQuotationAsync(int companyId, int parentQuoteId, ReviseQuotationRequest req, int createdBy)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                var parent = await conn.QueryFirstOrDefaultAsync<QuotationDto>(
                    "SELECT * FROM crm_quotations WHERE id = @parentQuoteId AND company_id = @companyId",
                    new { parentQuoteId, companyId }, tran);

                if (parent == null) throw new InvalidOperationException("Parent quotation not found");

                // Get next revision number
                int nextRev = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(revision_number), 1) + 1 FROM crm_quotations WHERE company_id = @companyId AND quote_number = @QuoteNumber",
                    new { companyId, parent.QuoteNumber }, tran);

                string publicToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();

                decimal subtotal = 0;
                decimal discountTotal = 0;
                decimal taxTotal = 0;

                foreach (var it in req.Items)
                {
                    decimal lineTaxable = it.Quantity * it.UnitPrice;
                    decimal lineDisc = lineTaxable * (it.DiscountPercent / 100m);
                    decimal lineNet = lineTaxable - lineDisc;
                    decimal lineTax = lineNet * (it.TaxPercent / 100m);
                    it.LineTotal = lineNet + lineTax;

                    subtotal += lineTaxable;
                    discountTotal += lineDisc;
                    taxTotal += lineTax;
                }

                decimal grandTotal = (subtotal - discountTotal) + taxTotal;
                decimal overallDiscPercent = subtotal > 0 ? (discountTotal / subtotal) * 100m : 0m;
                string status = overallDiscPercent > 10m ? "PendingApproval" : "Draft";

                const string insertQuoteSql = @"
                    INSERT INTO crm_quotations
                    (company_id, deal_id, customer_id, lead_id, quote_number, revision_number,
                     subtotal, discount_amount, tax_amount, grand_total, status,
                     terms_conditions, public_token, valid_until, created_by)
                    VALUES
                    (@companyId, @DealId, @CustomerId, @leadId, @quoteNumber, @nextRev,
                     @subtotal, @discountTotal, @taxTotal, @grandTotal, @status,
                     @TermsConditions, @publicToken, @ValidUntil, @createdBy);
                    SELECT LAST_INSERT_ID();
                ";

                int newQuoteId = await conn.ExecuteScalarAsync<int>(insertQuoteSql, new
                {
                    companyId,
                    parent.DealId,
                    parent.CustomerId,
                    leadId = parent.LeadId,
                    quoteNumber = parent.QuoteNumber,
                    nextRev,
                    subtotal,
                    discountTotal,
                    taxTotal,
                    grandTotal,
                    status,
                    TermsConditions = req.TermsConditions ?? parent.TermsConditions,
                    publicToken,
                    req.ValidUntil,
                    createdBy
                }, tran);

                const string insertItemSql = @"
                    INSERT INTO crm_quotation_items
                    (quotation_id, product_id, item_name, sku, quantity, unit_price, discount_percent, tax_percent, line_total)
                    VALUES
                    (@newQuoteId, @ProductId, @ItemName, @Sku, @Quantity, @UnitPrice, @DiscountPercent, @TaxPercent, @LineTotal);
                ";

                foreach (var it in req.Items)
                {
                    var resolvedName = !string.IsNullOrWhiteSpace(it.ItemName)
                        ? it.ItemName
                        : (!string.IsNullOrWhiteSpace(it.ProductName) ? it.ProductName : (it.Sku ?? "Standard Product"));

                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        newQuoteId,
                        it.ProductId,
                        ItemName = resolvedName,
                        it.Sku,
                        it.Quantity,
                        it.UnitPrice,
                        it.DiscountPercent,
                        it.TaxPercent,
                        it.LineTotal
                    }, tran);
                }

                tran.Commit();
                return newQuoteId;
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<bool> UpdateQuotationStatusAsync(int companyId, int quoteId, UpdateQuotationStatusRequest req, int userId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                UPDATE crm_quotations
                SET status = @Status
                WHERE id = @quoteId AND company_id = @companyId;
            ";
            var rows = await conn.ExecuteAsync(sql, new { quoteId, companyId, req.Status });

            if (req.Status == "Sent")
            {
                await conn.ExecuteAsync(@"
                    UPDATE crm_leads l
                    JOIN crm_quotations q ON (q.lead_id = l.id OR q.customer_id IN (SELECT c.id FROM customers c WHERE c.company_id = @companyId AND (c.customer_code = CONCAT('ACC-', LPAD(l.id, 5, '0')) OR c.mobile = l.mobile)))
                    SET l.status = 'Quotation Sent', l.updated_at = NOW(), l.updated_by = @userId
                    WHERE q.id = @quoteId AND l.company_id = @companyId AND l.status NOT IN ('Convert to Deal', 'Converted', 'Won');
                ", new { quoteId, companyId, userId });
            }

            return rows > 0;
        }

        public async Task<AcceptQuotationResponse> AcceptQuotationPublicAsync(string publicToken, AcceptQuotationRequest req)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                var quote = await conn.QueryFirstOrDefaultAsync<QuotationDto>(
                    "SELECT * FROM crm_quotations WHERE public_token = @publicToken",
                    new { publicToken }, tran);

                if (quote == null) throw new InvalidOperationException("Quotation not found");
                if (quote.Status == "Accepted") return new AcceptQuotationResponse { Message = "Quotation was already accepted." };

                // 1. Mark quote accepted
                await conn.ExecuteAsync(
                    "UPDATE crm_quotations SET status = 'Accepted', updated_at = NOW() WHERE id = @Id",
                    new { quote.Id }, tran);

                // 2. Mark Deal Won
                await conn.ExecuteAsync(
                    "UPDATE crm_deals SET status = 'Won', win_probability = 100, updated_at = NOW() WHERE id = @DealId",
                    new { quote.DealId }, tran);

                // 3. Query quote items
                var items = (await conn.QueryAsync<QuotationItemDto>(
                    "SELECT * FROM crm_quotation_items WHERE quotation_id = @Id",
                    new { quote.Id }, tran)).ToList();

                int totalQty = items.Sum(i => i.Quantity);

                // 4. Create Confirmed Commerce Order in `orders`
                string orderNumber = $"ORD-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";
                const string insertOrderSql = @"
                    INSERT INTO orders 
                    (company_id, customer_id, order_number, order_date, order_source, order_type, payment_mode, order_status,
                     total_qty, total_amount, discount_amount, tax_amount, net_amount, remarks, is_deleted)
                    VALUES 
                    (@CompanyId, @CustomerId, @orderNumber, NOW(), 'CRM_Quotation', 'B2B', 'Bank Transfer', 'Confirmed',
                     @totalQty, @Subtotal, @DiscountAmount, @TaxAmount, @GrandTotal, @notes, 0);
                    SELECT LAST_INSERT_ID();
                ";

                int orderId = await conn.ExecuteScalarAsync<int>(insertOrderSql, new
                {
                    quote.CompanyId,
                    quote.CustomerId,
                    orderNumber,
                    totalQty,
                    quote.GrandTotal,
                    quote.Subtotal,
                    quote.TaxAmount,
                    quote.DiscountAmount,
                    notes = $"Order generated automatically from accepted Proposal #{quote.QuoteNumber} (Rev {quote.RevisionNumber}). Signed by: {req.SignerName}"
                }, tran);

                // 5. Insert order line items
                const string insertItemSql = @"
                    INSERT INTO order_items
                    (order_id, product_id, quantity, rate, discount, tax, amount, net_amount)
                    VALUES
                    (@orderId, @ProductId, @Quantity, @UnitPrice, @DiscountAmount, @TaxAmount, @LineTotal, @LineTotal);
                ";

                foreach (var item in items)
                {
                    decimal lineTax = item.LineTotal * (item.TaxPercent / 100m);
                    decimal lineDiscount = (item.UnitPrice * item.Quantity) * (item.DiscountPercent / 100m);
                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        orderId,
                        ProductId = item.ProductId ?? 1,
                        item.Quantity,
                        item.UnitPrice,
                        DiscountAmount = lineDiscount,
                        TaxAmount = lineTax,
                        item.LineTotal
                    }, tran);
                }

                // 6. Link Won Order ID to Deal
                await conn.ExecuteAsync("UPDATE crm_deals SET won_order_id = @orderId WHERE id = @DealId", new { orderId, quote.DealId }, tran);

                tran.Commit();
                return new AcceptQuotationResponse
                {
                    Success = true,
                    OrderId = orderId,
                    OrderNumber = orderNumber,
                    Message = $"Proposal #{quote.QuoteNumber} successfully accepted! Sales order {orderNumber} has been generated."
                };
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }
    }
}
